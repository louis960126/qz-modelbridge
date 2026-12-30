'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const Flow=require('../web/flow.js');
const ImageFlow=require('../web/image-flow.js');
const Staffing=require('../web/staffing.js');
const Clips=require('../web/movie.js');
const Codec=require('../web/video-codec.js');
const {prepareTeam}=require('../lib/team.cjs');
const {CATALOG}=require('../lib/catalog.cjs');
const {comfy}=require('../lib/comfy.cjs');
const signal=()=>new AbortController().signal;
const code=name=>err=>err.code===name;
const cards={kind:'cards',port:8188,shape:'wide',format:'mp4',seconds:3};
const tool=(id='n2',parents=['n1'],media=cards)=>({id,name:'Local output',duty:'review',parents,slot:'IMG',media});
const writer={id:'n1',name:'writer',duty:'write',slot:'A',parents:[]};
const editor={id:'n3',name:'editor',duty:'edit',slot:'B',parents:['n2']};
const slots={A:{provider:'ollama',port:11434,version:'ollama',model:'a',key:'not shipped'},B:{provider:'lmstudio',version:'chat',port:1234,model:'b'}};
const names={unet:'test_video.safetensors',clip:'test_encoder.safetensors',vae:'test_vae.safetensors'};
const settings={...names,width:512,height:288,seed:10,steps:20,length:17,positive:'demo',negative:''};
const forms=[cards,{kind:'palette',port:8188},{kind:'classic',port:8188,width:512,height:512,seed:1,steps:18,model:''},
  {kind:'wan',port:8188,...names,width:512,height:288,length:17,steps:30,seed:12,format:'webm'},
  {kind:'workflow',port:8188,template:JSON.stringify(ImageFlow.classic({positive:'sample',model:names.unet})),promptId:'3'}];
