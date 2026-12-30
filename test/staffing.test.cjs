'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Flow=require('../web/flow.js');
const Staffing=require('../web/staffing.js');
const {prepareTeam,teamAnswer}=require('../lib/team.cjs');
const {parseFlags,prepare}=require('../lib/runner.cjs');
const {meter}=require('../lib/meter.cjs');
const {setTimeout:delay}=require('node:timers/promises');
const base=Staffing.plan(3,'merge','en',[],['A','B']);
const slots=Object.fromEntries(['A','B'].map(id=>[id,{provider:'compatible',model:'text-'+id,port:17077,version:'chat'}]));
for(const lang of ['en','zh'])for(const shape of ['keep','merge','chain','independent']){
  test('size 1–32 always produces an ordered, importable '+lang+' team · '+shape,()=>{
    for(let n=1;n<=32;n++){
      const team=Staffing.plan(n,shape,lang,base,['A','B']);
      assert.equal(Flow.validate(team).length,n);
      const text=Flow.save(team,slots,{concurrency:7,max_tokens:512,pause:true});
      const restored=Flow.load(text,require('../lib/catalog.cjs').CATALOG);
      assert.equal(restored.settings.concurrency,7);assert.deepEqual(team,restored.nodes);
      if(shape==='merge'){
        assert.equal(team.filter(x=>!team.some(r=>r.parents.includes(x.id))).length,1);
        assert.ok(team.every(x=>x.parents.length<=8));
      }
      if(shape==='chain')assert.equal(Flow.layers(team).length,n);
      if(shape==='independent')assert.equal(Flow.layers(team).length,1);
    }
  });
}
test('preserving roles keeps customized responsibilities, links and slots',()=>{
  const original=structuredClone(base);original[1].duty='Keep this review';original[2].name='Final editor';
  const grown=Staffing.plan(7,'keep','en',original,['A','B']);
  assert.deepEqual(grown[1],original[1]);assert.equal(grown.at(-1).name,'Final editor');
  assert.equal(grown.at(-1).parents.length,6);assert.deepEqual(Staffing.plan(3,'keep','en',grown,['A','B']),original);
  assert.equal(original.length,3);
});
test('old flows default to 3. Malformed counts and limits are rejected before calling a provider',async()=>{
  const text=Flow.save(base,slots);
  assert.equal(prepare(text,{},null).plan.concurrency,3);
  assert.equal(prepare(text,{'--parallel':'5'},null).plan.concurrency,5);
  for(const n of [-1,0,9,1.5,'2',null,Infinity]){
    assert.throws(()=>Flow.parallel(n));
    assert.throws(()=>Flow.save(base,slots,{concurrency:n}));
    if(n!=='2')assert.throws(()=>parseFlags(['--flow','f','--parallel',String(n)]));
  }
  for(const n of [0,-1,33,1.5])assert.throws(()=>Staffing.plan(n,'keep','en',base,[]));
  const big=Staffing.plan(32,'independent','zh',[],['A']);big.push({...big[0],id:'n33'});
  assert.throws(()=>Flow.validate(big));
  await assert.rejects(Flow.execute({nodes:base,task:'x',results:new Map(),concurrency:0,signal:new AbortController().signal,
    call:()=>assert.fail('not reached')}),/invalid_flow/);
});
for(const concurrency of [1,2,3,4,5,6,7,8])test('32 roles, max active '+concurrency+' with complete direct handoffs',async()=>{
  const nodes=Staffing.plan(32,'merge','zh',[],['A','B']);
  const finished=new Set();let live=0,peak=0;
  const state=await Flow.execute({nodes,concurrency,task:'one',results:new Map(),signal:new AbortController().signal,
    call:async(n,m)=>{
      live++;peak=Math.max(live,peak);
      assert.ok(n.parents.every(id=>finished.has(id)));
      if(n.parents.length)assert.deepEqual(JSON.parse(m.at(-1).content).upstream.map(x=>x.output),n.parents);
      await delay(1);live--;finished.add(n.id);return {text:n.id};
    }});
  assert.equal(state,'done');assert.equal(finished.size,32);assert.equal(peak,concurrency);
});
test('a worker takes the next job before a slow sibling finishes',async()=>{
  const started=[],gate=Promise.withResolvers(),nodes=Staffing.plan(4,'independent','en',[],['A']);
  const ready=Promise.withResolvers();
  const job=Flow.execute({nodes,task:'test',results:new Map(),concurrency:2,signal:new AbortController().signal,
    call:async n=>{started.push(n.id);if(n.id==='n1')await gate.promise;if(n.id==='n4')ready.resolve();return {text:n.id};}});
  const success=await Promise.race([ready.promise.then(()=>true),delay(400,false)]);
  gate.resolve();assert.equal(success,true);assert.equal(await job,'done');assert.equal(started.length,4);
});
test('controls retain the 20-call local relay budget and validate parallelism',async()=>{
  const settings={self:17852,offline:true};
  const make=n=>({nodes:Staffing.plan(n,'merge','en',[],['A','B']),slots,concurrency:6,pause:false});
  assert.throws(()=>prepareTeam(make(21),settings),e=>e.code==='team_quota');
  assert.throws(()=>prepareTeam({...make(20),concurrency:9},settings),e=>e.code==='invalid_flow');
  const selected=prepareTeam(make(20),settings);
  let started=0,peak=0,live=0;
  const fetcher=async()=>{
    started++;live++;peak=Math.max(peak,live);await delay(1);live--;
    return Response.json({choices:[{message:{content:'done'},finish_reason:'stop'}]});
  };
  const stats=meter();
  const result=await teamAnswer(selected,{messages:[{role:'user',content:'agenda'}],max:64,stream:false},
    {signal:new AbortController().signal,fetcher,meter:stats});
  assert.equal(result.text,'done');assert.equal(peak,6);assert.equal(started,20);
  assert.equal(stats.snapshot().recent[0].role,20);
});

