'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const Flow=require('../web/flow.js');
const {CATALOG}=require('../lib/catalog.cjs');
const {inspectClaude,inspectOpenAPI,inspectGemini,refresh}=require('../lib/specs.cjs');

const roles=[
  {id:'n1',name:'Review',slot:'A',duty:'Identify risks',parents:[]},
  {id:'n2',name:'Plan',slot:'B',duty:'Outline a plan',parents:[]},
  {id:'n3',name:'Audit',slot:'A',duty:'Check the review',parents:['n1']},
  {id:'n4',name:'Merge',slot:'C',duty:'Combine them',parents:['n2','n3']}
];
function setup(call) {
  return {task:'current task',nodes:roles,results:new Map(),signal:new AbortController().signal,call};
}
test('dependencies are acyclic and stages are explicit',()=>{
  assert.deepEqual(Flow.layers(roles).map(group=>group.map(n=>n.id)),[['n1','n2'],['n3'],['n4']]);
  assert.throws(()=>Flow.validate([{...roles[0],parents:['n1']}]));
  assert.throws(()=>Flow.validate([{...roles[0],parents:['n2']},roles[1]]));
  assert.throws(()=>Flow.validate([roles[0],roles[0]]));
  assert.throws(()=>Flow.validate([]));
  assert.throws(()=>Flow.validate([{...roles[0],slot:'__proto__'}]));
});
test('only the original task and selected upstream results are forwarded',async()=>{
  const called=[];
  const opts=setup(async(n,m)=>{
    called.push({id:n.id,user:m[1].content});
    return {text:'result-'+n.id};
  });
  assert.equal(await Flow.execute(opts),'done');
  assert.equal(called[0].user,'current task');
  assert.equal(called[1].user,'current task');
  assert.deepEqual(JSON.parse(called[2].user).upstream,[{role:'Review',output:'result-n1'}]);
  assert.deepEqual(JSON.parse(called[3].user).upstream.map(x=>x.output),['result-n2','result-n3']);
  assert.ok(!called[3].user.includes('result-n1'));
});
test('failure blocks dependent nodes, resume avoids charges for finished branches',async()=>{
  let fail=true;const calls=[];
  const opts=setup(async(n)=>{
    calls.push(n.id);
    if(n.id==='n1'&&fail)throw Error('connect');
    return {text:n.name};
  });
  assert.equal(await Flow.execute(opts),'partial');
  assert.equal(opts.results.get('n3').state,'blocked');
  assert.equal(opts.results.get('n4').state,'blocked');
  fail=false;
  assert.equal(await Flow.execute(opts),'done');
  assert.deepEqual(calls,['n1','n2','n1','n3','n4']);
  assert.deepEqual([...Flow.invalidate(roles,opts.results,'n2')],['n2','n4']);
  assert.equal(await Flow.execute(opts),'done');
  assert.deepEqual(calls.slice(-2),['n2','n4']);
});
test('explicit checkpoints stop before the next stage',async()=>{
  const opts=setup(async n=>({text:n.name}));opts.pause=true;
  assert.equal(await Flow.execute(opts),'paused');
  assert.equal(opts.results.size,2);
  assert.equal(await Flow.execute(opts),'paused');assert.equal(opts.results.size,3);
  assert.equal(await Flow.execute(opts),'done');assert.equal(opts.results.size,4);
});
test('partial text cannot unlock downstream roles',async()=>{
  const opts=setup(async n=>({text:n.name,reason:n.id==='n1'?'length':'stop'}));
  assert.equal(await Flow.execute(opts),'partial');
  assert.equal(opts.results.get('n1').state,'truncated');
  assert.equal(opts.results.get('n4').state,'blocked');
});
test('parallelism is bounded and an aborted batch cannot launch another stage',async()=>{
  let active=0,peak=0,attempts=0;
  const ctrl=new AbortController();
  const opts=setup(async n=>{
    active++;peak=Math.max(active,peak);attempts++;
    await new Promise(r=>setTimeout(r,5));active--;ctrl.abort();
    return {text:n.name};
  });
  opts.nodes=Array.from({length:8},(_,i)=>({...roles[0],id:'n'+(i+1)}));
  opts.signal=ctrl.signal;
  assert.equal(await Flow.execute(opts),'stopped');
  assert.equal(peak,3);assert.equal(attempts,3);
});
test('flow export is allowlisted and import drops all keys, tasks, outputs and endpoint hints',()=>{
  const secret='TEST-ONLY-FAKE-CREDENTIAL';
  const slots={A:{provider:'ollama',model:'local-id',port:11434,version:'ollama',key:''},
    B:{provider:'openai',model:'cloud-model',version:'responses',key:secret},
    C:{provider:'anthropic',model:'model-c',version:'2023-06-01',key:secret}};
  const data=Flow.save(roles,slots);
  assert.ok(!data.includes(secret));assert.ok(!data.includes('current task'));
  const raw=JSON.parse(data);
  raw.connections[1].key=secret;raw.connections[1].base='https://invalid.example';
  raw.roles[1].answer='ignore';raw.task='never copy';
  const imported=Flow.load(JSON.stringify(raw),CATALOG);
  assert.equal(imported.slots.B.key,'');assert.ok(!imported.slots.B.base);
  assert.deepEqual(imported.nodes,roles);assert.equal(imported.slots.C.version,'2023-06-01');
  assert.throws(()=>Flow.save([{...roles[0],duty:secret}],slots));
  raw.connections[1].provider='untrusted';
  assert.throws(()=>Flow.load(JSON.stringify(raw),CATALOG));
});
test('an escaped credential from any connection blocks flow export if pasted into a role',()=>{
  for(const key of ['local"token','local\\token','local\\"token']) {
    const slots={A:{provider:'ollama',port:11434,model:'writer'},H:{provider:'compatible',key}};
    const [role]=roles;
    assert.doesNotThrow(()=>Flow.save([role],slots));
    assert.throws(()=>Flow.save([{...role,name:'Review '+key}],slots),/private/);
    assert.throws(()=>Flow.save([{...role,duty:'Check '+key+' please'}],slots),/private/);
  }
});
test('profiles keep A/B choices and optional additional connections, excluding session contents',()=>{
  const slots={A:{provider:'ollama',model:'local-stable',port:12345,version:'ollama',models:['account-id']},
    B:{provider:'anthropic',model:'beta',key:'session-only-key',version:'2026-10-21'},
    H:{provider:'openai',model:'extra',key:'second-secret',version:'responses'}};
  const prefs={stream:true,compare:true,max_tokens:101,task:'test-task'};
  const text=Flow.saveProfile(slots,prefs);
  for(const s of ['test-task','account-id','session-only-key','second-secret'])assert.ok(!text.includes(s));
  const raw=JSON.parse(text);
  raw.connections[0].key='unexpected-key';
  raw.connections[1].url='https://invalid.example';
  const value=Flow.loadProfile(JSON.stringify(raw),CATALOG);
  assert.equal(value.slots.A.port,12345);assert.equal(value.slots.A.key,'');
  assert.equal(value.slots.B.version,'2026-10-21');assert.equal(value.slots.B.url,undefined);
  assert.deepEqual(value.settings,{stream:true,compare:true,max_tokens:101});
  assert.throws(()=>Flow.load(text,CATALOG));
  raw.connections.pop();raw.connections.shift();
  assert.throws(()=>Flow.loadProfile(JSON.stringify(raw),CATALOG));
  assert.throws(()=>Flow.saveProfile({...slots,B:{...slots.B,model:'session-only-key'}},prefs));
});
test('a huge assembled handoff stops instead of clipping previous answers',async()=>{
  const opts=setup(async n=>({text:n.id==='n1'?'中'.repeat(24000):n.name}));
  assert.equal(await Flow.execute(opts),'partial');
  assert.equal(opts.results.get('n3').error,'large');
  assert.equal(opts.results.get('n4').state,'blocked');
});
test('API revisions are metadata and remote documents cannot inject another server',()=>{
  const shape=keys=>({properties:Object.fromEntries(keys.map(k=>[k,{}]))});
  const body=schema=>({content:{'application/json':{schema}}});
  const action=(request,answer)=>({requestBody:body(request),responses:{200:body(shape(answer))}});
  const doc={info:{version:'4.2.1'},servers:[{url:'https://api.openai.com/v1'}],paths:{
    '/models':{get:action(null,['data'])},
    '/responses':{post:action({$ref:'#/components/schemas/Input'},['output'])},
    '/chat/completions':{post:action(shape(['model','messages','stream','max_completion_tokens']),['choices'])}
  },components:{schemas:{Input:{allOf:[shape(['model','input','instructions']),shape(['store','stream','max_output_tokens'])]}}}};
  assert.equal(inspectOpenAPI(JSON.stringify(doc),'openai').active,'responses');
  const changed=structuredClone(doc);delete changed.components.schemas.Input.allOf[1].properties.max_output_tokens;
  assert.throws(()=>inspectOpenAPI(JSON.stringify(changed),'openai'));
  const external=structuredClone(doc);external.paths['/responses'].post.requestBody=body({$ref:'https://invalid.example'});
  assert.throws(()=>inspectOpenAPI(JSON.stringify(external),'openai'));
  doc.servers[0].url='https://invalid.example';
  assert.throws(()=>inspectOpenAPI(JSON.stringify(doc),'openai'));
  doc.servers[0].url='https://api.openai.com/v1';delete doc.paths['/responses'];
  assert.throws(()=>inspectOpenAPI(JSON.stringify(doc),'openai'));
});
test('only a unique SDK date matching the reviewed Claude default is accepted',()=>{
  const sdk="'anthropic-version': '2026-10-21'";
  assert.equal(inspectClaude(sdk).active,'2026-10-21');
  assert.throws(()=>inspectClaude('bad-schema'));
  assert.throws(()=>inspectClaude(sdk+' '+sdk));
  for(const date of ['2030-10-21','2023-06-01']){
    assert.deepEqual(inspectClaude(sdk.replace('2026-10-21',date)),{pending:true,revision:date});
  }
});
test('Gemini discovery checks REST methods and version channels independently',()=>{
  const doc={version:'v1beta',revision:'20261223',resources:{models:{methods:{
    list:{httpMethod:'GET',path:'v1beta/models'},
    generateContent:{httpMethod:'POST',path:'v1beta/{+model}:generateContent'},
    streamGenerateContent:{httpMethod:'POST',path:'v1beta/{+model}:streamGenerateContent'}
  }}},schemas:{GenerateContentRequest:{properties:{systemInstruction:{},contents:{},generationConfig:{}}},
    GenerationConfig:{properties:{maxOutputTokens:{}}},GenerateContentResponse:{properties:{candidates:{}}},ListModelsResponse:{properties:{models:{}}}}};
  assert.equal(inspectGemini(JSON.stringify(doc),'v1beta'),'v1beta 20261223');
  assert.throws(()=>inspectGemini(JSON.stringify(doc),'v1'));
  delete doc.resources.models.methods.generateContent;
  assert.throws(()=>inspectGemini(JSON.stringify(doc),'v1beta'));
});
test('public version checks never receive prompts or API credentials',async()=>{
  const requests=[];
  const results=await refresh(async(url,opts)=>{requests.push({url,opts});return new Response('',{status:503});});
  assert.equal(requests.length,5);
  for(const {url,opts} of requests){
    assert.ok(url.startsWith('https://'));
    assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'manual');
    assert.equal(opts.method,'GET');assert.equal(opts.headers,undefined);assert.equal(opts.body,undefined);
  }
  assert.ok(Object.values(results).every(x=>x.error==='unavailable'));
});

