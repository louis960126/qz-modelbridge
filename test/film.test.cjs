'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const Film=require('../web/film-flow.js');
const Image=require('../web/image-flow.js');
const {validateNarration}=require('../lib/narration.cjs');
const weights=require('../lib/weights.json');
const files=Object.fromEntries(weights.map(w=>[w.id,w.name]));
const code=code=>({code});
const args={pack:'studio',quality:'normal',seed:42,shape:'wide',length:49,scenes:Film.script('a boat || a boat sails\nwaving sail','小船出發。\n迎著風。')};
const gpu=n=>({type:'cuda',total:n*1024**3,free:n*.8*1024**3});
test('recommendation prefers the actual engine device and budget over system inventory',()=>{
  const m={gpus:[gpu(16)],ram:32*1024**3};
  assert.equal(Film.recommend(m).pack,'studio');
  const low=Film.recommend(m,gpu(6));assert.equal(low.pack,'lite');assert.equal(low.quality,'quick');
  assert.equal(Film.recommend(m,gpu(12)).pack,'wan22');
  assert.equal(Film.recommend(m,{...gpu(48),type:'cpu'}).limited,true);
  assert.equal(Film.recommend({}).limited,true);
  assert.equal(Film.recommend(m,null,{studio:{free:50,remaining:51,reserve:4}}).pack,'wan22');
  const no={free:1,remaining:2,reserve:1};
  assert.equal(Film.recommend(m,null,{studio:no,wan22:no,lite:no}).space,false);
  assert.equal(Film.recommend(m,{...gpu(16),free:100}).busy,true);
});
test('a complete matching smaller set is preferred over a fresh download without oversizing for the GPU',()=>{
  const full={free:100,reserve:1,remaining:0,toCheck:false};
  const half={...full,remaining:12,toCheck:true};
  const m={gpus:[gpu(16)],ram:32*1024**3};
  const d=Film.recommend(m,null,{studio:half,wan22:full,lite:full});
  assert.equal(d.pack,'wan22');assert(d.reused);
  assert.equal(Film.recommend(m,null,{studio:half,wan22:half,lite:full}).pack,'lite');
  assert.equal(Film.recommend(m,gpu(7),{studio:full,wan22:full,lite:half}).pack,'lite');
  assert.equal(Film.recommend(m,null,{studio:full,wan22:full,lite:full}).pack,'studio');
  assert.equal(Film.recommend(m,null,{studio:half,wan22:half,lite:{...full,toCheck:true}}).pack,'studio');
});
test('download estimates disregard resumed offsets, initial samples, stalls and different phases',()=>{
  const calc=Film.speedometer(),event={id:'clip',phase:'download',planned:15000,bytes:1000000};
  const tick=(n,t)=>calc({...event,transferred:n},t);
  assert.deepEqual(tick(0,0),{left:15000,rate:0,seconds:null});
  assert.equal(tick(2000,500).seconds,null);
  assert.deepEqual(tick(4000,2000),{left:11000,rate:2000,seconds:6});
  assert.equal(tick(6000,10000).seconds,null);
  assert.equal(calc({...event,transferred:6000,phase:'verify'},10500),null);
  assert.equal(tick(6000,11000).seconds,null);
  assert.equal(tick(6000,15500).seconds,null);
  assert.equal(calc({...event,transferred:9000,id:'vae21'},16000).seconds,null);
  assert.equal(tick(16000,16500),null);
});
test('every preset produces legal legacy and native structures with exact duration',()=>{
  for(const pack of ['studio','wan22','lite']){
    for(const quality of ['normal','quick','hd']){
      for(const shape of ['wide','tall','square']){
        for(const length of Film.durations(pack)){
          const p=Film.plan({...args,pack,shape,quality,length});
          assert.equal(p.seconds,2*length/p.fps);
          for(const shot of p.shots){
            if(shot.picture)assert.equal(Image.classic({...shot.picture,model:files.sdxl})[5].inputs.seed,shot.picture.seed);
            const lite=pack==='lite';
            const make=lite?Image.wan:pack==='studio'?Image.wanImage:Image.wanText;
            const output=make({...shot.video,unet:lite?files.wan21:files.wan22,vae:lite?files.vae21:files.vae22,clip:files.clip});
            assert.equal(output.video.fps,p.fps);
            assert.equal(output.video.count,length);
            assert.equal(!!output.graph[11],pack==='studio');
            assert.equal(output.graph[6].class_type,lite?'EmptyHunyuanLatentVideo':'Wan22ImageToVideoLatent');
          }
        }
      }
    }
  }
});
test('native Wan 2.2 text workflow has no file reader or custom input option',()=>{
  const s={...Film.plan(args).shots[0].video,unet:files.wan22,clip:files.clip,vae:files.vae22};
  const text=Image.wanText(s);
  assert(!text.filename);assert(!text.graph[6].inputs.start_image);assert(!text.graph[11]);
  assert.throws(()=>Image.normalize(text.graph));
  for(const extra of [{filename:'other.png'},{vae:files.vae21},{unet:files.wan21},{start_image:'a.png'},{save:true},{length:999},{positive:'sk-'+'a'.repeat(60)}])assert.throws(()=>Image.wanText({...s,...extra}));
});
test('title lines, separate still/motion prompts and image constraints are explicit',()=>{
  assert.equal(args.scenes[0].still,'a boat');assert.equal(args.scenes[0].motion,'a boat sails');
  assert.throws(()=>Film.script('a\nb','x'),code('film_caption_count'));
  assert.throws(()=>Film.script('a\nb','',true),code('film_photo_lines'));
  assert.throws(()=>Film.script('a\nb\nc\nd\ne'),code('film_lines'));
  assert.throws(()=>Film.script('a ||'),code('film_lines'));
  assert.throws(()=>Film.script('a || b || c'),code('film_lines'));
  assert.throws(()=>Film.script('a','<speak>'),code('film_script'));
  assert.throws(()=>Film.plan({...args,seed:2**32}),code('film_input'));
  assert.throws(()=>Film.plan({...args,photo:true}),code('film_input'));
  assert.equal(Film.plan({...args,seed:4294967295}).shots[0].video.seed,0);
});
test('speech timing extends only the necessary shot and subtitles align to frame boundaries',()=>{
  const p=Film.plan({...args,voiceSeconds:[1.55,3.6]});
  assert.deepEqual(p.shots.map(x=>[x.start,x.count]),[[0,49],[49,97]]);
  assert.equal(Film.srt(p),'1\r\n00:00:00,000 --> 00:00:02,042\r\n小船出發。\r\n\r\n2\r\n00:00:02,042 --> 00:00:06,083\r\n迎著風。\r\n');
  assert.throws(()=>Film.plan({...args,voiceSeconds:[5,2]}),code('film_voice_long'));
  assert.throws(()=>Film.plan({...args,voiceSeconds:[-1,0]}),code('film_voice'));
  assert.throws(()=>Film.plan({...args,voiceSeconds:[1]}),code('film_script'));
});
test('local speech accepts plain text only, with explicit consent and no credentials or markup',()=>{
  const input={locale:'zh-TW',lines:['船慢慢靠岸。'],confirm:true};
  assert.deepEqual(validateNarration(input),{locale:input.locale,lines:input.lines});
  for(const v of [{locale:'custom'},{confirm:false},{lines:['']},{lines:['<break>']},{lines:['ab\ncd']},{lines:Array(6).fill('a')},{lines:['sk-'+'l'.repeat(40)]}])assert.throws(()=>validateNarration({...input,...v}));
});
test('managed subdirectories are bound by exact normalized path, never just by basename',()=>{
  const dir='ModelBridge/'+'a'.repeat(64)+'/';
  const listed={unet:[dir.replaceAll('/','\\')+files.wan22],clip:[files.clip],vae:[files.vae22],models:[files.sdxl]};
  const match=Film.bind('studio',{...files,wan22:dir+files.wan22},listed);
  assert.equal(match.unet,listed.unet[0]);
  assert.throws(()=>Film.bind('studio',files,listed),code('film_models'));
  assert.throws(()=>Film.bind('lite',files,listed),code('film_models'));
});
function rig(){
  const ac=new AbortController(),plan=Film.plan(args),session={memo:[],plan};
  const events=[],ready=new Map();
  const start=(stage,i)=>{
    const job=stage+i,video=stage==='v';events.push(job);
    const result={job,state:'completed',finished:123,count:video?49:1};
    if(video)result.video={width:832,height:480,count:49,fps:24};
    ready.set(job,result);return {job,state:'queued'};
  };
  const io={progress:()=>{},wait:async()=>{},picture:s=>start('p',s.seed),
    status:async id=>ready.get(id),frame:async job=>({job,index:0,sha256:'a'.repeat(64)}),
    video:(v,src)=>{assert.equal(src.job,'p'+(v.seed-1));return start('v',v.seed);},
    encode:()=>{events.push('encode');return 'movie';}};
  return {session,io,events,ac,start,run:()=>Film.dispatch(session,io,ac.signal)};
}
test('one dispatch renders ordered shots and only encodes when every frame is present',async()=>{
  const r=rig();
  assert.equal(await r.run(),'movie');
  assert.deepEqual(r.events,['p42','v43','p44','v45','encode']);
  assert.equal(r.session.memo[1].source.job,'p44');
});
test('a failed export retries encoding without rendering again',async()=>{
  const r=rig(),encode=r.io.encode;
  r.io.encode=()=>{throw Error('codec');};await assert.rejects(r.run(),/codec/);
  r.io.encode=encode;await r.run();
  assert.deepEqual(r.events,['p42','v43','p44','v45','encode']);
});
test('uncertain submission cannot be replayed by the dispatcher',async()=>{
  const r=rig();r.io.video=()=>{throw Object.assign(new Error(),{code:'image_uncertain'});};
  await assert.rejects(r.run(),code('image_uncertain'));
  await assert.rejects(r.run(),code('image_uncertain'));
  assert.deepEqual(r.events,['p42']);
});
test('a known job can be recovered after missing history with no duplicate POST',async()=>{
  const r=rig(),read=r.io.status;
  r.io.status=async job=>({job,state:'unknown'});
  await assert.rejects(r.run(),code('film_unknown'));
  assert.equal(r.session.current.job,'p42');r.io.status=read;
  await r.run();assert.deepEqual(r.events,['p42','v43','p44','v45','encode']);
});
test('stop, mismatched metadata and rejected jobs prevent dependent work',async()=>{
  const r=rig();r.io.wait=async()=>r.ac.abort();
  await assert.rejects(r.run(),code('cancelled'));assert.deepEqual(r.events,['p42']);
  const q=rig();q.io.status=async job=>({job,state:'failed',finished:1});
  await assert.rejects(q.run(),code('film_render'));assert.equal(q.session.failed,true);assert.deepEqual(q.events,['p42']);
  const f=rig();f.io.frame=async job=>({job,index:0,sha256:'x'});
  await assert.rejects(f.run(),code('image_frame'));assert.deepEqual(f.events,['p42']);
  const w=rig();w.io.video=()=>({job:'v43',state:'completed',finished:12,count:0});
  await assert.rejects(w.run(),code('movie_output'));assert.deepEqual(w.events,['p42']);
});
test('saved film preferences contain only five presentation choices and the timing base',()=>{
  const choices={shape:'tall',quality:'hd',style:'film',format:'auto',fps:24,length:81};
  assert.deepEqual(Film.preferences({...choices,seed:999,prompt:'private',voice:'zh-TW',path:'do not store'}),choices);
  for(const value of [{quality:[]},{shape:'x'},{style:'constructor'},{length:65.4},{fps:16,length:121},{format:'exe'}]){
    assert.equal(Film.preferences({...choices,...value}),null);
  }
});
test('speech normalization preserves pauses, trims the tail and rejects silent samples',()=>{
  const raw=new Float32Array(48000);raw[100]=.23;raw[12000]=-.89;
  const out=Film.speech(raw,48000);
  assert.equal(out.length,16801);assert(Math.abs(out[12000])<=.891);
  assert.equal(out[9000],0);assert(raw[100]>0);
  assert.throws(()=>Film.speech(new Float32Array(600),48000),code('film_voice'));
  assert.throws(()=>Film.speech(Float32Array.of(NaN),48000),code('film_voice'));
  assert.throws(()=>validateNarration({confirm:true,lines:['x'],locale:'zh-TW',speaker:'unknown'}),code('film_voice'));
});
test('version and startup page stay consistent across both release labels',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../web/index.html'),'utf8');
  assert(src.includes('QZ ModelBridge '+require('../package.json').version+'</span>'));
  assert.equal((src.match(/aria-current="page"/g)||[]).length,1);
  assert.match(src,/data-page="film" aria-current="page"/);
  assert.equal(new Set([...src.matchAll(/\sid="([^"]+)"/g)].map(v=>v[1])).size,[...src.matchAll(/\sid="([^"]+)"/g)].length);
});