test('bulk assignment rotates only through explicit choices and preserves the graph',()=>{
  const source=Staffing.plan(32,'merge','zh',base,['A']);
  const after=Staffing.allocate(source,['B','D','H']);
  assert.equal(after.length,32);
  assert.deepEqual(after.map(n=>n.slot),source.map((_,i)=>'BDH'[i%3]));
  assert.deepEqual(after.map(n=>({...n,slot:'A'})),source);
  after.at(-1).parents.pop();
  assert.notDeepEqual(after.at(-1).parents,source.at(-1).parents);
  assert.equal(source.at(-1).parents.length,5);
});
test('bulk assignment to roots and leaves keeps intermediate synthesis connections unchanged',()=>{
  const source=Staffing.plan(32,'merge','zh',base,['A']);
  const start=Staffing.allocate(source,['C','E'],'first');
  const finish=Staffing.allocate(start,['G'],'last');
  assert.deepEqual(finish.map(n=>n.slot),source.map((_,i)=>i<26?'CE'[i%2]:i===31?'G':'A'));
  Flow.validate(finish);
  const completed=new Map(source.map(n=>[n.id,{state:'done'}]));
  for(const n of finish)if(n.slot!==start.find(m=>m.id===n.id).slot)Flow.invalidate(finish,completed,n.id);
  assert.equal(completed.size,31);assert.equal(completed.has('n32'),false);
});
test('single-role, independent and chained workflows all have well-defined terminals',()=>{
  for(const size of [1,2,8,32])for(const shape of ['independent','chain']){
    const initial=Staffing.plan(size,shape,'en',base,['A']);
    const final=Staffing.allocate(initial,['F'],'last');
    assert.equal(final.filter(n=>n.slot==='F').length,shape==='chain'?1:size);
  }
});
test('empty, repeated and non-connection allocation choices are rejected',()=>{
  for(const pool of [[],['A','A'],['a'],['IMG'],['J'],null,[['B']]])
    assert.throws(()=>Staffing.allocate(base,pool));
  assert.throws(()=>Staffing.allocate(base,['B'],'unknown'));
});
