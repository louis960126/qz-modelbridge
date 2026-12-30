'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{deflateSync,crc32}=require('node:zlib');
const Flow=require('../web/flow.js'),ImageFlow=require('../web/image-flow.js');
const {comfy}=require('../lib/comfy.cjs'),{runHost}=require('../lib/server.cjs');
const {CATALOG}=require('../lib/catalog.cjs');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const has=code=>e=>e.code===code;
const files={unet:'wan2.2_ti2v_5B_fp16.safetensors',clip:'umt5_xxl_fp8_e4m3fn_scaled.safetensors',vae:'wan2.2_vae.safetensors'};
const params={...files,width:832,height:480,length:49,steps:25,seed:7,negative:'flicker'};
const settings={...params,positive:'白色浪花四散'};
const media={kind:'i2v',port:8188,format:'mp4',...params};
const still={id:'n1',name:'SDXL',duty:'render',parents:[],slot:'IMG',media:{kind:'classic',port:8188,model:'image.safetensors',width:1216,height:704,steps:30,seed:3}};
const motion={id:'n2',name:'Motion',duty:'describe movement',parents:[],slot:'A'};
const movie={id:'n3',name:'Wan',duty:'animate',parents:['n1','n2'],slot:'IMG',media};
const graph=[still,motion,movie],slots={A:{provider:'ollama',version:'ollama',port:11434,model:'local'}};
const extend=(node,patch)=>({...node,media:{...node.media,...patch}});
const base={confirm:true,save:false,port:8188,requestId:'local-single-image-job'};
const request=source=>({...base,requestId:'local-first-frame-job',action:'i2v',source,settings});
test('image to video is a separate 24 fps workflow with an explicit native first frame',()=>{
  for(const [width,height] of ImageFlow.frameSizes)for(const length of ImageFlow.frameLengths){
    const {graph:g,video}=ImageFlow.wanImage({...settings,width,height,length});
    assert.equal(g[6].class_type,'Wan22ImageToVideoLatent');
    assert.deepEqual(g[6].inputs,{vae:['8',0],width,height,length,batch_size:1,start_image:['11',0]});
    assert.deepEqual(g[7].inputs.latent_image,['6',0]);assert.equal(g[7].inputs.cfg,5);
    assert.deepEqual(g[9].inputs.vae,['8',0]);assert.equal(g[11].class_type,'LoadImage');
    assert.equal(g[10].class_type,'PreviewImage');assert.equal(g[4].inputs.text,settings.positive);
    assert.equal(g[5].inputs.text,settings.negative);assert.equal(length%4,1);
    assert.deepEqual(video,{width,height,count:length,fps:24});assert.throws(()=>ImageFlow.normalize(g),has('image_node'));
  }
  for(const filename of ['../../file.png','C:\\file.png','my.png [temp]','QZ_input_10.png',''])assert.throws(()=>ImageFlow.wanImage(settings,filename));
  for(const node of ['LoadImage','Wan22ImageToVideoLatent','ImageFromBatch'])assert.throws(()=>ImageFlow.normalize({1:{class_type:node,inputs:{}}}));
});
test('mismatched video families, invalid durations, local paths and remote data cannot override the recipe',()=>{
  for(const patch of [{unet:'wan2.1_t2v_1.3B_fp16.safetensors'},{unet:'wan2.2_i2v_high_noise_14B_fp16.safetensors'},
    {vae:'wan_2.1_vae.safetensors'},{clip:'t5xxl.safetensors'},{unet:'../'+files.unet},{vae:'http://example.org/'+files.vae},
    {length:120},{length:125},{width:512,height:288},{height:481},{settings:{}},{steps:0},{seed:1.2},{positive:' '},
    {positive:'sk-'+'A'.repeat(32)},{negative:'x'.repeat(12001)},{filename:'secret.png'},{graph:{}},{start_image:['2',0]}])
    assert.throws(()=>ImageFlow.wanImage({...settings,...patch}));
  assert.throws(()=>ImageFlow.wan(settings),has('image_model'));
  assert.equal(ImageFlow.wanImage({...settings,unet:'Wan\\'+files.unet}).graph[1].inputs.unet_name,'Wan\\'+files.unet);
});
test('first-frame crop follows center rounding and automatic orientation',()=>{
  assert.deepEqual(ImageFlow.frameCrop(1216,704,832,480),{x:0,y:1,w:1216,h:702});
  assert.deepEqual(ImageFlow.frameCrop(1216,704,1280,704),{x:0,y:18,w:1216,h:668});
  assert.deepEqual(ImageFlow.frameCrop(832,480,832,480),{x:0,y:0,w:832,h:480});
  assert.deepEqual(ImageFlow.frameCrop(85,80,640,640),{x:2,y:0,w:81,h:80});
  assert.throws(()=>ImageFlow.frameCrop(1,100,832,480),has('image_aspect'));
  assert.deepEqual(ImageFlow.bestSize(1024,1400),[480,832]);assert.deepEqual(ImageFlow.bestSize(600,580),[640,640]);
});
test('interactive import preserves an image edge without embedding pixels, receipts or file paths',()=>{
  const text=Flow.save(graph,slots);assert.ok(!/sha256|data:image|QZ_input_|mediaJob|first_frame\.png/.test(text));
  assert.throws(()=>Flow.load(text,CATALOG));assert.deepEqual(Flow.load(text,CATALOG,{interactive:true}).nodes,graph);
  const other={...still,id:'n4'};
  for(const changes of [
    [still,{...movie,parents:[]}],[still,motion,{...movie,parents:['n2']}],
    [still,other,{...movie,parents:['n4','n1']}],[still,motion,extend(movie,{port:8189})],
    [still,motion,extend(movie,{source:{}})],[still,motion,extend(movie,{unet:'unrecognized.safetensors'})],
    [still,motion,extend(movie,{negative:'sk-'+'Q'.repeat(40)})],
    [{...still,media:{kind:'cards',port:8188,shape:'wide',format:'mp4',seconds:3}},motion,movie]
  ]){
    assert.throws(()=>Flow.save(changes,slots));
    assert.throws(()=>Flow.load(JSON.stringify({...JSON.parse(text),roles:changes}),CATALOG,{interactive:true}));
  }
});
test('motion comes from the motion writer or task, never the image summary, and a retry reuses the approved still',async()=>{
  const results=new Map(),actions=[];
  let declined=true;
  const run=()=>Flow.execute({nodes:graph,task:'rain',results,signal:new AbortController().signal,
    call:async n=>{actions.push(n.id);return {text:'gentle push in'};},
    mediaCall:async(n,input)=>{
      actions.push(n.id);
      if(n.id==='n1')return {text:'image summary',mediaJob:'real-still-receipt'};
      assert.equal(input,'gentle push in');assert.equal(results.get('n1').mediaJob,'real-still-receipt');
      if(declined)throw Object.assign(Error(),{code:'media_declined'});
      return {text:'movie summary',mediaJob:'movie-receipt'};
    }});
  assert.equal(await run(),'partial');assert.equal(results.get('n3').error,'media_declined');
  declined=false;assert.equal(await run(),'done');assert.equal(actions.filter(x=>x==='n1').length,1);assert.equal(actions.filter(x=>x==='n2').length,1);
  assert.equal(Flow.mediaInput({...movie,parents:['n1']},'rain',results,graph),'rain');
  assert.deepEqual([...Flow.invalidate(graph,results,'n1')],['n1','n3']);assert.ok(results.has('n2'));
});

