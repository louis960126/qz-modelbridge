'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {manager,packs,reserve}=require('../lib/weights.cjs');
const {digest,latest,target,version}=require('../lib/upstream.cjs');
const {parseGPU,describeDevice,hardware,chooseRoot,localPath}=require('../lib/device.cjs');
const {runHost}=require('../lib/server.cjs');
const shipped=require('../lib/weights.json');
const code=code=>({code});
const MiB=1024**2;
const getHash=f=>fs.readFile(f).then(digest);
const weights=(fill=2,shape=16)=>{
  const meta={layer:{shape:[shape],dtype:'F16',data_offsets:[0,32]}};
  const json=Buffer.from(JSON.stringify(meta));
  const size=Buffer.alloc(8);size.writeBigUInt64LE(BigInt(json.length));
  return Buffer.concat([size,json,Buffer.alloc(32,fill)]);
};
const descriptor=data=>({id:'vae21',repo:'Comfy-Org/Wan-2.1',file:'split_files/vae/wan_2.1_vae.safetensors',folder:'vae',
  name:'wan_2.1_vae.safetensors',rev:'e'.repeat(40),sha256:digest(data),length:data.length,
  license:'apache-2.0',layout:digest(JSON.stringify([['layer','F16',[16]]]))});
function metadata(item){
  return {id:item.repo,sha:item.rev,gated:false,private:false,cardData:{license:item.license},
    siblings:[{rfilename:item.file,size:item.length,lfs:{sha256:item.sha256,size:item.length}}]};
}
async function sandbox(t){
  const base=await fs.realpath(os.tmpdir());
  const wd=await fs.mkdtemp(path.join(base,'modelbridge-weights-'));
  t.after(async()=>{
    assert.equal(path.dirname(wd),base);assert.equal(await fs.realpath(wd),wd);
    await fs.rm(wd,{recursive:true,force:true,maxRetries:5});
  });
  const root=path.join(wd,'models');
  for(const p of ['vae','diffusion_models'])await fs.mkdir(path.join(root,p),{recursive:true});
  return {root,wd};
}
async function fixture(t,options={}){
  const {root,wd}=await sandbox(t),data=weights(),item=descriptor(data);
  const remote={item,data,range:[],requests:[],mode:'',stop:null};
  const fetcher=async(url,opts)=>{
    remote.requests.push(url);
    assert.equal(opts.redirect,'manual');assert.equal(opts.credentials,'omit');
    assert.equal(opts.headers.authorization,undefined);
    if(url.includes('/api/models/'))return Response.json(metadata(remote.item));
    const [_,a,b]=opts.headers.range.match(/^bytes=(\d+)-(\d+)$/);
    const lo=Number(a),hi=Number(b);remote.range.push(lo);
    if(remote.mode==='redirect')return new Response(null,{status:302,headers:{location:'https://other.invalid/foreign'}});
    if(remote.mode==='ignore')return new Response(data,{status:200});
    if(remote.mode==='offline')throw Error('never disclose URL');
    if(remote.mode==='forbid')return new Response(null,{status:403});
    if(remote.mode==='pause'&&lo>0)remote.stop?.();
    const value=remote.data.subarray(lo,hi+1);
    const bytes=remote.mode==='overflow'?Buffer.concat([value,value]):value;
    const begin=remote.mode==='shift'?lo+1:lo;
    return new Response(bytes,{status:206,headers:{'content-range':'bytes '+begin+'-'+hi+'/'+remote.data.length}});
  };
  const config={fixed:root,fetcher,library:[item],presets:{test:[item.id]},disk:async()=>reserve+MiB,block:24,retryMs:1,...options};
  function instance(overrides={}){
    const m=manager({...config,...overrides});
    const owner={};
    const control=(action,details={},signal)=>m.control(owner,{action,pack:'test',...details},signal);
    const inspect=(online=false,extra={})=>control('inspect',{confirm:true,online,...extra});
    const prepare=(plan,extra={},signal)=>control('prepare',{confirm:true,acceptTerms:true,limit:plan.remaining,ticket:plan.ticket,...extra},signal);
    return {control,prepare,inspect,owner,m};
  }
  const original=path.join(root,item.folder,item.name);
  return {...instance(),instance,root,wd,remote,item,original,data};
}
test('shipped packs use distinct Wan VAE/model pairs and matching totals',()=>{
  const sums={studio:25083045039,wan22:18144966705,lite:9828025775};
  assert.equal(shipped.length,6);
  for(const [id,names] of Object.entries(packs)){
    assert.equal(names.reduce((n,key)=>n+shipped.find(w=>w.id===key).length,0),sums[id]);
  }
  for(const item of shipped){
    assert.match(item.name,/^[a-zA-Z0-9_.-]+\.safetensors$/);assert.equal(item.file.split('/').pop(),item.name);
    assert.match(item.layout,/^[0-9a-f]{64}$/);assert.equal(version(item,item).sha256,item.sha256);
    assert(['Comfy-Org/Wan-2.1','Comfy-Org/Wan-2.2','stabilityai/stable-diffusion-xl-base-1.0'].includes(item.repo));
  }
});
test('machine summary reports known fields only and copes with several GPUs',()=>{
  const rows=parseGPU('GPU A, 16303, 12345, 33\nbad, unknown, 3, 33\nGPU B, 8192, [N/A], [N/A]\n');
  assert.equal(rows.length,2);assert.equal(rows[0].total,16303*MiB);assert.equal(rows[1].free,null);
  const d=describeDevice({name:'cuda:0 NVIDIA GPU : test',vram_total:1234567,vram_free:10,type:'cuda',argv:['private'],uuid:'abc'});
  assert.equal(d.name,'NVIDIA GPU');assert.equal(d.free,10);assert(!JSON.stringify(d).includes('private'));
  assert.equal(describeDevice({type:'invalid',vram_total:12}),null);
  assert.deepEqual(hardware({cpus:[],ram:1234,available:55,gpus:rows,platform:'pc',arch:'x64',user:'omit'}),
    {cpu:'',threads:0,ram:1234,available:55,gpus:rows,platform:'pc',arch:'x64'});
});
test('only known HTTPS hosts are followed without auth, ports or lookalikes',()=>{
  const marked=new URL('https://huggingface.co/x');
  marked.username='fixture';
  assert.throws(()=>target(marked.href),code('model_origin'));
  marked.username='';
  marked.password='fixture';
  for(const u of ['http://huggingface.co/x','https://huggingface.co.evil.invalid/x','https://evil.invalid/hf.co',
    'https://huggingface.co:444/x',marked.href,'https://huggingface.co/#evil','file:///tmp/file','invalid'])
    assert.throws(()=>target(u),code('model_origin'));
  for(const u of ['https://huggingface.co/example','https://cdn-lfs.huggingface.co/x','https://us.aws.cdn.hf.co/x'])
    assert.equal(target(u),u);
});
test('metadata cannot change a path, repository, license, access, precision, hash format or size range',async()=>{
  const item=descriptor(weights());
  for(const [transform,reason='model_metadata'] of [
    [m=>m.id='other/test'],[m=>m.sha='main'],[m=>m.private=true],[m=>m.gated='auto'],
    [m=>m.cardData.license='different','model_license'],[m=>m.siblings[0].rfilename='other.ckpt'],
    [m=>m.siblings.push(m.siblings[0])],[m=>m.siblings[0].lfs.sha256='123'],[m=>m.siblings[0].size++],
    [m=>m.siblings[0].size=m.siblings[0].lfs.size=999999999]]){
    const m=metadata(item);transform(m);
    await assert.rejects(latest([item],{fetcher:async()=>Response.json(m)}),code(reason));
  }
});
test('a metadata-only revision change never causes a download',async t=>{
  const {remote,inspect,prepare,original,data,item}=await fixture(t);
  await fs.writeFile(original,data);remote.item={...item,rev:'f'.repeat(40)};
  const plan=await inspect(true);assert.equal(plan.changed,false);assert.equal(plan.remaining,0);
  assert.equal((await prepare(plan)).files.vae21,item.name);assert.deepEqual(remote.range,[]);
  const local=await inspect();assert.equal(local.files[0].verified,true);
});
test('local roots must exist, contain expected folders, and never cross a link',async t=>{
  const {wd,root}=await sandbox(t);
  for(const x of ['','../models','\\\\host\\models','//host/share','http://example.invalid','relative'])assert.throws(()=>localPath(x),code('model_path'));
  assert.equal(await chooseRoot({directory:root}),root);assert.equal(await chooseRoot({directory:wd}),root);
  assert.equal(await chooseRoot({candidates:[]}),null);
  await assert.rejects(chooseRoot({fixed:root,directory:path.join(root,'vae')}),code('model_path'));
  const dir=path.join(wd,'links');await fs.mkdir(dir);
  await fs.symlink(root,path.join(dir,'models'),process.platform==='win32'?'junction':'dir');
  await assert.rejects(chooseRoot({directory:dir}),code('model_path'));
});
test('only a matching, unexpired, same-tab plan and exact byte approval may write',async t=>{
  let now=1000;
  const x=await fixture(t,{now:()=>now});
  await assert.rejects(x.inspect(true,{confirm:false}),code('consent'));
  await assert.rejects(x.control('inspect',{pack:'__proto__'}),code('options'));
  const plan=await x.inspect();
  for(const bits of [{confirm:false},{acceptTerms:false},{limit:plan.remaining+1},{limit:undefined}]){
    await assert.rejects(x.prepare(plan,bits),code('consent'));
  }
  await assert.rejects(x.m.control({},{action:'prepare',ticket:plan.ticket,confirm:true,limit:plan.remaining,acceptTerms:true}),code('model_expired'));
  now+=30*60*1000;await assert.rejects(x.prepare(plan),code('model_expired'));
  assert.deepEqual(x.remote.requests,[]);
});
test('offline mode forbids all model network calls, including a user-approved resume',async t=>{
  const x=await fixture(t,{offline:true});
  await assert.rejects(x.inspect(true),code('offline'));
  await assert.rejects(x.prepare(await x.inspect()),code('offline'));
  await fs.writeFile(x.original,x.data);
  assert.equal((await x.prepare(await x.inspect())).bytes,0);assert.deepEqual(x.remote.requests,[]);
});
test('low space aborts before transfer; no partial is created',async t=>{
  const x=await fixture(t,{disk:async()=>reserve});
  await assert.rejects(x.prepare(await x.inspect()),code('model_space'));
  assert.deepEqual(x.remote.requests,[]);assert.deepEqual(await fs.readdir(path.dirname(x.original)),[]);
});
test('partial download resumes from its exact offset after a process restart',async t=>{
  const x=await fixture(t);const stop=new AbortController();
  x.remote.mode='pause';x.remote.stop=()=>stop.abort();
  await assert.rejects(x.prepare(await x.inspect(),{},stop.signal),code('cancelled'));
  const y=x.instance();x.remote.mode='';
  const plan=await y.inspect();assert.equal(plan.files[0].resume,24);
  const n=x.remote.range.length;
  const result=await y.prepare(plan);assert.equal(x.remote.range[n],24);assert.equal(result.bytes,x.data.length-24);
  const out=path.join(x.root,'vae',result.files.vae21);
  assert.equal(await getHash(out),x.item.sha256);
  assert.deepEqual(await fs.readdir(path.dirname(out)),[x.item.name]);
  assert.equal((await y.inspect()).remaining,0);
});
test('malformed range, unsafe redirect and exhausted retries do not publish a file or expose signed URLs',async t=>{
  for(const [mode,reason] of [['ignore','model_range'],['shift','model_range'],['overflow','model_range'],
    ['redirect','model_origin'],['offline','model_network'],['forbid','model_network']]){
    const x=await fixture(t);x.remote.mode=mode;
    await assert.rejects(x.prepare(await x.inspect()),e=>e.code===reason&&!e.message.includes('URL'));
    assert(x.remote.range.length<=4);
    const plan=await x.inspect();assert.equal(plan.remaining,plan.total);
    assert(!x.remote.requests.some(u=>u.includes('other.invalid')));
  }
});
test('unexpected hash or structure never replaces an installed original',async t=>{
  for(const incorrect of ['hash','layout']){
    const x=await fixture(t);
    await fs.writeFile(x.original,x.data);
    x.remote.data=incorrect==='layout'?weights(8,17):weights(9);
    x.remote.item={...descriptor(incorrect==='hash'?weights(7):x.remote.data),rev:'d'.repeat(40)};
    const plan=await x.inspect(true);
    assert.equal(plan.files[0].found,false);
    assert.equal(plan.remaining,x.data.length);
    await assert.rejects(x.prepare(plan),code('model_'+incorrect));
    assert.equal(await getHash(x.original),x.item.sha256);
    const local=await x.inspect();assert.equal(local.remaining,0);
    assert.equal((await x.prepare(local)).bytes,0);
  }
});
test('a compatible new digest is activated as a complete set and reused offline',async t=>{
  const x=await fixture(t);await fs.writeFile(x.original,x.data);
  await x.prepare(await x.inspect());
  const fresh=weights(7);
  x.remote.data=fresh;x.remote.item={...descriptor(fresh),rev:'f'.repeat(40)};
  const plan=await x.inspect(true);assert(plan.changed);assert.equal(plan.remaining,fresh.length);
  const r=await x.prepare(plan);assert.match(r.files.vae21,/^ModelBridge\/[a-f0-9]{64}\//);
  assert.equal(await getHash(x.original),x.item.sha256);
  assert.equal(await getHash(path.join(x.root,'vae',r.files.vae21)),digest(fresh));
  const offline=x.instance({offline:true});const n=x.remote.requests.length;
  const local=await offline.inspect();assert.equal(local.files[0].sha256,digest(fresh));assert.equal(local.remaining,0);
  await offline.prepare(local);assert.equal(x.remote.requests.length,n);
  await assert.rejects(offline.prepare(local),code('model_expired'));
});
test('a bad user file is not overwritten and a manual approval covers only the rescan',async t=>{
  const x=await fixture(t);const other=weights(3);await fs.writeFile(x.original,other);
  await assert.rejects(x.prepare(await x.inspect()),code('model_hash'));
  assert.equal(x.remote.requests.length,0);
  const plan=await x.inspect();assert(plan.files[0].conflict);assert.equal(plan.remaining,x.data.length);
  const r=await x.prepare(plan);assert.notEqual(r.files.vae21,x.item.name);
  assert.equal(await getHash(x.original),digest(other));
});
test('a link or hard-linked partial cannot be used to modify another file',async t=>{
  const x=await fixture(t);
  const dir=path.join(x.root,'vae','ModelBridge',x.item.sha256);
  const other=path.join(x.wd,'original');await fs.writeFile(other,'keep');
  await fs.mkdir(dir,{recursive:true});await fs.link(other,path.join(dir,'download.part'));
  await assert.rejects(x.inspect(),code('model_conflict'));assert.equal(await fs.readFile(other,'utf8'),'keep');
  const y=await fixture(t);
  const target=path.join(y.wd,'linked');await fs.mkdir(target);
  await fs.symlink(target,path.join(y.root,'vae','ModelBridge'),process.platform==='win32'?'junction':'dir');
  await assert.rejects(y.inspect(),code('model_path'));assert.deepEqual(await fs.readdir(target),[]);
});
test('folder or file changes between the estimate and execution stop the plan',async t=>{
  const x=await fixture(t);const plan=await x.inspect();
  await fs.writeFile(x.original,x.data);
  await assert.rejects(x.prepare(plan),code('model_changed'));
  assert.equal(x.remote.requests.length,0);
  const next=await x.inspect();
  await fs.truncate(x.original,9);await assert.rejects(x.prepare(next),code('model_changed'));
});
test('only one live installation at a time; progress contains no path',async t=>{
  let unblock,enter;
  const start=new Promise(resolve=>enter=resolve),barrier=new Promise(resolve=>unblock=resolve);
  let stall=false;
  const x=await fixture(t,{disk:async()=>{if(stall){enter();await barrier;}return reserve+10000;}});
  const a=await x.inspect(),other={};
  const b=await x.m.control(other,{action:'inspect',pack:'test'});
  stall=true;
  const run=x.prepare(a);
  try{
    await start;
    const status=await x.control('progress');assert.equal(status.active,true);assert(!JSON.stringify(status).includes('path'));
    await assert.rejects(x.m.control(other,{action:'prepare',ticket:b.ticket,confirm:true,limit:b.remaining,acceptTerms:true}),code('model_busy'));
    await assert.rejects(x.inspect(),code('model_busy'));
  }finally{unblock();}
  await run;assert.equal((await x.control('progress')).active,false);
});
test('large weight preparations send live bounded progress and a typed terminal error in one HTTP request',async t=>{
  const {root}=await sandbox(t);
  const host=runHost({modelsDir:root,readAsset:()=>'<html>__TAB_ID__</html>',fetcher:async()=>{
    await new Promise(resolve=>setTimeout(resolve,720));
    return new Response('incorrect range',{status:200});
  }});
  const origin=await host.listen(0);t.after(()=>host.close());
  const tab=(await (await fetch(origin)).text()).match(/[a-f0-9]{64}/)[0];
  const post=data=>fetch(origin+'/ui/weights',{method:'POST',body:JSON.stringify(data),
    headers:{'content-type':'application/json',origin,'x-qz-tab':tab}});
  const p=await (await post({action:'inspect',pack:'lite'})).json();
  const req={action:'prepare',ticket:p.ticket,stream:true,limit:p.remaining,confirm:true,acceptTerms:true};
  const res=await post(req);
  assert.match(res.headers.get('content-type'),/application\/x-ndjson/);
  const raw=await res.text();
  assert(!raw.includes(root)&&!raw.includes('https')&&!raw.includes(p.ticket));
  const parts=raw.trim().split('\n').map(line=>JSON.parse(line));
  assert.equal(parts[0].stream,true);
  const progress=parts.find(v=>v.delta?.phase==='download').delta;
  assert.equal(progress.id,'clip');assert.equal(progress.planned,p.remaining);
  assert.equal(progress.transferred,0);assert.equal(progress.done,0);
  assert.equal(progress.work,p.total+p.remaining);
  assert.equal(parts.at(-1).error.code,'model_range');
  const again=await post(req);
  assert.equal(JSON.parse((await again.text()).trim().split('\n').at(-1)).error.code,'model_expired');
});
test('weights and desktop voice HTTP controls are tab-only, offline metadata cannot contact the internet',async t=>{
  let hits=0;
  const host=runHost({readAsset:()=>'<html>__TAB_ID__</html>',offline:true,fetcher:async()=>{hits++;throw Error();}});
  const origin=await host.listen(0);t.after(()=>host.close());
  const page=await fetch(origin);const tab=(await page.text()).match(/[a-f0-9]{64}/)[0];
  const post=(action,body,headers={})=>fetch(origin+'/ui/'+action,{method:'POST',body:JSON.stringify(body),
    headers:{'content-type':'application/json',origin,'x-qz-tab':tab,...headers}});
  for(const action of ['narration','weights']){
    assert.equal((await post(action,{},{'x-qz-tab':'missing'})).status,403);
    assert.equal((await post(action,{},{origin:'https://foreign.invalid'})).status,403);
  }
  const reply=await post('weights',{action:'inspect',pack:'studio',online:true,confirm:true});
  assert.equal(reply.status,403);assert.equal((await reply.json()).error.code,'offline');
  assert.equal((await post('narration',{lines:['hello'],locale:'en-US'})).status,403);assert.equal(hits,0);
});
