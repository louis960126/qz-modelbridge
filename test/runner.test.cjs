'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {parseFlags,run}=require('../lib/runner.cjs');
const Flow=require('../web/flow.js');
const {CATALOG}=require('../lib/catalog.cjs');
const roles=[
  {id:'n1',name:'Review',slot:'A',duty:'Identify risks',parents:[]},
  {id:'n2',name:'Plan',slot:'B',duty:'Outline a plan',parents:[]},
  {id:'n3',name:'Audit',slot:'A',duty:'Reconcile both results',parents:['n1','n2']}
];
const slots={
  A:{provider:'compatible',port:17009,model:'local-name',version:'chat'},
  B:{provider:'openai',model:'cloud-name',version:'chat'}
};
const task='CLI boundary test', remoteKey='test-remote-only',localKey='test-local-only';
const review=['--flow','flow.json'], flags=[...review,'--run','--task','question.txt'];
function setup({pause=false,env={},fail=false}={}){
  const text=Flow.save(roles,slots,{pause,max_tokens:768});
  const sent=[],logs=[],errors=[],reads=[];
  const obj={sent,logs,errors,reads,
    options:{environment:env,log:s=>logs.push(s),warn:s=>errors.push(s),read:async name=>{
      reads.push(name);
      return name==='flow.json'?text:task;
    },fetcher:async (url,opts)=>{
      const body=JSON.parse(opts.body);sent.push({url,headers:opts.headers,body});
      if(fail&&body.model==='cloud-name')return new Response('',{status:429});
      return Response.json({choices:[{message:{content:'Answer from '+body.model},finish_reason:'stop'}]});
    }}};
  return obj;
}
const env={QZ_A_LOCAL_API_KEY_17009:localKey,QZ_B_OPENAI_API_KEY:remoteKey};
test('CLI validates input flags before reading a flow',async()=>{
  for(const a of [[],['--run'],[...review,'--run'],[...review,'--flow','file'],[...review,'--all-stages'],[...review,'--secret','private']]){
    assert.throws(()=>parseFlags(a));
    const x=setup();assert.equal(await run(a,x.options),2);assert.equal(x.reads.length,0);
  }
});
test('review reads neither the task nor keys and sends nothing',async()=>{
  const x=setup({env:new Proxy({},{get(){throw Error('Do not read');}})});
  assert.equal(await run([...review,'--task','question.txt','--json'],x.options),0);
  assert.equal(x.sent.length,0);assert.deepEqual(x.reads,['flow.json']);
  const plan=JSON.parse(x.logs[0]);
  assert.deepEqual(plan.stages,[['n1','n2'],['n3']]);
  assert.equal(plan.max_tokens,768);
  assert.equal(plan.connections[0].key,'QZ_A_LOCAL_API_KEY_17009');
  assert.equal(plan.connections[1].key,'QZ_B_OPENAI_API_KEY');
  assert.ok(!x.logs[0].includes(task));
});
test('ordinary provider keys cannot authorize a flow, preflight stops all requests',async()=>{
  const x=setup({env:{OPENAI_API_KEY:remoteKey,QZ_B_ANTHROPIC_API_KEY:remoteKey}});
  assert.equal(await run(flags,x.options),2);
  assert.equal(x.sent.length,0);assert.match(x.errors.join(' '),/Missing provider key/);
  const y=setup({env});
  assert.equal(await run([...flags,'--offline'],y.options),2);assert.equal(y.sent.length,0);
});
test('workflow binds credentials, pin, limit and selected inputs for each call',async()=>{
  const x=setup({env});
  assert.equal(await run([...flags,'--tokens','4096'],x.options),0);
  assert.equal(x.sent.length,3);
  assert.deepEqual(x.sent.map(c=>c.headers.authorization),[localKey,remoteKey,localKey].map(k=>'Bearer '+k));
  assert.equal(x.sent[0].body.max_tokens,4096);
  assert.equal(x.sent[1].body.max_completion_tokens,4096);
  assert.equal(x.sent[2].body.messages[0].role,'system');
  assert.deepEqual(JSON.parse(x.sent[2].body.messages[1].content),{task,upstream:[
    {role:'Review',output:'Answer from local-name'},{role:'Plan',output:'Answer from cloud-name'}]});
  assert.deepEqual(x.logs,['Answer from local-name']);
  assert.ok(!x.errors.join(' ').includes(remoteKey));
});
test('review pauses require explicit CLI override',async()=>{
  const x=setup({env,pause:true});
  assert.equal(await run(flags,x.options),2);assert.equal(x.sent.length,0);
  assert.equal(await run([...flags,'--all-stages','--json'],x.options),0);
  const result=JSON.parse(x.logs[0]);assert.equal(result.state,'done');
  assert.equal(result.roles.length,3);assert.deepEqual(result.terminal,['n3']);
});
test('no incomplete answer is reported as a completed CLI workflow',async()=>{
  const x=setup({env,fail:true});
  assert.equal(await run([...flags,'--json'],x.options),1);
  const result=JSON.parse(x.logs[0]);assert.equal(result.state,'partial');
  assert.equal(result.roles[1].error,'rate');assert.equal(result.roles[2].state,'blocked');
  assert.equal(x.sent.length,2);
});
test('older workflows default to 1024 tokens and new settings round-trip without extra fields',()=>{
  const json=JSON.parse(Flow.save(roles,slots,{max_tokens:55,pause:true,key:'remove'}));
  assert.deepEqual(json.settings,{max_tokens:55,pause:true});
  delete json.settings;
  assert.deepEqual(Flow.load(JSON.stringify(json),CATALOG).settings,{max_tokens:1024,pause:false});
  for(const max_tokens of ['55',-1,4097])assert.throws(()=>Flow.save(roles,slots,{max_tokens}));
  for(const model of ['path/','path//x','..','/evil']){
    json.connections[0].model=model;
    assert.throws(()=>Flow.load(JSON.stringify(json),CATALOG));
  }
});
