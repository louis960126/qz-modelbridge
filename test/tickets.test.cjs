'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {setTimeout:delay}=require('node:timers/promises');
const {tickets}=require('../lib/tickets.cjs');
const {runHost}=require('../lib/server.cjs');
const {Issue}=require('../lib/catalog.cjs');
const signal=()=>new AbortController().signal;
const fail=err=>({error:{code:err instanceof Issue?err.code:'internal'}});
const turn=()=>new Promise(r=>setImmediate(r));
const pull=(p,ids,s=signal())=>p.control({action:'read',tickets:ids},s);
const stop=(p,id)=>p.control({action:'cancel',ticket:id});
function job(pool,n){
  const done=Promise.withResolvers(),id=randomUUID(),abort=new AbortController();
  const state={id,abort,done,released:0};
  pool.start(id,abort,async emit=>{state.review=emit;return done.promise;},()=>state.released++);
  return state;
}
test('a read waits for a new review, reports it once and releases only the complete answer',async t=>{
  const pool=tickets({fail,interval:20});t.after(()=>pool.close());
  const x=job(pool);await turn();
  const a=pull(pool,[x.id]);
  x.review({kind:'manual',text:'review only'});
  assert.deepEqual((await a).frames,[{ticket:x.id,review:{kind:'manual',text:'review only'}}]);
  assert.deepEqual(await pull(pool,[x.id]),{frames:[]});
  const b=pull(pool,[x.id]);
  x.done.resolve({text:'approved'});
  assert.deepEqual((await b).frames,[{ticket:x.id,done:{text:'approved'}}]);
  assert.deepEqual(await pull(pool,[x.id]),{frames:[{ticket:x.id,error:{code:'closed'}}]});
  assert.equal(x.released,1);
});
test('one read may return eight results, with no cross-team leakage or second delivery',async t=>{
  const pool=tickets({fail}),other=tickets({fail});t.after(()=>{pool.close();other.close();});
  const jobs=Array.from({length:8},()=>job(pool));const ids=jobs.map(x=>x.id);
  assert.throws(()=>job(pool),{code:'busy'});
  assert.ok((await pull(other,ids)).frames.every(n=>n.error.code==='closed'));
  jobs.forEach((x,i)=>x.done.resolve({text:String(i)}));await turn();
  const response=await pull(pool,ids);
  assert.equal(response.frames.length,8);
  assert.deepEqual(response.frames.map(f=>f.done.text),['0','1','2','3','4','5','6','7']);
  assert.ok(jobs.every(x=>x.released===1));
  assert.ok((await pull(pool,ids)).frames.every(n=>n.error.code==='closed'));
});
test('invalid ticket, duplicate start and overlapping reads cannot displace an approval',async t=>{
  const pool=tickets({fail});t.after(()=>pool.close());
  const x=job(pool);await turn();
  for(const ids of [[],[x.id,x.id],['invalid'],null,[{}],Array.from({length:9},()=>randomUUID())])
    await assert.rejects(pull(pool,ids),{code:'options'});
  assert.throws(()=>pool.start(x.id,x.abort,()=>{},()=>{}),{code:'options'});
  const first=pull(pool,[x.id]);
  await assert.rejects(pull(pool,[x.id]),{code:'busy'});
  x.done.reject(new Issue('app_denied'));
  assert.equal((await first).frames[0].error.code,'app_denied');
});
test('cancellation and lease expiry revoke pending work, ignoring any late result',async t=>{
  const pool=tickets({fail,lease:30});t.after(()=>pool.close());
  const a=job(pool),b=job(pool);
  const read=pull(pool,[a.id]);
  assert.ok(stop(pool,a.id).ok);
  assert.ok(a.abort.signal.aborted&&!(b.abort.signal.aborted));
  assert.equal((await read).frames[0].error.code,'closed');
  await delay(55);
  assert.ok(b.abort.signal.aborted);
  a.done.resolve({text:'late'});b.done.reject(new Error('private exception'));await turn();
  assert.ok((await pull(pool,[a.id,b.id])).frames.every(f=>f.error.code==='closed'));
  assert.deepEqual([a.released,b.released],[1,1]);
});
test('aborting a pending read keeps an unread answer available to its owner',async t=>{
  const pool=tickets({fail});t.after(()=>pool.close());
  const x=job(pool),controller=new AbortController();
  const read=pull(pool,[x.id],controller.signal);
  controller.abort();
  await assert.rejects(read,{code:'cancelled'});
  x.done.reject(new Error('private details'));
  const result=await pull(pool,[x.id]);assert.equal(result.frames[0].error.code,'internal');
  assert.ok(!JSON.stringify(result).includes('private'));
});
test('closing the owner tab revokes all queued work and stops pending reads',async()=>{
  const pool=tickets({fail});
  const a=job(pool),b=job(pool);await turn();
  const wait=pull(pool,[a.id,b.id]);pool.close();
  await assert.rejects(wait,{code:'cancelled'});
  assert.ok(a.abort.signal.aborted&&b.abort.signal.aborted);
  assert.throws(()=>job(pool),{code:'closed'});
  a.done.resolve({});b.done.resolve({});
});
async function serverFor(t,options={}){
  const service=runHost({readAsset:()=>'__TAB_ID__',...options});
  const origin=await service.listen();
  t.after(()=>service.close());
  const page=async()=>await(await fetch(origin)).text();
  const owner=await page();
  const post=(endpoint,data,tab=owner)=>fetch(origin+'/ui/'+endpoint,{method:'POST',headers:{origin,'x-qz-tab':tab,'content-type':'application/json'},body:JSON.stringify(data)});
  return {post,page};
}
const payload=(role,ticket=randomUUID())=>({ticket,config:{provider:'compatible',port:8123,model:'text',version:'chat'},
  monitor:{channel:'team',role,slot:'A'},messages:[{role:'user',content:'test'}],stream:false,max_tokens:64});
