'use strict';
const {randomBytes,createHash}=require('node:crypto');
const {crc32,inflateSync}=require('node:zlib');
const {check,Issue}=require('./catalog.cjs');
const ImageFlow=require('../web/image-flow.js');
const {describeDevice}=require('./device.cjs');
const limit=16*1024*1024;
const trusted={...ImageFlow.schema,...ImageFlow.videoSchema,...ImageFlow.firstFrameSchema};
const sha256=b=>createHash('sha256').update(b).digest('hex');
const identifier=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(s);
const trace=()=>randomBytes(18).toString('hex');
const version=s=>typeof s==='string'&&/^\d+(\.\d+){1,3}([a-z0-9+.-]{1,40})?$/i.test(s)?s:null;
const choices=spec=>Array.isArray(spec?.[0])?spec[0]:Array.isArray(spec?.[1]?.options)?spec[1].options:null;
function verifyInfo(type,obj,source=false){
  const node=obj?.[type];
  const loader=source&&type==='LoadImage'&&node?.input?.required?.image;
  check(node&&(Object.hasOwn(trusted,type)||loader)&&node.input?.required&&
    node.python_module===(trusted[type]?.[2]||'nodes')&&!node.api_node&&!node.is_api_node&&
    !node.is_partner_node,'image_module',409);
  if(type==='Wan22ImageToVideoLatent')check(node.input.optional?.start_image?.[0]==='IMAGE'&&
    node.input.required?.vae?.[0]==='VAE'&&node.output?.[0]==='LATENT','image_module',409);
  return node;
}
function validateValues(node,info){
  const fields={...info.input.required,...info.input.optional};
  const schema=trusted[node.class_type][0];
  for(const [key,value] of Object.entries(node.inputs)){
    const spec=fields[key];
    check(spec,'image_module',409);
    if(Array.isArray(value))continue;
    const set=choices(spec);
    if(schema[key]==='model'){
      check(set&&set.includes(value),'image_model',409);
    }else if(set)check(set.includes(value),'image_value',409);
    if(typeof value==='number'){
      const args=spec[1]||{};
      if(Number.isFinite(args.min))check(value>=args.min,'image_value');
      if(Number.isFinite(args.max))check(value<=args.max,'image_value');
    }
  }
}
// Validate the container before the browser decodes anything. Only copy the
// original pixel data and palette. Never ship workflow, prompt or EXIF chunks.
function privatePng(raw,{source=false}={}){
  check(Buffer.isBuffer(raw)&&raw.length>=45&&raw.length<=limit&&
    raw.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'image_png');
  const parts=[raw.subarray(0,8)];
  let i=8,width=0,height=0,seenData=false,done=false,chunks=0,channels=0;
  const pixels=[];
  while(i+12<=raw.length&&!done){
    const len=raw.readUInt32BE(i),end=i+12+len;
    check(end<=raw.length&&++chunks<=4096,'image_png');
    const type=raw.toString('latin1',i+4,i+8);
    check(/^[A-Za-z]{4}$/.test(type)&&crc32(raw.subarray(i+4,end-4))===raw.readUInt32BE(end-4),'image_png');
    if(type==='IHDR'){
      check(i===8&&len===13,'image_png');
      width=raw.readUInt32BE(i+8);height=raw.readUInt32BE(i+12);
      check(width&&height&&width<=4096&&height<=4096&&width*height<=8*1024*1024,'image_size',413);
    }else check(width>0,'image_png');
    if(type==='IHDR'){
      const depth=raw[i+16],color=raw[i+17];
      const allowed={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
      check(allowed[color]?.includes(depth)&&!raw[i+18]&&!raw[i+19]&&raw[i+20]<=1,'image_png');
      if(source){
        check(depth===8&&[2,6].includes(color)&&!raw[i+20],'image_png');
        channels=color===2?3:4;
      }
    }
    if(type==='IDAT'&&len>0){seenData=true;if(source)pixels.push(raw.subarray(i+8,end-4));}
    if(type==='IEND'){check(seenData&&len===0,'image_png');done=true;}
    if(source&&['PLTE','tRNS'].includes(type))throw new Issue('image_png');
    if(['IHDR','PLTE','tRNS','IDAT','IEND'].includes(type))parts.push(raw.subarray(i,end));
    else check(!['acTL','fdAT','fcTL'].includes(type)&&/^[a-z]/.test(type),'image_png');
    i=end;
  }
  check(done&&i===raw.length,'image_png');
  if(source){
    const stride=width*channels+1,maxOutputLength=stride*height;
    let unpacked;
    try{unpacked=inflateSync(Buffer.concat(pixels),{maxOutputLength});}
    catch{throw new Issue('image_png');}
    check(unpacked.length===maxOutputLength,'image_png');
    for(let k=0;k<unpacked.length;k+=stride)check(unpacked[k]<=4,'image_png');
    return {width,height,bytes:Buffer.concat(parts)};
  }
  return {width,height,png:Buffer.concat(parts).toString('base64')};
}
// The sole file loader is created here. It always refers to the randomly
// named, rasterized image uploaded in this same request, never a user path.
function sizing(source,settings,save,prefix){
  const plan=ImageFlow.layout(source.width,source.height,settings);
  const filename='QZ_input_'+trace()+'.png',graph={},outputs=[];
  let count=0;
  function node(class_type,inputs){
    const id=String(++count);graph[id]={class_type,inputs};return [id,0];
  }
  let input=node('LoadImage',{image:filename+' [temp]'});
  if(plan.invert)input=node('ImageInvert',{image:input});
  for(const {width,height,sw,sh,x,y,crop} of plan.formats){
    let frame=node('ImageScale',{image:input,upscale_method:'lanczos',width:sw,height:sh,crop});
    if(sw!==width||sh!==height){
      const bg=node('EmptyImage',{width,height,batch_size:1,color:plan.background});
      frame=node('ImageCompositeMasked',{destination:bg,source:frame,x,y,resize_source:false});
    }
    const out=save?node('SaveImage',{images:frame,filename_prefix:prefix+'_'+width+'x'+height}):
      node('PreviewImage',{images:frame});
    outputs.push(out[0]);
  }
  return {graph,outputs,filename,formats:plan.formats};
}
async function bytes(res,max){
  check(res.body,'image_network',502);
  const reader=res.body.getReader();
  const parts=[];let total=0;
  try{
    while(true){
      const piece=await reader.read();if(piece.done)break;
      total+=piece.value.length;check(total<=max,'image_size',413);
      parts.push(Buffer.from(piece.value));
    }
  }finally{await reader.cancel().catch(()=>{});}
  return Buffer.concat(parts,total);
}
function comfy({fetcher=fetch,port:self,now=Date.now,Socket=fetcher===globalThis.fetch?globalThis.WebSocket:null}={}){
  const jobs=new Map(),unconfirmed=new Set(),closed=new AbortController();
  let dispatching=false;
  function close(){
    closed.abort();
    for(const job of jobs.values())job.stopProgress?.();
    jobs.clear();unconfirmed.clear();
  }
  // Optional and read-only. A socket can report sampler steps, never completion,
  // files or errors. History and queue polling remain authoritative.
  function watchSampler(job,client,graph){
    if(!Socket||closed.signal.aborted)return;
    const sampler=Object.entries(graph).filter(([,node])=>node.class_type==='KSampler');
    if(sampler.length!==1)return;
    const [[id,node]]=sampler,total=node.inputs.steps;
    if(!Number.isInteger(total)||total<1||total>80)return;
    let connection,idle;
    function stop(){
      clearTimeout(idle);delete job.stopProgress;delete job.touchProgress;
      if(connection){
        connection.onmessage=null;connection.onclose=null;
        try{connection.close();}catch{}
        connection=null;
      }
    }
    try{
      connection=new Socket('ws://127.0.0.1:'+job.port+'/ws?clientId='+client);
      connection.onerror=stop;connection.onclose=stop;
      job.stopProgress=stop;job.touchProgress=()=>{
        clearTimeout(idle);idle=setTimeout(stop,90000);idle.unref?.();
      };
      job.touchProgress();
      connection.onmessage=({data})=>{
        if(!connection||job.finished||typeof data!=='string'||data.length>32768)return;
        let event;
        try{event=JSON.parse(data);}catch{return;}
        const value=event?.data;
        if(value?.prompt_id!==job.id)return;
        if(event.type==='progress'&&value.node===id&&value.max===total&&
          Number.isInteger(value.value)&&value.value>0&&value.value<=total&&value.value>(job.sampling?.step||0)){
          job.sampling={step:value.value,total};
        }
      };
    }catch{stop();}
  }
  function service(port,signal){
    check(Number.isInteger(port)&&port>=1024&&port<=65535&&port!==self,'port');
    const base='http://127.0.0.1:'+port;
    return async function send(route,body=null,{image=false,empty=false,max=4*1024*1024,timeout=12000}={}){
      const timer=AbortSignal.timeout(timeout);
      const stop=AbortSignal.any([closed.signal,timer,...(signal?[signal]:[])]);
      try{
        const form=body instanceof FormData;
        const res=await fetcher(base+route,{method:body?'POST':'GET',signal:stop,redirect:'manual',
          headers:body&&!form?{'content-type':'application/json'}:undefined,body:form?body:body?JSON.stringify(body):undefined,
          cache:'no-store',credentials:'omit'});
        if(!res.ok){
          await res.body?.cancel().catch(()=>{});
          if(res.status>=300&&res.status<400)throw new Issue('redirect',400);
          throw new Issue(route==='/prompt'&&body?'image_rejected':'image_network',502);
        }
        if(empty){await res.body?.cancel().catch(()=>{});return null;}
        const content=res.headers.get('content-type')||'';
        if(!(image?/^image\/png(?:;|$)/i:/^application\/json(?:;|$)/i).test(content)){
          await res.body?.cancel().catch(()=>{});
          throw new Issue(image?'image_png':'image_network',502);
        }
        if(image){
          return await bytes(res,limit);
        }
        const data=await bytes(res,max);
        try{return JSON.parse(data.toString('utf8'));}catch{throw new Issue('image_network',502);}
      }catch(e){
        if(e instanceof Issue&&(!(route==='/prompt'&&body)||['image_rejected','redirect'].includes(e.code)))throw e;
        if(signal?.aborted||closed.signal.aborted)throw new Issue('cancelled');
        if(route==='/prompt'&&body)throw new Issue('image_uncertain',502);
        throw new Issue(timer.aborted?'timeout':'image_network',502);
      }
    };
  }
  async function capabilities(send,hardware){
    const stats=await send('/system_stats',null,{timeout:6000});
    const v=version(stats?.system?.comfyui_version);
    check(v,'image_network',502);
    const modelInfo=verifyInfo('CheckpointLoaderSimple',await send('/object_info/CheckpointLoaderSimple'));
    const raw=choices(modelInfo.input.required?.ckpt_name)??[];
    const models=[...new Set(raw.filter(s=>ImageFlow.safeFile(s)&&!ImageFlow.looksPrivate(s)))];
    const q=await send('/prompt');
    const remaining=q?.exec_info?.queue_remaining;
    return {...(hardware?{device:describeDevice(stats?.devices?.[0])}:{}),version:v,models:models.slice(0,500),more:models.length>500,
      queued:Number.isSafeInteger(remaining)&&remaining>=0?remaining:null};
  }
  async function videoModels(send,kind='wan'){
    check(kind==='i2v'||kind==='wan','options');
    const sources={unet:['UNETLoader','unet_name'],clip:['CLIPLoader','clip_name'],vae:['VAELoader','vae_name']};
    const result={};
    for(const [key,[type,input]] of Object.entries(sources)){
      const info=verifyInfo(type,await send('/object_info/'+type));
      const raw=choices(info.input.required[input])??[];
      const names=[...new Set(raw.filter(s=>ImageFlow.videoFile(kind,key,s)&&!ImageFlow.looksPrivate(s)))];
      result[key]=names.sort((a,b)=>Number(/wan|umt5/i.test(b))-Number(/wan|umt5/i.test(a))).slice(0,500);
    }
    const types=kind==='i2v'?['ModelSamplingSD3','Wan22ImageToVideoLatent','LoadImage']:Object.keys(ImageFlow.videoSchema);
    for(const type of types)verifyInfo(type,await send('/object_info/'+type),kind==='i2v');
    return result;
  }
  function safeResult(item,job){
    const name=item?.filename;
    check(typeof name==='string'&&/^[A-Za-z0-9_.-]{1,175}\.png$/i.test(name)&&!name.includes('..')&&
      (item.subfolder===''||item.subfolder===undefined)&&item.type===(job.save?'output':'temp')&&
      (job.save?name.startsWith(job.prefix+'_'):/^ComfyUI_temp_[a-z0-9]+_/i.test(name)),'image_png');
    return {filename:name,subfolder:'',type:item.type};
  }
  function listing(job){
    if(job.finished)job.stopProgress?.();
    return {job:job.ref,state:job.state,count:job.images.length,saved:job.save,position:job.position??null,
      started:job.started,finished:job.finished||null,...(job.video?{video:job.video}:{}),
      ...(job.state==='running'&&job.sampling?{sampling:{...job.sampling}}:{})};
  }
  async function observe(job,send,afterDelete=false){
    if(job.finished)return listing(job);
    job.touchProgress?.();
    const history=await send('/history/'+job.id,null,{max:limit});
    const record=history?.[job.id];
    if(record){
      if(record.status?.status_str==='error'||record.status?.status_str==='failed'){
        job.state='failed';job.finished=now();job.position=null;return listing(job);
      }
      if(record.status?.completed===true&&record.status?.status_str==='success'){
        const images=[];
        for(const id of job.outputs){
          const selected=record.outputs?.[id]?.images;
          check(Array.isArray(selected)&&selected.length===(job.video?.count??1),'image_output',409);
          for(const item of selected)images.push(safeResult(item,job));
          if(job.video)check(new Set(images.map(item=>item.filename)).size===images.length,'image_output',409);
        }
        job.images=images;job.state='completed';job.finished=now();job.position=null;return listing(job);
      }
    }
    const queue=await send('/queue',null,{max:limit});
    check(Array.isArray(queue.queue_running)&&Array.isArray(queue.queue_pending),'image_network',502);
    const pending=queue.queue_pending.findIndex(e=>e?.[1]===job.id);
    const running=queue.queue_running.some(e=>e?.[1]===job.id);
    job.position=pending>=0?pending+1:null;
    if(running)job.state='running';
    else if(pending>=0)job.state='queued';
    else if(afterDelete){
      // A 200 from /queue is only an acknowledgement. Completion may win a
      // race with deletion. Recheck both history and running work first.
      await observe(job,send);
      if(!job.finished&&job.state==='unknown'){
        job.state='removed';job.finished=now();
      }
    }else job.state='unknown';
    return listing(job);
  }
  async function enqueue(data,signal){
    check(!dispatching,'busy',429);
    check(data.confirm===true&&typeof data.save==='boolean','consent',403);
    check(identifier(data.requestId)&&data.requestId.length>=16,'options');
    check(!unconfirmed.has(data.requestId),'image_uncertain',409);
    const dupe=[...jobs.values()].find(j=>j.requestId===data.requestId);
    const file=data.action==='i2vFile',linked=data.action==='i2v',first=file||linked;
    const source=data.action==='resize'||file,video=data.action==='video'||data.action==='video22'||first;
    if(video){
      const fields=['action','settings','confirm','save','requestId','port'];
      if(linked)fields.push('source');
      if(file)fields.push('png');
      check(!data.save&&Object.keys(data).every(k=>fields.includes(k)),'options');
    }
    if(source)check(Buffer.isBuffer(data.png)&&Object.keys(data).every(k=>
      ['action','settings','confirm','save','requestId','port','png'].includes(k)),'options');
    const digest=createHash('sha256').update(JSON.stringify([data.action,data.port,(source||video)?data.settings:data.graph,data.save]));
    if(source)digest.update(data.png);
    if(linked){
      const frame=data.source;
      check(frame&&identifier(frame.job)&&Number.isInteger(frame.index)&&frame.index>=0&&frame.index<4&&
        typeof frame.sha256==='string'&&/^[a-f0-9]{64}$/.test(frame.sha256)&&Object.keys(frame).length===3,'image_frame',409);
      digest.update(JSON.stringify([frame.job,frame.index,frame.sha256]));
    }
    const payload=digest.digest('hex');
    if(dupe){
      check(dupe.payload===payload,'options',409);
      return listing(dupe);
    }
    const ref=trace(),prefix='QZ_ModelBridge_'+ref.slice(0,12);
    let parsed,photo,parent;
    if(linked){
      const {job,index,sha256:pin}=data.source;
      parent=jobs.get(job);
      check(parent?.state==='completed'&&!parent.video&&parent.port===data.port&&parent.images[index]&&
        parent.viewed?.[index]===pin,'image_frame',409);
    }
    try{
      if(source)photo=privatePng(data.png,{source:true});
      if(first)parsed=ImageFlow.wanImage(data.settings,'QZ_input_'+trace()+'.png');
      else if(source){
        parsed=sizing(photo,data.settings,data.save,prefix);
      }else if(video)parsed=data.action==='video22'?ImageFlow.wanText(data.settings):ImageFlow.wan(data.settings);
      else parsed=ImageFlow.normalize(data.graph,{save:data.save,prefix});
    }
    catch(e){throw new Issue(/^image_\w+$/.test(e.code)?e.code:'image_graph');}
    const send=service(data.port,signal);
    while(jobs.size>=24){
      const old=[...jobs.values()].find(j=>j!==parent&&(j.finished||now()-j.started>2*60*60*1000));
      check(old,'busy',429);old.stopProgress?.();jobs.delete(old.ref);
    }
    check([...jobs.values()].filter(j=>!j.finished&&now()-j.started<2*60*60*1000).length<4,'busy',429);
    dispatching=true;
    try{
      const types=[...new Set(Object.values(parsed.graph).map(n=>n.class_type))];
      const metadata=new Map();
      for(const type of types)metadata.set(type,verifyInfo(type,await send('/object_info/'+type),source||first));
      for(const node of Object.values(parsed.graph)){
        if((source||first)&&node.class_type==='LoadImage')continue;
        validateValues(node,metadata.get(node.class_type));
      }
      if(linked){
        const query=new URLSearchParams(parent.images[data.source.index]);
        photo=privatePng(await send('/view?'+query,null,{image:true,timeout:30000}),{source:true});
        check(sha256(photo.bytes)===data.source.sha256,'image_frame',409);
      }
      if(first){
        try{ImageFlow.frameCrop(photo.width,photo.height,parsed.video.width,parsed.video.height);}
        catch{throw new Issue('image_aspect');}
      }
      if(photo){
        const form=new FormData();
        form.append('type','temp');
        form.append('image',new Blob([photo.bytes],{type:'image/png'}),parsed.filename);
        const upload=await send('/upload/image',form,{max:4096,timeout:30000});
        check(upload?.type==='temp'&&upload.name===parsed.filename&&upload.subfolder==='','image_upload',409);
        if(first){
          // Confirm the temporary file actually contains the approved pixels.
          const query=new URLSearchParams({filename:parsed.filename,type:'temp',subfolder:''});
          const stored=await send('/view?'+query,null,{image:true,timeout:30000});
          check(stored.equals(photo.bytes),'image_frame',409);
        }
      }
      const start=now(),client=trace();
      let response;
      try{
        response=await send('/prompt',{prompt:parsed.graph,client_id:client},{timeout:30000});
        check(!Object.keys(response?.node_errors||{}).length,'image_rejected',409);
        check(identifier(response?.prompt_id)&&![...jobs.values()].some(j=>j.port===data.port&&j.id===response.prompt_id),'image_uncertain',409);
      }catch(e){
        // A broken connection after POST may hide a job that is already running.
        if(e.code==='image_uncertain'||e.code==='cancelled'){
          if(unconfirmed.size>=64)unconfirmed.delete(unconfirmed.values().next().value);
          unconfirmed.add(data.requestId);
        }
        throw e;
      }
      const job={id:response.prompt_id,ref,requestId:data.requestId,payload,prefix,outputs:parsed.outputs,images:[],started:start,
        port:data.port,save:data.save,state:'queued',formats:parsed.formats,video:parsed.video};
      jobs.set(ref,job);watchSampler(job,client,parsed.graph);return listing(job);
    }finally{dispatching=false;}
  }
  async function control(data,signal){
    check(!closed.signal.aborted,'closed',409);
    if(data.action==='check')return capabilities(service(data.port,signal),data.hardware===true);
    if(data.action==='videoModels')return videoModels(service(data.port,signal),data.kind);
    if(['submit','resize','video','video22','i2v','i2vFile'].includes(data.action))return enqueue(data,signal);
    const job=jobs.get(data.job);
    check(job,'image_job',404);
    const send=service(job.port,signal);
    if(data.action==='status')return observe(job,send);
    if(data.action==='cancel'){
      check(data.confirm===true,'consent',403);
      const before=await observe(job,send);
      if(before.state!=='queued')return before;
      await send('/queue',{delete:[job.id]},{empty:true});
      return observe(job,send,true);
    }
    if(data.action==='image'){
      check(job.state==='completed'&&Number.isInteger(data.index)&&data.index>=0&&data.index<job.images.length,'image_job',409);
      const query=new URLSearchParams(job.images[data.index]);
      const result=privatePng(await send('/view?'+query,null,{image:true,timeout:30000}));
      const format=job.video||job.formats?.[data.index];
      if(format)check(result.width===format.width&&result.height===format.height,'image_output',409);
      if(!job.video){
        job.viewed??=[];
        job.viewed[data.index]=sha256(Buffer.from(result.png,'base64'));
      }
      return result;
    }
    throw new Issue('options');
  }
  return {control,close};
}
module.exports={comfy,privatePng,validateValues,verifyInfo};