test('media-only files have no credentials or provider slots and require explicit interactive mode',()=>{
  for(const m of forms){
    const text=Flow.save([tool('n1',[],m)],slots);
    assert.equal(JSON.parse(text).format,'qz-flow/2');
    assert.deepEqual(JSON.parse(text).connections,[]);
    assert.doesNotMatch(text,/not shipped|session|credential/);
    assert.throws(()=>Flow.load(text,CATALOG));
    assert.throws(()=>Flow.load(text.replace('qz-flow/2','qz-flow/1'),CATALOG,{interactive:true}));
    assert.deepEqual(Flow.load(text,CATALOG,{interactive:true}).nodes,[tool('n1',[],m)]);
  }
});
test('mixed team v2 round trip retains ordered parents, no tool secrets or outputs',()=>{
  const nodes=[writer,tool(),editor];
  const raw=Flow.save(nodes,slots,{max_tokens:1024,pause:true,concurrency:2});
  const data=Flow.load(raw,CATALOG,{interactive:true});
  assert.deepEqual(data.nodes,nodes);assert.deepEqual(Object.keys(data.slots),['A','B']);
  assert.equal(data.slots.A.key,'');assert.equal(data.settings.concurrency,2);
  assert.throws(()=>prepareTeam({nodes,slots,pause:false},{self:9999,offline:false}),code('invalid_flow'));
  for(const mutate of [
    d=>d.connections.pop(),d=>d.connections.push({id:'IMG'}),d=>d.roles[1].parents.push('n3'),
    d=>d.roles[1].slot='A',d=>d.roles[1].media.service='remote',d=>d.format='qz-flow/1'
  ]){
    const obj=JSON.parse(raw);mutate(obj);assert.throws(()=>Flow.load(JSON.stringify(obj),CATALOG,{interactive:true}));
  }
});
test('unknown, credential, invalid model, unsafe file and arbitrary graph settings are rejected',()=>{
  for(const m of [
    null,{},[],{...cards,kind:'constructor'},{...cards,kind:'remote'},{...cards,port:80},{...cards,port:65536},
    {...cards,seconds:0},{...cards,seconds:11},{...cards,format:'gif'},{...cards,shape:'letter'},{...cards,save:true},
    {...forms[1],graph:{}},{...forms[2],model:'../hidden.safetensors'},{...forms[3],clip:'clip.ckpt'},{...forms[3],length:129},
    {...forms[3],unet:'sk-'+'s'.repeat(32)+'.safetensors'},{...forms[4],promptId:'1'},
    {...forms[4],template:'{"1":{"class_type":"LoadImage","inputs":{}}}'},{...forms[4],template:'a'.repeat(262145)}
  ])assert.throws(()=>Flow.validate([tool('n1',[],m)]));
  assert.throws(()=>Flow.save([tool('n1',[],{...forms[4],template:forms[4].template.replace('sample','not shipped')})],slots));
});
test('bulk assignment and preserve resizing do not overwrite ComfyUI nodes',()=>{
  const nodes=[writer,tool(),editor];
  const next=Staffing.allocate(nodes,['C','D']);
  assert.deepEqual(next.map(x=>x.slot),['C','IMG','D']);
  assert.deepEqual(next[1],nodes[1]);
  const resized=Staffing.plan(5,'keep','en',nodes,['A','IMG','B']);
  assert.equal(resized.filter(n=>n.slot==='IMG').length,1);assert.doesNotThrow(()=>Flow.validate(resized));
  assert.deepEqual(Staffing.plan(2,'independent','en',[tool('n1',[])],['IMG']).map(n=>n.slot),['A','A']);
});
test('denial preserves successful parent, blocks dependent and retries only unfinished roles',async()=>{
  const results=new Map(),calls=[],nodes=[writer,tool(),editor];let accept=false;
  const task='brief';const options={task,results,nodes,signal:signal(),
    call:async(n,messages)=>{
      calls.push(n.id);assert.notEqual(n.slot,'IMG');
      if(n.id==='n1')return {text:'first line'};
      const content=JSON.parse(messages[1].content);assert.deepEqual(content.upstream,[{role:'Local output',output:'Video created'}]);
      assert.doesNotMatch(JSON.stringify(messages),/mediaJob|internal-handle|first line/);return {text:'ready'};
    },
    mediaCall:async(n,text)=>{
      calls.push(n.id);assert.equal(text,'first line');
      if(!accept)throw Object.assign(Error(),{code:'media_declined'});
      return {text:'Video created',mediaJob:'internal-handle'};
    }};
  assert.equal(await Flow.execute(options),'partial');
  assert.equal(results.get('n3').state,'blocked');assert.equal(results.get('n2').error,'media_declined');
  accept=true;assert.equal(await Flow.execute(options),'done');
  assert.deepEqual(calls,['n1','n2','n2','n3']);
  assert.doesNotMatch(Flow.resultText(Flow.completed(nodes,results,'all'),slots),/internal-handle|mediaJob/);
});
test('multiple tool nodes run one at a time even at the maximum text concurrency',async()=>{
  const results=new Map(),calls=[];let active=0;
  const nodes=Array.from({length:4},(_,i)=>tool('n'+(i+1),[]));
  const status=await Flow.execute({nodes,results,task:'test',signal:signal(),concurrency:8,
    call:()=>assert.fail(),mediaCall:async(n,input)=>{
      assert.equal(active++,0);assert.equal(input,'test');calls.push(n.id);
      await new Promise(r=>setImmediate(r));active--;return {text:'done'};
    }});
  assert.equal(status,'done');assert.deepEqual(calls,nodes.map(n=>n.id));
});
test('only selected inputs reach media nodes and large inputs stop before approval',()=>{
  const results=new Map([['n1',{state:'done',text:'writer'}],['n2',{state:'done',text:'reviewer'}]]);
  assert.equal(Flow.mediaInput(tool('n3',['n2','n1']),'public brief',results),'reviewer\nwriter');
  assert.equal(Flow.mediaInput(tool('n3',[]),'public brief',results),'public brief');
  results.get('n1').text='x'.repeat(65537);assert.throws(()=>Flow.mediaInput(tool(),'test',results),/large/);
});
test('pause, interruption and preserved job reference never generate a duplicate automatic dispatch',async()=>{
  const controller=new AbortController(),results=new Map(),nodes=[writer,tool(),editor];
  const opts={task:'test',nodes,results,signal:controller.signal,pause:true,call:async()=>({text:'caption'}),
    mediaCall:async()=>{controller.abort();throw Object.assign(Error(),{code:'cancelled',mediaJob:'ref-1'});}};
  assert.equal(await Flow.execute(opts),'paused');assert.equal(results.size,1);
  assert.equal(await Flow.execute(opts),'stopped');assert.equal(results.get('n2').state,'stopped');
  assert.equal(results.get('n2').mediaJob,'ref-1');assert.ok(!results.has('n3'));
});
test('card titles have optional colors, line limits and no silently discarded text',()=>{
  const list=Clips.parse('- #fa8A10 台灣\n2. #23852C Hello\n一行文字');
  assert.deepEqual(list[0],{title:'台灣',color:'#FA8A10'});assert.equal(list[1].title,'Hello');assert.equal(list[2].title,'一行文字');
  assert.throws(()=>Clips.parse('a\nb\nc\nd\ne'),code('movie_cards'));
  assert.throws(()=>Clips.parse('#123456'),code('movie_caption'));
  assert.throws(()=>Clips.parse('a'.repeat(121)),code('movie_caption'));
  assert.equal(Clips.parse(Array(20).fill('ok').join('\n'),20).length,20);
});
test('each card asks ComfyUI for a single real background and only sends color and dimensions',()=>{
  const parsed=ImageFlow.cards(['#102040','#FFFFFF'],720,1280);
  assert.deepEqual(parsed.outputs,['2','4']);assert.deepEqual(parsed.prompts,[]);
  assert.equal(parsed.graph['1'].inputs.color,0x102040);
  assert.equal(parsed.graph['3'].inputs.color,0xffffff);
  assert.throws(()=>ImageFlow.cards(['#111111'],1280,1080));
  assert.throws(()=>ImageFlow.cards(Array(5).fill('#111111'),720,720));
});
test('deterministic frame positions and limits at the timeline edges',()=>{
  const scenes=[{seconds:.5},{seconds:3},{seconds:10}];
  for(const fps of [24,30]){
    const t=Clips.sequence(scenes,fps);
    assert.equal(t.frames,13.5*fps);
    assert.deepEqual(t.shots.map(x=>x.start),[0,.5*fps,3.5*fps]);
    assert.equal(Clips.sequence(Array(20).fill({seconds:3}),fps).frames,60*fps);
    for(const seconds of [0,11,Infinity,NaN])assert.throws(()=>Clips.sequence([{seconds}],fps),code('movie_duration'));
    assert.throws(()=>Clips.sequence(Array(7).fill({seconds:10}),fps),code('movie_duration'));
    assert.throws(()=>Clips.sequence(Array(21).fill({seconds:1}),fps),code('movie_scenes'));
  }
  assert.deepEqual(Clips.shape('portrait',1080),[1080,1920]);assert.deepEqual(Clips.shape('wide'),[1280,720]);assert.deepEqual(Clips.shape('square'),[720,720]);
});
test('fixed video settings use one bounded temporary output and never extend the image importer',()=>{
  const r=ImageFlow.wan(settings);
  assert.equal(Object.keys(r.graph).length,10);assert.deepEqual(r.outputs,['10']);
  assert.equal(r.graph[10].class_type,'PreviewImage');assert.equal(r.graph[6].class_type,'EmptyHunyuanLatentVideo');
  assert.equal(r.graph[3].inputs.type,'wan');assert.equal(r.graph[2].inputs.shift,8);assert.equal(r.graph[7].inputs.cfg,6);
  assert.deepEqual(r.video,{width:512,height:288,count:17,fps:16});
  assert.throws(()=>ImageFlow.normalize(r.graph),code('image_node'));
  assert.throws(()=>ImageFlow.normalize({1:{class_type:'SaveVideo',inputs:{}}}),code('image_node'));
  for(const [width,height] of ImageFlow.videoSizes)for(const length of ImageFlow.lengths)
    assert.equal(ImageFlow.wan({...settings,width,height,length}).graph[6].inputs.length,length);
});
test('video graph rejects unsupported settings, arbitrary assets and hidden credentials',()=>{
  for(const patch of [{width:1920},{height:300},{length:16},{length:85},{steps:51},{steps:0},{seed:-1},
    {clip:'https://example.org/file.safetensors'},{vae:'../f.safetensors'},{unet:'x.ckpt'},{seed:0.5},
    {positive:''},{negative:'too large'.repeat(1500)},{positive:'sk-'+'A'.repeat(40)},{batch_size:2},{save:true},{graph:{}}])
    assert.throws(()=>ImageFlow.wan({...settings,...patch}));
});
function videoServer({length=17,badFrame,wrongModule=false}={}){
  const traces=[];
  const json=obj=>Response.json(obj);
  const fetcher=async(url,opts)=>{
    const {pathname}=new URL(url);traces.push({pathname,method:opts.method,body:opts.body&&JSON.parse(opts.body)});
    if(pathname.startsWith('/object_info/')){
      const type=pathname.split('/').at(-1);
      const [schema,,module]=ImageFlow.schema[type]||ImageFlow.videoSchema[type];
      const required=Object.fromEntries(Object.entries(schema).map(([key,v])=>[key,v==='model'?
        [[names[key.split('_')[0]],'../private.safetensors','bad.ckpt','sk-'+'A'.repeat(40)+'.safetensors']]:['test',{}]]));
      return json({[type]:{python_module:wrongModule&&type==='ModelSamplingSD3'?'untrusted':module||'nodes',input:{required}}});
    }
    if(pathname==='/prompt')return json({prompt_id:'movie-1',node_errors:{}});
    if(pathname==='/history/movie-1'){
      const images=Array.from({length},(_,i)=>({type:'temp',subfolder:'',filename:'ComfyUI_temp_LOCAL_'+String(i+1)+'_.png'}));
      if(badFrame)badFrame(images);
      return json({'movie-1':{status:{completed:true,status_str:'success'},outputs:{10:{images}}}});
    }
    throw Error('unexpected '+pathname);
  };
  return {...comfy({port:9876,fetcher}),traces};
}
const videoRequest=()=>({action:'video',port:8188,confirm:true,save:false,settings,requestId:'video-synthetic-001'});
test('only installed safe models pass the dedicated local video catalog filter',async()=>{
  const server=videoServer();
  const data=await server.control({action:'videoModels',port:8188});
  assert.deepEqual(data,{unet:[names.unet],clip:[names.clip],vae:[names.vae]});
  assert.ok(server.traces.every(x=>x.method==='GET'));server.close();
});
test('consent, loopback, exact request fields and no persistent video files are enforced before enqueue',async()=>{
  const server=videoServer();
  for(const patch of [{confirm:false},{port:9876},{port:80},{save:true},{graph:{}},{url:'https://example.org'},{settings:{...settings,width:12}}])
    await assert.rejects(server.control({...videoRequest(),...patch}));
  assert.equal(server.traces.length,0);server.close();
});
test('native model metadata and module must agree before a video job is posted',async()=>{
  for(const wrongModule of [false,true]){
    const server=videoServer({wrongModule});
    await assert.rejects(server.control({...videoRequest(),settings:{...settings,clip:'unlisted.safetensors'}}),code(wrongModule?'image_module':'image_model'));
    assert.ok(server.traces.every(x=>x.method==='GET'));server.close();
  }
});
test('video receipts are idempotent, bounded and scoped to a tab',async()=>{
  const server=videoServer(),other=videoServer();
  const first=await server.control(videoRequest());
  assert.deepEqual(await server.control(videoRequest()),first);
  await assert.rejects(server.control({...videoRequest(),settings:{...settings,steps:7}}),code('options'));
  assert.equal(server.traces.filter(t=>t.method==='POST').length,1);
  const graph=server.traces.find(t=>t.method==='POST').body.prompt;
  assert.deepEqual(graph,ImageFlow.wan(settings).graph);
  await assert.rejects(other.control({action:'status',job:first.job}),code('image_job'));
  const done=await server.control({action:'status',job:first.job});
  assert.equal(done.state,'completed');assert.equal(done.count,17);
  assert.doesNotMatch(JSON.stringify(done),/temp_|safetensors|demo|positive|movie-1/);
  for(const index of [-1,17,1.5,'0'])await assert.rejects(server.control({action:'image',job:first.job,index}),code('image_job'));
  server.close();other.close();
});
test('missing, extra, duplicated and non-temporary frames fail closed',async()=>{
  for(const cfg of [{length:16},{length:18},{badFrame:f=>f[4]=f[0]},{badFrame:f=>f[0].type='output'},
    {badFrame:f=>f[0].filename='unrelated.png'},{badFrame:f=>f[0].subfolder='other'}]){
    const server=videoServer(cfg),{job}=await server.control(videoRequest());
    await assert.rejects(server.control({action:'status',job}));
    await assert.rejects(server.control({action:'image',job,index:0}),code('image_job'));server.close();
  }
});
test('media codecs are explicit, unsupported configurations do not silently change format',async()=>{
  const mp4=Codec.specification('mp4',1280,720,24,true),webm=Codec.specification('webm',720,1280,30,true);
  assert.equal(mp4.video.avc.format,'avc');assert.equal(mp4.audio.codec,'mp4a.40.2');
  assert.equal(webm.video.codec,'vp8');assert.equal(webm.audio.codec,'opus');
  assert.equal(Codec.specification('mp4',832,480,16,false).audio,null);
  for(const args of [['avi',720,720,30],['mp4',1921,1080,30],['webm',1280,720,25],['mp4',1920,1920,30]])
    assert.throws(()=>Codec.specification(...args),code('movie_size'));
  await assert.rejects(Codec.encode({width:720,height:720,fps:30,format:'mp4',count:1801}),code('movie_size'));
});
test('muxers label their own formats and refuse a track without a key frame',async()=>{
  const video=[{time:0,key:true,data:Uint8Array.of(42)}];
  const p={width:720,height:720,fps:30,video,audio:[],videoConfig:Uint8Array.of(1,66,0,40,255,225,0)};
  const mp4=Codec.mp4(p),webm=Codec.webm(p);
  assert.equal(mp4.type,'video/mp4');assert.equal(webm.type,'video/webm');
  assert.equal(Buffer.from(await mp4.arrayBuffer()).toString('ascii',4,8),'ftyp');
  assert.equal(Buffer.from(await webm.arrayBuffer()).readUInt32BE(),0x1a45dfa3);
  video[0].key=false;
  for(const f of [Codec.mp4,Codec.webm])assert.throws(()=>f(p),code('movie_encode'));
});
test('the media preview policy only allows object URLs for audio and video',()=>{
  const raw=readFileSync(join(__dirname,'../lib/server.cjs'),'utf8');
  assert.match(raw,/media-src blob:;/);
  assert.match(raw,/connect-src 'self';/);
  assert.match(raw,/script-src 'self';/);
});
const montage={kind:'montage',shape:'wide',format:'mp4',seconds:3,fit:'contain',transition:'fade'};
test('the local montage node cannot embed a path, a port or a media job identifier',()=>{
  assert.deepEqual(Flow.media(montage),montage);
  for(const bad of [{path:'unrelated.png'},{port:8188},{url:'http://example.org'},{job:'guess'},
    {inputs:[{index:42}]},{transition:'plugin'},{fit:'script'},{seconds:11},{format:'file'}]){
    assert.throws(()=>Flow.media({...montage,...bad}));
  }
});
test('only a text parent can supply captions to local editing',()=>{
  const photo=tool('n2',[],{kind:'palette',port:8188});
  const node=tool('n3',['n2','n1'],montage);
  const results=new Map([['n1',{state:'done',text:'Caption'}],['n2',{state:'done',text:'size and status',mediaJob:'ref'}]]);
  assert.equal(Flow.mediaInput(node,'sensitive task',results,[writer,photo,node]),'Caption');
  assert.equal(Flow.mediaInput({...node,parents:['n2']},'sensitive task',results,[writer,photo,node]),'');
});
for(const locale of ['en','zh-TW'])test(locale+' media examples round trip in browser-only mode',()=>{
  const providers={...CATALOG,...require('../lib/applications.cjs').apps};
  for(const [id,roles] of [['codex-video',['A','IMG']],['comfy-cards',['IMG']],['comfy-montage',['IMG','IMG','IMG']]]){
    const text=readFileSync(join(__dirname,'../examples/'+id+'.'+locale+'.json'),'utf8');
    assert.throws(()=>Flow.load(text,providers));
    const data=Flow.load(text,providers,{interactive:true});
    assert.deepEqual(data.nodes.map(n=>n.slot),roles);
    assert.deepEqual(JSON.parse(text),JSON.parse(Flow.save(data.nodes,data.slots,data.settings)));
    assert.ok(!Flow.looksPrivate(text));
    if(id==='codex-video'){
      assert.equal(data.slots.A.model,'');assert.equal(data.slots.A.provider,'codex');
    }else assert.deepEqual(data.slots,{});
    if(id==='comfy-montage')assert.deepEqual(data.nodes[2].parents,['n1','n2']);
  }
});