test('high concurrency has eight upstream calls with room for stop, status and per-tab review',async t=>{
  const hold=Promise.withResolvers();let count=0;
  const {post,page}=await serverFor(t,{fetcher:async(url,opts)=>{
    count++;
    await Promise.race([hold.promise,new Promise((_,rej)=>opts.signal.addEventListener('abort',()=>rej(new Error('stopped')),{once:true}))]);
    return Response.json({choices:[{message:{content:'ok'},finish_reason:'stop'}]});
  }});
  const ids=Array.from({length:8},()=>randomUUID());
  const response=await Promise.all(ids.map((id,i)=>post('run',payload(i+1,id))));
  assert.ok(response.every(r=>r.status===202));assert.equal(count,8);
  assert.equal((await post('run',payload(9))).status,429);
  assert.equal((await(await post('metrics',{})).json()).live.length,8);
  const other=await page();
  assert.equal((await post('checkout',{action:'read',tickets:ids},other)).status,409);
  await post('checkout',{action:'cancel',ticket:ids[0]});
  hold.resolve();await turn();
  const batch=await(await post('checkout',{action:'read',tickets:ids})).json();
  assert.equal(batch.frames[0].error.code,'closed');
  assert.equal(batch.frames.filter(x=>x.done?.text==='ok').length,7);
  const metrics=await(await post('metrics',{})).json();
  assert.equal(metrics.totals.stopped,1);assert.equal(metrics.totals.done,7);
  assert.ok(!ids.some(id=>JSON.stringify(metrics).includes(id)));
});
test('client tickets are restricted to a bounded team role and a nonstreaming request',async t=>{
  const {post}=await serverFor(t,{fetcher:async()=>{throw Error('unexpected');}});
  for(const bad of [{monitor:{channel:'lab'}},{monitor:{channel:'team',role:33}},{stream:true},{ticket:'bad'}]){
    assert.equal((await post('run',{...payload(1),...bad})).status,400);
  }
  assert.equal((await(await post('metrics',{})).json()).totals.started,0);
});

test('page release cancels an unticketed model request but leaves a different tab connected',async t=>{
  const started=Promise.withResolvers(),stopped=Promise.withResolvers();
  const {post,page}=await serverFor(t,{fetcher:async(url,{signal})=>{
    if(url.toString().includes('8124'))return Response.json({choices:[{message:{content:'kept'},finish_reason:'stop'}]});
    signal.addEventListener('abort',()=>stopped.resolve(),{once:true});
    started.resolve();await stopped.promise;
    throw new Error('cancel');
  }});
  const other=await page();
  const body=payload(1);delete body.ticket;body.monitor={channel:'lab',slot:'A'};
  const inflight=post('run',body);await started.promise;
  const keep={...body,config:{...body.config,port:8124}};
  assert.equal((await post('close',{})).status,200);
  await Promise.race([stopped.promise,delay(1000,undefined,{ref:false}).then(()=>assert.fail('did not cancel'))]);
  assert.ok(!(await inflight).ok);
  assert.equal((await post('metrics',{})).status,403);
  assert.equal((await(await post('run',keep,other)).json()).text,'kept');
  const counters=await(await post('metrics',{},other)).json();
  assert.equal(counters.totals.started,1);assert.equal(counters.totals.done,1);
});
