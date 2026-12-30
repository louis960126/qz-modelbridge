'use strict';
// Local protocol contracts only. These tests neither launch ComfyUI nor need a GPU.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {crc32,deflateSync}=require('node:zlib');
const {comfy,privatePng,verifyInfo,validateValues}=require('../lib/comfy.cjs');
const {runHost}=require('../lib/server.cjs');
const ImageFlow=require('../web/image-flow.js');
const {classic,palette,normalize,schema,safeFile,colorsFrom}=ImageFlow;
const code=name=>e=>e.code===name;
const rgb=['#15203B','#315BE5','#89A6FF','#50C7AA','#FFE4A0'];
const model='studio/v1.safetensors';
const sample=()=>classic({model,positive:'a quiet lake',negative:'motion blur'});
const photo=()=>palette(rgb);
const request=(n=0,graph=photo())=>({action:'submit',confirm:true,save:false,graph,port:8188,requestId:'request-local-test-'+n});
const sendJson=value=>new Response(JSON.stringify(value),{headers:{'content-type':'application/json; charset=utf-8'}});
function chunk(kind,value=Buffer.alloc(0)){
  const c=Buffer.alloc(value.length+12);
  c.writeUInt32BE(value.length,0);c.write(kind,4);value.copy(c,8);
  c.writeUInt32BE(crc32(c.subarray(4,c.length-4)),c.length-4);
  return c;
}
function png({hidden=[],w=1,h=1,depth=8,color=2,after=Buffer.alloc(0)}={}){
  const header=Buffer.alloc(13);
  header.writeUInt32BE(w,0);header.writeUInt32BE(h,4);header[8]=depth;header[9]=color;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    ...hidden,chunk('IDAT',deflateSync(Buffer.from([0,34,66,12]))),chunk('IEND'),after]);
}
function describe(type){
  const [fields,,mod]=schema[type];
  const required=Object.fromEntries(Object.entries(fields).map(([field,kind])=>[field,
    kind==='model'?[[model,'unsafe.ckpt','../outside.safetensors']]:[kind.toUpperCase(),{}]]));
  return {[type]:{input:{required},api_node:false,python_module:mod||'nodes'}};
}
function output(id='local-1',field='10',item={filename:'ComfyUI_temp_test_00001_.png',type:'temp',subfolder:''}){
  return {[id]:{status:{status_str:'success',completed:true},outputs:{[field]:{images:[item]}}}};
}
function fixture({resolve=()=>undefined,now}={}){
  let prompt=0;
  const traces=[];
  const fetcher=async(raw,options)=>{
    const route=raw.replace('http://127.0.0.1:8188','');
    const entry={route,options,body:options.body instanceof FormData?options.body:options.body?JSON.parse(options.body):undefined};
    traces.push(entry);
    const result=await resolve(entry,traces);
    if(result!==undefined)return result;
    if(route.startsWith('/object_info/'))return sendJson(describe(route.split('/').pop()));
    if(route==='/system_stats')return sendJson({system:{comfyui_version:'0.50.0',private_path:'not returned'}});
    if(route==='/prompt')return options.body?sendJson({prompt_id:'local-'+(++prompt),node_errors:{}}):sendJson({exec_info:{queue_remaining:2}});
    if(route.startsWith('/history/'))return sendJson({});
    if(route==='/queue')return options.body?new Response():sendJson({queue_running:[],queue_pending:[[0,'unrelated'],[1,'local-1']]});
    if(route.startsWith('/view?'))return new Response(png(),{headers:{'content-type':'image/png'}});
    throw Error('unknown route');
  };
  const client=comfy({fetcher,port:8000,now});
  return {control:client.control,close:client.close,traces,fetcher};
}
test('single checkpoint template is connected, editable and deterministic',()=>{
  const view=normalize(sample());
  assert.equal(Object.keys(view.graph).length,7);
  assert.deepEqual(view.prompts.map(n=>[n.node,n.polarity]),[['3','positive'],['4','negative']]);
  assert.deepEqual(view.models,[{node:'1',key:'ckpt_name',value:model}]);
  assert.deepEqual(view.samplers,[{node:'5',key:'seed',value:42}]);
  assert.equal(view.totalSteps,20);
  assert.deepEqual(view.outputs,['7']);
  assert.equal(view.graph[5].inputs.sampler_name,'euler');
  assert.equal(view.graph[5].inputs.scheduler,'normal');
});
test('wrapper credentials, canvas metadata and paths never become graph fields',()=>{
  const graph=sample();
  graph[2]._meta={title:'personal label'};
  graph[7]={class_type:'SaveImage',inputs:{images:['6',0],filename_prefix:'nested/unsuitable'}};
  const text=JSON.stringify({extra_data:{api_key:'not accepted'},prompt:graph});
  const clean=normalize('\uFEFF'+text);
  assert.deepEqual(clean.graph,sample());
  assert.equal(graph[7].class_type,'SaveImage');
  const out=normalize(text,{save:true,prefix:'generated'});
  assert.deepEqual(out.graph[7],{class_type:'SaveImage',inputs:{images:['6',0],filename_prefix:'generated'}});
});
test('separate loaders, LoRA, guidance and nested node IDs normalize without exporting extras',()=>{
  const g=sample();delete g[1];
  g['1:1']={class_type:'UNETLoader',inputs:{unet_name:'a.safetensors',weight_dtype:'default'}};
  g['1:2']={class_type:'DualCLIPLoader',inputs:{clip_name1:'b.safetensors',clip_name2:'c.safetensors',type:'flux'}};
  g['1:3']={class_type:'VAELoader',inputs:{vae_name:'d.safetensors'}};
  g[8]={class_type:'LoraLoader',inputs:{model:['1:1',0],clip:['1:2',0],lora_name:'e.safetensors',strength_model:.8,strength_clip:.8}};
  g[9]={class_type:'FluxGuidance',inputs:{conditioning:['3',0],guidance:3.5}};
  g[3].inputs.clip=g[4].inputs.clip=['8',1];g[5].inputs.model=['8',0];
  g[5].inputs.positive=['9',0];g[6].inputs.vae=['1:3',0];
  const view=normalize(g);
  assert.equal(view.models.length,5);
  assert.equal(view.prompts[0].polarity,'positive');
  assert.deepEqual(view.graph,g);
});
test('color extraction handles noisy text and avoids partial eight-digit matches',()=>{
  assert.deepEqual(colorsFrom('brand #112233, #12BB9a, #112233 #1234 #112233AA #ffffff.'),['#112233','#12BB9A','#FFFFFF']);
  assert.equal(colorsFrom([...Array(13).keys()].map(i=>'#'+String(i).padStart(6,'0')).join(' ')).length,8);
  assert.throws(()=>palette([]),code('image_color'));
  assert.throws(()=>palette(['#123']),code('image_color'));
  assert.throws(()=>palette([['#112233']]),code('image_color'));
});
test('palette uses only native nodes, covers every pixel and respects the last column',()=>{
  const g=palette(rgb,1203,400);
  assert.equal(Object.keys(g).length,10);
  assert.deepEqual([...new Set(Object.values(g).map(n=>n.class_type))],['EmptyImage','ImageCompositeMasked','PreviewImage']);
  for(let i=1;i<5;i++){
    const input=g[i*2+1].inputs,layer=g[input.source[0]].inputs;
    assert.equal(input.x,Math.floor(1203*i/5));
    assert.equal(input.x+layer.width,Math.floor(1203*(i+1)/5));
    assert.equal(layer.color,parseInt(rgb[i].slice(1),16));
  }
});
test('graph file, model and input limits are enforced on the server representation',()=>{
  for(const value of ['../a.safetensors','plain.ckpt','file.pt','C:\\file.safetensors','//remote/share/file.safetensors',
    'dir/../file.safetensors','./file.safetensors',' x.safetensors','foo%20x.safetensors',null])
    assert.equal(safeFile(value),false);
  assert.ok(safeFile('清單\\第一個.safetensors'));
  for(const [value,why] of [[{nodes:[]},'image_canvas'],['invalid','image_graph'],[null,'image_graph'],[{},'image_size'],
    [Object.fromEntries(Array.from({length:49},(_,n)=>[n,{}])),'image_size'],['測'.repeat(90000),'image_size']])
    assert.throws(()=>normalize(value),code(why));
  assert.throws(()=>classic({model,positive:' '}),code('image_prompt'));
  assert.throws(()=>classic({model,positive:'sk-'+'x'.repeat(25)}),code('image_private'));
  assert.throws(()=>classic({model,positive:'github_pat_'+'a'.repeat(40)}),code('image_private'));
  assert.throws(()=>palette(rgb,2049,100),code('image_size'));
});
for(const [desc,change,why] of [
  ['external partner',g=>g[5].class_type='ExternalAPINode','image_node'],
  ['custom file reader',g=>g[1].class_type='LoadImage','image_node'],
  ['unlisted input',g=>g[1].inputs.url='anything','image_node'],
  ['prototype name',g=>g[1].class_type='constructor','image_node'],
  ['oversized sampler seed',g=>g[5].inputs.seed=2**53,'image_seed'],
  ['excessive steps',g=>g[5].inputs.steps=81,'image_value'],
  ['invalid sampler option',g=>g[5].inputs.scheduler='../scheduler','image_value'],
  ['multiple images per batch',g=>g[2].inputs.batch_size=2,'image_value'],
  ['unsupported resolution',g=>g[2].inputs.height=511,'image_value'],
  ['miswired model',g=>g[5].inputs.model=['1',1],'image_link'],
  ['cycles',g=>g[5].inputs.latent_image=['5',0],'image_link'],
  ['missing link',g=>g[6].inputs.samples=['50',0],'image_link'],
  ['unconnected node',g=>g[8]=structuredClone(g[3]),'image_link'],
  ['no output',g=>delete g[7],'image_output'],
  ['too many outputs',g=>{for(let n=8;n<=11;n++)g[n]=structuredClone(g[7]);},'image_output']
])test('reject '+desc+' before any local service request',async()=>{
  const app=fixture(),g=sample();change(g);
  await assert.rejects(app.control(request(1,g)),code(why));
  assert.equal(app.traces.length,0);
});
test('PNG container is validated, stripped of text and EXIF and returned without resizing',()=>{
  const hidden=['tEXt','iTXt','zTXt','eXIf','tIME'].map(k=>chunk(k,Buffer.from('prompt and workflow metadata')));
  const out=privatePng(png({hidden}));
  assert.deepEqual([out.width,out.height],[1,1]);
  assert.deepEqual(Buffer.from(out.png,'base64'),png());
});
test('truncated, extra, animated, corrupt and excessive images are rejected',()=>{
  const damaged=png();damaged[30]^=1;
  for(const buf of [png().subarray(0,24),png({after:Buffer.from('tail')}),png({hidden:[chunk('acTL')]}),
    png({depth:7}),png({color:9}),png({hidden:[chunk('ABCD')]}),damaged,Buffer.from('<svg/>')])
    assert.throws(()=>privatePng(buf),code('image_png'));
  for(const args of [{w:999999},{h:0},{w:4096,h:4096}])assert.throws(()=>privatePng(png(args)),code('image_size'));
});
test('connection check returns compatible filenames and count, without system paths or unrelated settings',async()=>{
  const app=fixture();
  const result=await app.control({action:'check',port:8188});
  assert.deepEqual(result,{version:'0.50.0',models:[model],more:false,queued:2});
  assert.ok(app.traces.every(t=>t.options.redirect==='manual'&&t.options.credentials==='omit'&&!t.body));
});
test('modern COMBO options are supported, deduplicated and capped at 500',async()=>{
  const custom=describe('CheckpointLoaderSimple');
  const models=[...Array(501)].map((_,i)=>'model-'+i+'.safetensors');
  custom.CheckpointLoaderSimple.input.required.ckpt_name=['COMBO',{options:['../unsafe.safetensors','sk-'+'a'.repeat(32)+'.safetensors',model,model,...models]}];
  const app=fixture({resolve:({route})=>route.includes('object_info')?sendJson(custom):undefined});
  const result=await app.control({action:'check',port:8188});
  assert.equal(result.models.length,500);assert.equal(result.more,true);
  assert.equal(result.models[0],model);assert.equal(result.models[1],models[0]);
});
test('local service refuses unexpected port values, redirects, incorrect content type and malformed JSON',async()=>{
  const app=fixture();
  for(const port of [1,8000,65536,'8188','http://outside',null,8188.1])
    await assert.rejects(app.control({action:'check',port}),code('port'));
  assert.equal(app.traces.length,0);
  for(const [response,reason] of [[new Response('',{status:307}),'redirect'],[new Response('bad response'),'image_network'],
    [new Response('{}'), 'image_network'],[new Response('{',{headers:{'content-type':'application/json'}}),'image_network'],
    [sendJson({system:{comfyui_version:'not a release'}}),'image_network'],[sendJson({p:'x'.repeat(4*1024*1024)}),'image_size']]){
    const s=fixture({resolve:()=>response});
    await assert.rejects(s.control({action:'check',port:8188}),code(reason));
    assert.equal(s.traces.length,1);
  }
});
test('local definitions must match the built-in module and cannot claim API or partner access',async()=>{
  for(const flag of [{api_node:true},{is_api_node:true},{is_partner_node:true},{python_module:'custom_nodes.fake'}]){
    const info=describe('EmptyImage');Object.assign(info.EmptyImage,flag);
    assert.throws(()=>verifyInfo('EmptyImage',info),code('image_module'));
    const app=fixture({resolve:()=>sendJson(info)});
    await assert.rejects(app.control(request()),code('image_module'));
    assert.ok(!app.traces.some(x=>x.body));
  }
});
test('the selected model and server-provided options and ranges must match at dispatch',async()=>{
  const g=sample(),info=describe('KSampler').KSampler;
  info.input.required.steps=['INT',{max:17}];assert.throws(()=>validateValues(g[5],info),code('image_value'));
  info.input.required.steps=['INT',{min:24}];assert.throws(()=>validateValues(g[5],info),code('image_value'));
  info.input.required.steps=['INT',{}];info.input.required.scheduler=[['other']];assert.throws(()=>validateValues(g[5],info),code('image_value'));
  g[1].inputs.ckpt_name='missing.safetensors';
  const app=fixture();
  await assert.rejects(app.control(request(0,g)),code('image_model'));
  assert.ok(!app.traces.some(x=>x.body));
});
test('consent is mandatory, duplicate request IDs cannot submit a second or changed graph',async()=>{
  const app=fixture();
  await assert.rejects(app.control({...request(),confirm:false}),code('consent'));
  await assert.rejects(app.control({...request(),requestId:''}),code('options'));
  const first=await app.control(request());
  assert.equal(first.state,'queued');
  assert.deepEqual(await app.control(request()),first);
  await assert.rejects(app.control({...request(),save:true}),code('options'));
  assert.equal(app.traces.filter(x=>x.route==='/prompt').length,1);
  assert.deepEqual(Object.keys(app.traces.at(-1).body).sort(),['client_id','prompt']);
  assert.equal(JSON.stringify(first).includes('local-1'),false);
});
test('an ambiguous POST is not replayed when the caller repeats the request ID',async()=>{
  for(const fail of [()=>{throw Error('connection lost');},()=>new Response('not JSON'),()=>sendJson({})]){
    const app=fixture({resolve:({route,body})=>route==='/prompt'&&body?fail():undefined});
    await assert.rejects(app.control(request()),code('image_uncertain'));
    await assert.rejects(app.control(request()),code('image_uncertain'));
    assert.equal(app.traces.filter(x=>x.route==='/prompt').length,1);
  }
});
test('an explicitly rejected request never becomes a tracked job',async()=>{
  for(const response of [new Response('bad input',{status:400}),sendJson({prompt_id:'id',node_errors:{bad:{}}})]){
    const app=fixture({resolve:({route})=>route==='/prompt'?response:undefined});
    await assert.rejects(app.control(request()),code('image_rejected'));
  }
});
test('per-tab limits bound unfinished work and allow fresh requests after two hours',async()=>{
  let clock=1;
  const app=fixture({now:()=>clock});
  for(let i=0;i<4;i++)await app.control(request(i));
  await assert.rejects(app.control(request(5)),code('busy'));
  clock+=7200001;
  assert.ok((await app.control(request(6))).job);
});
test('the oldest completed job is evicted after 24 entries, even when history contains no other jobs',async()=>{
  const app=fixture({resolve:({route})=>route.startsWith('/history/')?sendJson(output(route.split('/').pop())):undefined});
  let first;
  for(let i=0;i<25;i++){
    const {job}=await app.control(request(i));first??=job;
    assert.equal((await app.control({action:'status',job})).state,'completed');
  }
  await assert.rejects(app.control({action:'status',job:first}),code('image_job'));
});
test('unknown jobs stay unconfirmed and errors are redacted',async()=>{
  let fail=false;
  const app=fixture({resolve:({route})=>route==='/queue'?sendJson({queue_running:[],queue_pending:[]}):
    fail&&route.startsWith('/history/')?sendJson({'local-1':{status:{status_str:'error',error:'private'}}}):undefined});
  const {job}=await app.control(request());
  assert.equal((await app.control({action:'status',job})).state,'unknown');
  fail=true;
  const response=await app.control({action:'status',job});
  assert.equal(response.state,'failed');assert.equal(JSON.stringify(response).includes('private'),false);
});
test('queue removal is scoped to this pending job, with a confirmation and two subsequent checks',async()=>{
  let removed=false,confirmations=0;
  const app=fixture({resolve:({route,body})=>{
    if(route==='/queue'&&body){removed=true;return new Response();}
    if(removed&&route==='/queue'){confirmations++;return sendJson({queue_running:[],queue_pending:[[1,'unrelated']]});}
  }});
  const {job}=await app.control(request());
  await assert.rejects(app.control({action:'cancel',job}),code('consent'));
  assert.equal((await app.control({action:'status',job})).position,2);
  assert.equal((await app.control({action:'cancel',job,confirm:true})).state,'removed');
  assert.equal(confirmations,2);
  assert.deepEqual(app.traces.filter(x=>x.route==='/queue'&&x.body).map(x=>x.body),[{delete:['local-1']}]);
  assert.ok(!app.traces.some(x=>x.route==='/interrupt'));
});
test('a running job is never interrupted, and an acknowledged deletion is not proof of removal',async()=>{
  for(const stage of ['running','queued','race']){
    let removed=false,histories=0;
    const app=fixture({resolve:({route,body})=>{
      if(route==='/queue'&&body){removed=true;return new Response();}
      if(route==='/queue'&&(stage==='running'||stage==='race'&&removed))
        return sendJson({queue_running:stage==='running'?[[1,'local-1']]:[],queue_pending:[]});
      if(stage==='race'&&removed&&route.startsWith('/history/')&&++histories>=2)return sendJson(output());
    }});
    const {job}=await app.control(request());
    const result=await app.control({action:'cancel',job,confirm:true});
    assert.equal(result.state,stage==='race'?'completed':stage);
    assert.equal(removed,stage!=='running');
  }
});
test('temporary image references are scoped to a completed output index and sanitized filename',async()=>{
  const app=fixture({resolve:({route})=>route.startsWith('/history/')?sendJson(output()):undefined});
  const {job}=await app.control(request());
  await assert.rejects(app.control({action:'image',job,index:0}),code('image_job'));
  assert.equal((await app.control({action:'status',job})).count,1);
  for(const index of [1,-1,'0',null])await assert.rejects(app.control({action:'image',job,index}),code('image_job'));
  const image=await app.control({action:'image',job,index:0,port:1234,filename:'ignored'});
  assert.deepEqual(image,privatePng(png()));
  assert.equal(app.traces.at(-1).route,'/view?filename=ComfyUI_temp_test_00001_.png&subfolder=&type=temp');
});
test('foreign output names, subdirectories, types and multiple images cannot be fetched',async()=>{
  const base={filename:'ComfyUI_temp_test_00001_.png',type:'temp',subfolder:''};
  for(const bad of [{filename:'other.png'},{filename:'../input.png'},{filename:'ComfyUI_temp_x_1.jpg'},
    {type:'output'},{subfolder:'input'}]){
    const app=fixture({resolve:({route})=>route.startsWith('/history/')?sendJson(output('local-1','10',{...base,...bad})):undefined});
    const {job}=await app.control(request());
    await assert.rejects(app.control({action:'status',job}),code('image_png'));
    assert.ok(!app.traces.some(x=>x.route.startsWith('/view')));
  }
  const many=output();many['local-1'].outputs['10'].images.push(base);
  const app=fixture({resolve:({route})=>route.startsWith('/history/')?sendJson(many):undefined});
  const {job}=await app.control(request());
  await assert.rejects(app.control({action:'status',job}),code('image_output'));
});
test('only the newly generated filename prefix is used for persistent outputs',async()=>{
  let prefix;
  const app=fixture({resolve:({route,body})=>{
    if(route==='/prompt')prefix=body.prompt[10].inputs.filename_prefix;
    if(route.startsWith('/history/'))return sendJson(output('local-1','10',{type:'output',filename:prefix+'_00001_.png'}));
  }});
  const {job}=await app.control({...request(),save:true});
  assert.match(prefix,/^QZ_ModelBridge_[a-f0-9]{12}$/);
  assert.equal((await app.control({action:'status',job})).state,'completed');
});
test('concurrent submissions cannot consume the same slot and closing releases the client',async()=>{
  const settle=Promise.withResolvers();
  const app=fixture({resolve:async({route})=>{if(route==='/prompt')return settle.promise;}});
  const inFlight=app.control(request());
  await assert.rejects(app.control(request(1)),code('busy'));
  settle.resolve(sendJson({prompt_id:'job'}));await inFlight;
  app.close();
  await assert.rejects(app.control({action:'check',port:8188}),code('closed'));
});
test('the UI server requires origin and tab proof, isolates jobs and keeps image data out of model telemetry',async t=>{
  const app=fixture();
  const server=runHost({readAsset:()=>'__TAB_ID__',fetcher:app.fetcher});
  const origin=await server.listen();
  t.after(()=>server.close());
  const tab=async()=>await(await fetch(origin)).text();
  const a=await tab(),b=await tab();
  const post=async(path,payload,token=a,header=origin)=>fetch(origin+'/ui/'+path,{method:'POST',
    headers:{origin:header,'x-qz-tab':token,'content-type':'application/json'},body:JSON.stringify(payload)});
  assert.equal((await post('comfy',request(),a,'https://example.org')).status,403);
  assert.equal((await post('comfy',request(),'missing')).status,403);
  assert.equal(app.traces.length,0);
  const {job}=await(await post('comfy',request())).json();
  assert.ok(job);
  assert.equal((await post('comfy',{action:'status',job},b)).status,404);
  assert.equal((await post('comfy',{action:'status',job})).status,200);
  const state=await(await post('metrics',{})).json();
  assert.deepEqual(state.recent,[]);assert.equal(state.totals.started,0);
  assert.equal(JSON.stringify(state).includes(job),false);
  await post('close',{});
  assert.equal((await post('comfy',{action:'status',job})).status,403);
});