// Tiny valid raster fixtures for protocol tests. No model or network needed.
function image(pixel=30,metadata=false){
  const chunk=(type,data=Buffer.alloc(0))=>{
    const b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);b.write(type,4);data.copy(b,8);
    b.writeUInt32BE(crc32(b.subarray(4,-4)),b.length-4);return b;
  };
  const h=Buffer.alloc(13);h.writeUInt32BE(8,0);h.writeUInt32BE(8,4);h[8]=8;h[9]=2;
  const rgb=Buffer.alloc(8*25,pixel);for(let k=0;k<8;k++)rgb[k*25]=0;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),
    ...(metadata?[chunk('tEXt',Buffer.from('prompt\0private'))]:[]),chunk('IDAT',deflateSync(rgb)),chunk('IEND')]);
}
function engine(Socket){
  const records={queue:[],uploads:[],reads:0,current:image(30,true),bad:''};
  const fetcher=async(url,opts)=>{
    const {pathname,searchParams,origin}=new URL(url);
    assert.equal(origin,'http://127.0.0.1:8188');assert.equal(opts.redirect,'manual');
    if(pathname.startsWith('/object_info/')){
      const type=pathname.split('/').at(-1);
      const [keys,output,mod]=type==='LoadImage'?[{image:'file'},['IMAGE']]:
        ImageFlow.schema[type]||ImageFlow.firstFrameSchema[type]||ImageFlow.videoSchema[type];
      const required={},optional={};
      for(const [k,v] of Object.entries(keys)){
        if(k==='start_image'){if(records.bad!=='no-input')optional[k]=['IMAGE'];continue;}
        required[k]=v==='model'?[[files[k.split('_')[0]],'wan_2.1_vae.safetensors','wan2.1_t2v_1.3B_fp16.safetensors','../'+files.unet]]:[v,{}];
      }
      const module=records.bad===type?'custom_nodes.third_party':mod||'nodes';
      return Response.json({[type]:{input:{required,optional},output,python_module:module}});
    }
    if(pathname==='/prompt'){
      const g=JSON.parse(opts.body).prompt;records.queue.push(g);
      records.client=JSON.parse(opts.body).client_id;return Response.json({prompt_id:'result-'+records.queue.length,node_errors:{}});
    }
    if(pathname==='/queue')return Response.json({queue_running:[[0,'result-2']],queue_pending:[]});
    if(pathname==='/history/result-2')return Response.json({});
    if(pathname==='/history/result-1'){
      const name=ImageFlow.normalize(records.queue[0]).outputs[0];
      const images=[{filename:'ComfyUI_temp_test_000001_.png',type:'temp',subfolder:''}];
      return Response.json({'result-1':{status:{status_str:'success',completed:true},outputs:{[name]:{images}}}});
    }
    if(pathname==='/upload/image'){
      const tmp=opts.body.get('image');assert.equal(opts.body.get('type'),'temp');
      assert.match(tmp.name,/^QZ_input_[a-f0-9]{36}\.png$/);assert.equal(tmp.type,'image/png');
      records.uploads.push({name:tmp.name,bytes:Buffer.from(await tmp.arrayBuffer())});
      return Response.json({type:'temp',name:records.bad==='rename'?'other.png':tmp.name,subfolder:''});
    }
    if(pathname==='/view'){
      records.reads++;
      const tmp=records.uploads.find(x=>x.name===searchParams.get('filename'));
      const bytes=tmp?(records.bad==='replace'?image(80):tmp.bytes):records.current;
      return new Response(bytes,{headers:{'content-type':'image/png'}});
    }
    throw Error(pathname);
  };
  const api=comfy({fetcher,port:9033,Socket});
  async function parent(view=true){
    const {job}=await api.control({...base,action:'submit',graph:ImageFlow.palette(['#abcdef'])});
    await api.control({action:'status',job});
    if(view)await api.control({action:'image',job,index:0});
    return {job,index:0,sha256:hash(image())};
  }
  return {...api,records,parent,fetcher};
}
test('only a completed, actually viewed PNG from the same tab and port can seed a linked job',async()=>{
  const app=engine(),other=engine(),frame=await app.parent(false);
  await assert.rejects(app.control(request(frame)),has('image_frame'));
  await app.control({action:'image',job:frame.job,index:0});
  await assert.rejects(other.control(request(frame)),has('image_frame'));
  for(const patch of [{source:null},{confirm:false},{port:8189},{save:true},{graph:{}},{png:image()},{filename:'abc.png'},
    {source:{...frame,index:-1}},{source:{...frame,index:1}},{source:{...frame,sha256:'0'.repeat(64)}},{source:{...frame,path:'test.png'}}])
    await assert.rejects(app.control({...request(frame),...patch}));
  assert.equal(app.records.uploads.length,0);assert.equal(app.records.queue.length,1);
  const receipt=await app.control(request(frame));assert.equal(receipt.video.fps,24);
  assert.equal((await app.control(request(frame))).job,receipt.job);
  await assert.rejects(app.control(request({...frame,sha256:'0'.repeat(64)})));
  assert.equal(app.records.uploads.length,1);assert.equal(app.records.queue.length,2);
  const [{name,bytes}]=app.records.uploads;assert.deepEqual(bytes,image());
  assert.deepEqual(app.records.queue[1],ImageFlow.wanImage(settings,name).graph);
  assert.ok(!JSON.stringify(receipt).includes(name));assert.ok(!JSON.stringify(receipt).includes(frame.sha256));
  app.close();other.close();
});
test('changed source pixels or temporary upload must abort before queuing the sampler',async()=>{
  for(const bad of ['changed','replace','rename','no-input','Wan22ImageToVideoLatent','LoadImage']){
    const app=engine(),frame=await app.parent();app.records.bad=bad;
    if(bad==='changed')app.records.current=image(99);
    await assert.rejects(app.control(request(frame)),has(bad==='changed'||bad==='replace'?'image_frame':bad==='rename'?'image_upload':'image_module'));
    assert.equal(app.records.queue.length,1);assert.equal(app.records.uploads.length,['replace','rename'].includes(bad)?1:0);app.close();
  }
});
test('family-aware preflight checks native image conditioning, excludes text-only weights and never uploads',async()=>{
  const api=engine();
  const info=await api.control({action:'videoModels',kind:'i2v',port:8188});
  assert.deepEqual(info,{unet:[files.unet],clip:[files.clip],vae:[files.vae]});
  api.records.bad='no-input';
  await assert.rejects(api.control({action:'videoModels',kind:'i2v',port:8188}),has('image_module'));
  const legacy=await api.control({action:'videoModels',port:8188});
  assert.ok(!legacy.unet.includes(files.unet)&&!legacy.vae.includes(files.vae));assert.equal(api.records.uploads.length,0);api.close();
});
test('manual image upload accepts only a tab-bound confirmed binary envelope, preserving UTF-8 and stripping PNG metadata',async t=>{
  const api=engine(),server=runHost({readAsset:()=>'__TAB_ID__',fetcher:api.fetcher});
  const origin=await server.listen();t.after(()=>{api.close();server.close();});
  const tab=await(await fetch(origin)).text();
  const pack=(patch={},png=image(30,true))=>{
    const meta=Buffer.from(JSON.stringify({...base,settings,...patch})),size=Buffer.alloc(4);size.writeUInt32BE(meta.length);
    return Buffer.concat([size,meta,png]);
  };
  const send=(body,more={})=>fetch(origin+'/ui/first-frame',{method:'POST',headers:{origin,'x-qz-tab':tab,'content-type':'application/octet-stream',...more},body});
  for(const [payload,headers] of [[pack(),{origin:'https://example.org'}],[pack(),{'x-qz-tab':'incorrect'}],[pack(),{'content-type':'image/png'}],
    [pack({confirm:false})],[pack({save:true})],[pack({source:'unsafe'})],[pack({graph:{}})],[pack({port:80})],[pack({settings:{...settings,start_image:'path'}})],
    [pack({},Buffer.from('not a png'))],[Buffer.alloc(4)],[Buffer.alloc(64,255)]])
    assert.ok((await send(payload,headers)).status>=400);
  assert.equal(api.records.queue.length,0);assert.equal(api.records.uploads.length,0);
  const result=await send(pack());assert.equal(result.status,200);assert.equal((await result.json()).video.count,49);
  assert.deepEqual(api.records.uploads[0].bytes,image());assert.equal(api.records.queue[0][4].inputs.text,settings.positive);
  const duplicate=await send(pack());assert.equal(duplicate.status,200);assert.equal(api.records.queue.length,1);
  const different=await send(pack({},image(100)));assert.equal(different.status,409);
});
test('progress only reports sampler counters for this job and never decides completion',async()=>{
  const sockets=[];
  class Socket{
    constructor(url){this.url=url;sockets.push(this);}
    close(){this.closed=true;}
    receive(data){this.onmessage?.({data});}
  }
  const app=engine(Socket),source=await app.parent();
  const {job}=await app.control(request(source));
  const status=()=>app.control({action:'status',job});
  assert.equal(sockets.length,1);
  const [s]=sockets;
  assert.equal(s.url,'ws://127.0.0.1:8188/ws?clientId='+app.records.client);
  const report=(extra={},type='progress')=>s.receive(JSON.stringify({type,data:{prompt_id:'result-2',node:'7',value:5,max:25,...extra}}));
  for(const bad of [{node:'8'},{value:-1},{value:3.5},{max:26},{value:26},{prompt_id:'other'}])report(bad);
  s.receive('invalid');s.receive(Buffer.from('not JSON'));s.receive('x'.repeat(34000));
  report({},'execution_success');assert.equal((await status()).sampling,undefined);
  report({private:'no'});report({value:4});const live=await status();
  assert.equal(live.state,'running');assert.deepEqual(live.sampling,{step:5,total:25});
  assert.doesNotMatch(JSON.stringify(live),/private|result-2|clientId/);
  report({value:25});assert.equal((await status()).state,'running');
  app.close();assert.ok(s.closed);
});
test('an unavailable progress socket never retries or aborts an approved job',async()=>{
  const app=engine(class {constructor(){throw Error('offline');}});
  const receipt=await app.control(request(await app.parent()));
  assert.equal(receipt.state,'queued');assert.equal(app.records.queue.length,2);
  assert.equal((await app.control({action:'status',job:receipt.job})).state,'running');
  app.close();
});
for(const language of ['en','zh-TW'])test(language+' examples have the exact image edge and no account, content or pinned model choice for Codex',()=>{
  const {apps}=require('../lib/applications.cjs'),fs=require('node:fs'),path=require('node:path');
  for(const name of ['codex','comfy']){
    const file=path.join(__dirname,'../examples',name+'-i2v.'+language+'.json');
    const source=fs.readFileSync(file,'utf8'),catalog={...CATALOG,...apps};
    assert.throws(()=>Flow.load(source,catalog));
    const {nodes,slots,settings}=Flow.load(source,catalog,{interactive:true});
    assert.deepEqual(JSON.parse(Flow.save(nodes,slots,settings)),JSON.parse(source));
    assert.deepEqual(Flow.layers(nodes).map(level=>level.length),name==='codex'?[2,1,1,1]:[1,1]);
    const n=nodes.find(x=>x.media?.kind==='i2v'),parent=Flow.frameParent(n,nodes);
    assert.equal(parent.media.kind,'classic');assert.equal(parent.media.model,'sd_xl_base_1.0.safetensors');
    assert.equal(n.parents.length,name==='codex'?2:1);
    if(name==='codex'){
      assert.equal(slots.A.provider,'codex');assert.equal(slots.A.model,'');assert.equal(slots.A.key,'');
      assert.equal(n.parents[1],'n2');assert.deepEqual(nodes.at(-1).parents,[parent.id,n.id]);
    }else assert.deepEqual(slots,{});
    for(const [field,value] of Object.entries(files))assert.equal(n.media[field],value);
    assert.throws(()=>Flow.media({...parent.media,cfg:41}));
    assert.throws(()=>Flow.media({...parent.media,negative:'A'.repeat(12001)}));
  }
});
