'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runHost}=require('../lib/server.cjs');
const {meter,ref}=require('../lib/meter.cjs');
const {configure,Issue}=require('../lib/catalog.cjs');
const {generate}=require('../lib/transport.cjs');
const options={provider:'compatible',port:11666,model:'only-test-connector',key:'internal-placeholder'};
const config=configure(options),stamp='aa013737e7aaaa10';
const req={messages:[{role:'user',content:'only-the-gateway-knows-this'}],max_tokens:128};
const success={text:'only-the-user-sees-this',ms:32,firstMs:14,usage:{input:10,output:7}};
const redacted=data=>{
  const json=JSON.stringify(data);
  for(const item of [req.messages[0].content,success.text,options.model,options.key,'user-name-here','119.12.1.1','qz-bridge-secret','private-role-instruction']){
    assert.ok(!json.includes(item));
  }
};
test('the monitor only accepts a letter and an opaque revision',async()=>{
  assert.deepEqual(ref({slot:'ABB',stamp:'outside note'}),{slot:'-',stamp:''});
  assert.deepEqual(ref({slot:'D',stamp},'B'),{slot:'B',stamp});
  const m=meter();
  const result=await m.track(config,{...req,stream:true},{},{slot:'A',stamp,role:70,channel:'user-name-here'},async()=>success);
  assert.equal(result,success);
  const out=m.snapshot(),[r]=out.recent;
  assert.equal(r.state,'done');assert.equal(r.role,null);assert.equal(r.channel,'lab');
  assert.equal(r.firstMs,14);assert.equal(r.input,10);assert.equal(r.output,7);
  assert.equal(out.groups[0].done,1);
  redacted(out);
});
test('concurrent requests, partial usage and error semantics are distinct',async()=>{
  const m=meter();let finish;
  const wait=new Promise(resolve=>{finish=resolve;});
  const first=m.track(config,req,{},{slot:'A'},async()=>{await wait;return success;});
  await m.track(config,req,{},{slot:'A'},async()=>({text:'x',usage:{input:0},reason:'length'}));
  await assert.rejects(m.track(config,req,{},{slot:'B'},async()=>{throw new Issue('rate',429);}));
  await assert.rejects(m.track(config,req,{},{slot:'B'},async()=>{throw new Issue('cancelled',499);}));
  await assert.rejects(m.track(config,req,{},{slot:'B'},async()=>{throw Error(options.key);}));
  const busy=m.snapshot();
  assert.equal(busy.live.length,1);assert.equal(busy.totals.started,5);assert.equal(busy.recent[0].code,'internal');
  assert.equal(busy.totals.outputReports,0);assert.equal(busy.totals.inputReports,1);
  assert.throws(()=>m.clear(),/busy/);
  redacted(busy);finish();await first;
  assert.deepEqual(m.snapshot().totals,{started:5,done:1,truncated:1,failed:2,stopped:1,ms:32,
    firstMs:14,firstReports:1,input:10,output:7,inputReports:2,outputReports:1});
  m.clear();assert.equal(m.snapshot().totals.started,0);assert.deepEqual(m.snapshot().groups,[]);
});
test('rolling history and connection groups are bounded, totals retain earlier requests',async()=>{
  const m=meter();
  for(let i=0;i<77;i++)await m.track(config,req,{},{slot:'D',stamp:i.toString(16).padStart(16,'0')},async()=>success);
  const out=m.snapshot();
  assert.equal(out.groups.length,40);assert.equal(out.totals.started,77);assert.equal(out.totals.input,770);
  assert.equal(out.recent.length,60);assert.equal(out.recent.at(-1).seq,18);
  assert.equal(out.live.length,0);redacted(out);
});
test('OpenAI Chat streaming requests and reads the final usage-only chunk',async()=>{
  const m=meter(),cfg=configure({provider:'openai',model:'test-id',version:'chat',key:options.key,consent:'openai'});
  let captured;
  const fetcher=async(url,opt)=>{
    captured=JSON.parse(opt.body);
    return new Response('data: {"choices":[{"delta":{"content":"ok"},"finish_reason":"stop"}]}\n\n'+
      'data: {"choices":[],"usage":{"prompt_tokens":23,"completion_tokens":4}}\n\ndata: [DONE]\n\n');
  };
  const call=info=>m.track(info,{...req,stream:true,max:128},{fetcher},{slot:'C'},generate);
  const result=await call(cfg);
  assert.equal(result.text,'ok');
  assert.deepEqual(captured.stream_options,{include_usage:true});
  assert.equal(m.snapshot().totals.output,4);
  await call(config);assert.equal(captured.stream_options,undefined);
});
test('a provider may bill a response that ended before visible text',async()=>{
  const m=meter();
  const cfg=configure({provider:'openai',model:'test-id',version:'responses',key:options.key,consent:'openai'});
  const fetcher=async()=>Response.json({status:'incomplete',incomplete_details:{reason:'max_output_tokens'},
    output:[],usage:{input_tokens:31,output_tokens:128}});
  await assert.rejects(m.track(cfg,{...req,stream:false,max:128},{fetcher},{slot:'C'},generate),/no_budget/);
  const out=m.snapshot();
  assert.equal(out.totals.truncated,1);assert.equal(out.totals.output,128);
  assert.equal(out.totals.input,31);assert.equal(out.totals.done,0);redacted(out);
});
async function fixture(t) {
  const sent=[];
  const fetcher=async(url,opts)=>{
    if(!opts.body)return Response.json({data:[{id:config.model}]});
    sent.push(JSON.parse(opts.body));
    const data={choices:[{message:{role:'assistant',content:success.text},finish_reason:'stop'}],usage:{prompt_tokens:11,completion_tokens:23}};
    if(!sent.at(-1).stream)return Response.json(data);
    data.choices[0].delta=data.choices[0].message;
    return new Response('data: '+JSON.stringify(data)+'\n\ndata: [DONE]\n\n');
  };
  const host=runHost({readAsset:()=>'__TAB_ID__',fetcher});
  const origin=await host.listen();t.after(()=>host.close());
  const page=async()=>await (await fetch(origin)).text();
  const id=await page();
  const send=(url,body,headers)=>fetch(origin+url,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)});
  const ui=(area,data={},tab=id)=>send('/ui/'+area,data,{origin,'x-qz-tab':tab});
  const measure=async(tab=id)=>await (await ui('metrics',{},tab)).json();
  const call=(auth,model='qz-bridge',stream=false)=>send('/v1/chat/completions',{messages:req.messages,model,stream},{authorization:'Bearer '+auth});
  return {ui,measure,call,page,id,sent};
}
test('per-tab counters stay private, include UI streams and exclude discovery',async t=>{
  const {ui,measure,page,id,sent}=await fixture(t),other=await page();
  assert.equal((await ui('metrics',{},'forged')).status,403);
  await ui('models',{config:options});assert.equal((await measure()).totals.started,0);
  const monitor={slot:'D',stamp,role:2,channel:'team'};
  for(const stream of [false,true]){
    const r=await ui('run',{config:options,...req,stream,monitor});
    assert.ok((await r.text()).includes(success.text));
  }
  const snapshot=await measure();
  assert.equal(snapshot.totals.done,2);assert.equal(snapshot.totals.output,46);
  assert.equal(snapshot.totals.firstReports,1);assert.equal(snapshot.recent[0].slot,'D');
  assert.equal(snapshot.recent[0].role,2);assert.equal(snapshot.recent[0].channel,'team');
  assert.ok(!JSON.stringify(sent).includes(stamp));redacted(snapshot);
  assert.equal((await measure(other)).totals.started,0);
  await ui('close',{},id);assert.equal((await ui('metrics',{},id)).status,403);
});
test('the local API exposes no log, only its owning page can see the actual calls',async t=>{
  const {ui,measure,call,page}=await fixture(t);
  const other=await page();
  const enabled=await (await ui('enable',{config:options,confirm:true,monitor:{slot:'B',stamp}})).json();
  assert.equal((await call('qz-bridge-secret')).status,401);
  assert.equal((await measure()).totals.started,0);
  const out=await (await call(enabled.secret)).json();
  assert.equal(out.monitor,undefined);assert.equal(out.choices[0].message.content,success.text);
  const summary=await measure();
  assert.equal(summary.recent[0].channel,'bridge');assert.equal(summary.recent[0].slot,'B');
  assert.equal(summary.bridge.remaining,19);assert.equal((await measure(other)).bridge,null);
  redacted(summary);assert.ok(!JSON.stringify(summary).includes(enabled.secret));
  const reset=await (await ui('metrics',{reset:true})).json();
  assert.equal(reset.totals.started,0);assert.equal(reset.bridge.remaining,19);
  await call(enabled.secret);assert.equal((await measure()).totals.done,1);
});
test('one qz-team round records both branches and one join including the final stream',async t=>{
  const {ui,measure,call,sent}=await fixture(t);
  const nodes=['A','B','A'].map((slot,i)=>({id:'n'+(i+1),name:'user-name-here',slot,duty:'private-role-instruction',parents:i===2?['n1','n2']:[]}));
  const team={nodes,pause:false,slots:{A:{...options,monitor:{slot:'C',stamp}},B:options}};
  const session=await (await ui('enable',{team,confirm:true,max_tokens:128})).json();
  assert.equal(session.remaining,6);
  const answer=await (await call(session.secret,'qz-team',true)).text();
  assert.ok(answer.includes('[DONE]'));assert.ok(!answer.includes('private-role-instruction'));
  const out=await measure();assert.equal(out.totals.done,3);
  assert.equal(out.bridge.remaining,5);assert.equal(out.totals.input,33);assert.equal(out.totals.output,69);
  assert.deepEqual(out.recent.map(r=>r.role).sort(),[1,2,3]);
  assert.ok(out.recent.every(r=>r.channel==='team-api'));
  assert.deepEqual(out.recent.filter(r=>r.slot==='A').map(r=>r.stamp),[stamp,stamp]);
  assert.equal(out.recent[0].stream,true);assert.equal(out.recent[1].stream,false);
  assert.ok(!JSON.stringify(sent).includes(stamp));redacted(out);
});