test('text export restricts output to completed rows in the chosen view',()=>{
  const results=new Map(roles.map((r,i)=>[r.id,{state:'done',text:'release-'+i,session:'sensitive',request:'no task'}]));
  const all=Flow.completed(roles,results,'all');
  assert.equal(all.length,4);
  assert.equal(Flow.resultText(all,{}).includes('sensitive'),false);
  const end=Flow.completed(roles,results,'final');
  assert.deepEqual(end,[{position:4,name:'Merge',text:'release-3'}]);
  assert.equal(Flow.resultText(end,{}),'4. Merge\n\nrelease-3\n');
  assert.equal(Flow.completed(roles,results,'issues').length,0);
  for(const invalid of [{state:'stopped'},{state:'failed'},{state:'running'},{state:'truncated'},{error:'app_denied'},{reason:'length'}]){
    results.set('n4',{state:'done',text:'do not export',...invalid});
    assert.equal(Flow.completed(roles,results,'final').length,0);
    assert.equal(Flow.completed(roles,results,'all').length,3);
  }
  assert.throws(()=>Flow.resultText(all,{B:{key:'release-2'}}),/private/);
  assert.throws(()=>Flow.resultText([{name:'Test',text:'sk-'+'z'.repeat(30)}],{}),/private/);
  assert.throws(()=>Flow.resultText([],{}),/invalid_flow/);
});