const shape={fit:'pad',invert:false,background:'#FFDD77',targets:[[320,320],[640,420]]};
const resize=(extra={})=>({action:'resize',port:8188,settings:shape,save:false,confirm:true,
  requestId:'local-raster-sizing-request',png:png({hidden:[chunk('tEXt',Buffer.from('private metadata'))]}),...extra});
const loader=()=>({LoadImage:{python_module:'nodes',input:{required:{image:[[],{image_upload:true}]}}}});
function sizingFixture(response){
  return fixture({resolve:async({body,route})=>{
    if(route==='/object_info/LoadImage')return sendJson(loader());
    if(route==='/upload/image')return sendJson({name:body.get('image').name,type:'temp',subfolder:'',...response});
    if(route.startsWith('/history/'))return sendJson(output('local-1','3'));
  }});
}
test('sizing geometry preserves aspect with symmetric padding, supports fill and stretch',()=>{
  const {formats}=ImageFlow.layout(320,160,shape);
  assert.deepEqual(formats[0],{width:320,height:320,sw:320,sh:160,x:0,y:80,crop:'disabled'});
  assert.deepEqual(formats[1],{width:640,height:420,sw:640,sh:320,x:0,y:50,crop:'disabled'});
  const tall=ImageFlow.layout(105,299,{...shape,targets:[[345,199]]}).formats[0];
  assert.equal(tall.sh,199);assert.equal(tall.sw,70);assert.equal(tall.x,137);
  for(const fit of ['center','stretch']){
    const first=ImageFlow.layout(320,160,{...shape,fit}).formats[0];
    assert.equal(first.sw,320);assert.equal(first.sh,320);assert.equal(first.crop,fit==='center'?'center':'disabled');
  }
});
test('sizing rejects invalid fit, geometry, duplicates and overlarge combined outputs',()=>{
  for(const bad of [{targets:[]},{targets:Array(5).fill([100,100])},{targets:[[2048,2048],[2048,2040],[200,200]]},
    {targets:[[320,320],[320,320]]},{fit:'none'},{fit:'../'},{background:'red'},{invert:1},{filename:'file'},
    {targets:[[0,1]]},{targets:[[64,3000]]},{targets:[['100',256]]}])
    assert.throws(()=>ImageFlow.layout(320,160,{...shape,...bad}));
  assert.throws(()=>ImageFlow.layout(4096,1,{...shape,fit:'center',targets:[[64,2048]]}),code('image_aspect'));
  assert.throws(()=>ImageFlow.layout(4096,4096,shape),code('image_size'));
});
test('sizing validates a bounded RGB raster and never forwards source metadata',()=>{
  const raw=resize().png;
  assert.deepEqual(privatePng(raw,{source:true}).bytes,png());
  for(const invalid of [png({w:5}),png({h:2}),png({color:3}),png({color:6}),png({depth:16}),
    png({hidden:[chunk('tRNS')]}),png({hidden:[chunk('acTL')]})])
    assert.throws(()=>privatePng(invalid,{source:true}),code('image_png'));
});
test('a verified temporary upload is the only source of a LoadImage reference',async()=>{
  const app=sizingFixture();
  await app.control(resize());
  const sent=app.traces.filter(n=>n.body);
  assert.deepEqual(sent.map(x=>x.route),['/upload/image','/prompt']);
  const form=sent[0].body;
  assert.deepEqual([...form.keys()],['type','image']);
  assert.equal(form.get('type'),'temp');assert.equal(form.get('image').type,'image/png');
  const image=form.get('image');assert.match(image.name,/^QZ_input_[a-f0-9]{36}\.png$/);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()),png());
  const graph=sent[1].body.prompt;
  assert.equal(graph[1].class_type,'LoadImage');assert.equal(graph[1].inputs.image,image.name+' [temp]');
  assert.throws(()=>normalize(graph),code('image_node'));
  assert.equal(Object.values(graph).filter(n=>n.class_type==='PreviewImage').length,2);
  assert.equal(Object.values(graph).filter(n=>n.class_type==='ImageCompositeMasked').length,1);
});
test('no source file can be selected through import, a filename field or an arbitrary graph',async()=>{
  for(const bad of [{png:'filename'},{png:Buffer.from('<svg/>')},{path:'x'},{graph:photo()},{filename:'x [temp]'},
    {settings:{...shape,graph:photo()}},{confirm:false}]){
    const app=sizingFixture();await assert.rejects(app.control(resize(bad)));assert.equal(app.traces.length,0);
  }
  assert.throws(()=>verifyInfo('LoadImage',loader()),code('image_module'));
  const app=fixture({resolve:({route})=>route==='/object_info/LoadImage'?sendJson({LoadImage:{...loader().LoadImage,api_node:true}}):undefined});
  await assert.rejects(app.control(resize()),code('image_module'));assert.ok(!app.traces.some(n=>n.body));
});
test('a modified upload receipt blocks job submission',async()=>{
  for(const response of [{name:'another.png'},{type:'input'},{subfolder:'sub'},{name:'../other.png'}]){
    const app=sizingFixture(response);
    await assert.rejects(app.control(resize()),code('image_upload'));
    assert.equal(app.traces.filter(n=>n.route==='/prompt').length,0);
  }
});
test('sizing checks retrieved dimensions and ignores unrelated preview records',async()=>{
  const app=sizingFixture();
  const {job}=await app.control(resize({settings:{...shape,targets:[[320,320]]}}));
  assert.equal((await app.control({action:'status',job})).state,'completed');
  await assert.rejects(app.control({action:'image',job,index:0}),code('image_output'));
});
test('binary raster route strictly checks content type, settings, headers and origin before upload',async t=>{
  const app=sizingFixture(),server=runHost({readAsset:()=>'__TAB_ID__',fetcher:app.fetcher});
  const origin=await server.listen();t.after(()=>server.close());
  const tab=await(await fetch(origin)).text();
  const {action,png:bitmap,...params}=resize();
  const send=(header=params,more={},body=bitmap)=>fetch(origin+'/ui/resize',{method:'POST',headers:{
    origin,'x-qz-tab':tab,'content-type':'image/png','x-qz-resize':JSON.stringify(header),...more},body});
  for(const [data,headers] of [[params,{origin:'https://example.org'}],[params,{'x-qz-tab':'wrong'}],
    [params,{'content-type':'application/json'}],[params,{'content-encoding':'unknown'}],[{...params,filename:'x.png'}],
    [{...params,confirm:false}],[{...params,port:22}],[{...params,graph:{}}]]){
    const r=await send(data,headers);assert.ok(r.status>=400&&r.status<500);
  }
  assert.equal(app.traces.length,0);
  const good=await send();assert.equal(good.status,200);
  const out=await good.json();assert.ok(out.job);
  assert.ok(!JSON.stringify(out).includes('QZ_input_'));
});
