'use strict';
// Offline contract tests. These exercise the same routes, approval queue and
// wire protocol used by the Windows executable. No installed app is launched.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runHost}=require('../lib/server.cjs');
const {broker,apps}=require('../lib/applications.cjs');
const {configure,Issue}=require('../lib/catalog.cjs');
const {cleanEnv,authSite}=require('../lib/native.cjs');
const {codex,accountInfo,guard,quota}=require('../lib/codex.cjs');
const {acpAgent,acpAccount,acpReject,googleQuota}=require('../lib/agents.cjs');
const Flow=require('../web/flow.js');
const meta={models:['text-v1'],billing:'subscription',plan:'Plus',defaultModel:'text-v1'};
const request={messages:[{role:'user',content:'private example input'}],stream:false,max:512};
const tutorial={provider:'claudeDesktop',consent:'claudeDesktop',version:'manual-copy',model:'desktop-choice',billing:'manual'};
function fixed(overrides={}){
  const driver={
    inventory:async()=>({platform:true,desktop:true,found:{codex:'not-a-public-path'}}),
    loginTerminal:async()=>{},stamp:()=>1,verify:async()=>1,withFolder:async fn=>fn('/isolated'),
    ...overrides
  };
  return driver;
}
function runtime(opts={}){
  const calls=[];
  const adapter=async({job,mode})=>{
    calls.push(mode);
    if(!job)return {...meta};
    job.match({...meta});
    await job.review('private example output','codex-tool');
    return {text:'private example output',approval:'codex-tool',usage:{input:5,output:3},reportedModel:'text-v1',firstMs:10};
  };
  const b=broker({driver:fixed(),adapters:{codex:adapter},...opts});
  return {calls,b};
}
const connect={action:'connect',provider:'codex',consent:'codex'};
const options=info=>({provider:'codex',model:'text-v1',version:'codex-app',consent:'codex',session:info.session,billing:info.billing});
const is=code=>e=>e.code===code;
async function launch(t,overrides={}){
  let factories=0;
  const server=runHost({readAsset:()=>'__TAB_ID__',makeBroker:()=>{factories++;return runtime().b;},
    fetcher:()=>{throw Error('Unexpected outbound API');},...overrides});
  const origin=await server.listen();
  t.after(()=>server.close());
  const page=async()=>await(await fetch(origin)).text();
  const tab=await page();
  const post=(endpoint,payload,token=tab,via=origin)=>fetch(origin+'/ui/'+endpoint,{method:'POST',headers:{
    'x-qz-tab':token,origin:via,'content-type':'application/json'},body:JSON.stringify(payload)});
  const json=async(...args)=>(await post(...args)).json();
  return {post,json,page,tab,factories:()=>factories};
}
async function readFrame(reader){
  const piece=await reader.read();
  assert.ok(!piece.done);
  return JSON.parse(piece.value.trim());
}
test('the native process environment omits provider keys, overrides and preload flags',()=>{
  const x=cleanEnv({PATH:'bin',SystemRoot:'sys',home:'home',API_KEY:'x',OPENAI_API_KEY:'x',GEMINI_API_KEY:'x',CLAUDE_CODE_OAUTH_TOKEN:'x',
    ANTHROPIC_AUTH_TOKEN:'x',GITHUB_TOKEN:'x',NODE_OPTIONS:'x',CODEX_HOME:'x',CLAUDE_CONFIG_DIR:'x',HTTP_PROXY:'x',GOOGLE_APPLICATION_CREDENTIALS:'x'});
  assert.deepEqual(x,{PATH:'bin',SystemRoot:'sys',home:'home'});
});
test('browser catalogue separates apps from relay providers and the CLI',async t=>{
  const {json}=await launch(t);
  const catalogue=await json('catalog',{});
  assert.equal(Object.keys(catalogue.providers).length,9);
  for(const [provider,meta] of Object.entries(catalogue.applications)){
    assert.equal(meta.scope,'application');
    assert.equal(catalogue.providers[provider],undefined);
    const config={provider,model:'text-v1',version:meta.protocol};
    assert.throws(()=>configure(config),is('provider'));
    for(const path of ['kit','enable','models']){
      const response=await json(path,{config,confirm:true});
      assert.equal(response.error.code,'provider');
    }
  }
});
test('offline mode rejects apps even before discovery and login',async t=>{
  const {post,factories}=await launch(t,{offline:true});
  for(const data of [{action:'scan'},connect,{...connect,action:'login'}])assert.equal((await post('applications',data)).status,403);
  assert.equal((await post('run',{config:tutorial,...request})).status,403);
  assert.equal(factories(),0);
});
test('app actions and decisions require both a tab and matching origin',async t=>{
  const {post,tab,factories}=await launch(t);
  for(const path of ['applications','decision']){
    assert.equal((await post(path,connect,'unknown')).status,403);
    assert.equal((await post(path,connect,tab,'http://wrong.invalid')).status,403);
  }
  assert.equal(factories(),0);
});
test('scan reveals only fixed installation flags, never binary paths',async()=>{
  const {b,calls}=runtime();
  const found=await b.control({action:'scan'});
  assert.equal(found.desktop,true);assert.equal(found.installed.codex,true);assert.equal(found.installed.copilot,false);
  assert.ok(!JSON.stringify(found).includes('path'));assert.deepEqual(calls,[]);
  await assert.rejects(b.control({action:'connect',provider:'codex'}),is('consent'));
  await assert.rejects(b.control({...connect,provider:'__proto__'}),is('provider'));
  await assert.rejects(b.control({...connect,provider:'copilot',consent:'copilot'}),is('app_missing'));b.close();
});
test('an unsigned binary cannot authenticate or receive a task',async()=>{
  const {b,calls}=runtime({driver:fixed({verify:async()=>{throw new Issue('app_verify');}})});
  await assert.rejects(b.control(connect),is('app_verify'));
  await assert.rejects(b.control({...connect,action:'login'}),is('app_verify'));
  assert.deepEqual(calls,[]);b.close();
});
test('billing class, model, native version and capability are checked before dispatch',async()=>{
  const {b,calls}=runtime();
  const config=options(await b.control(connect));
  for(const extra of [{key:'no'},{port:1234},{base:'other'},{version:'other'},{method:'run'},{command:'other'}])
    assert.throws(()=>b.configure({...config,...extra}),is('options'));
  assert.throws(()=>b.configure({...config,billing:'account'}),is('app_changed'));
  assert.throws(()=>b.configure({...config,model:'unlisted'}),is('app_model'));
  assert.throws(()=>b.configure({...config,session:'other'}),is('app_stale'));
  assert.throws(()=>b.configure({...config,consent:null}),is('consent'));
  assert.deepEqual(calls,['connect']);b.close();
});
test('connection references are tab-specific, cannot survive disconnect or idle expiry',async()=>{
  let clock=10;
  const {b}=runtime({now:()=>clock});
  const data=options(await b.control(connect));
  const other=runtime().b;
  assert.throws(()=>other.configure(data),is('app_stale'));
  clock+=1800000;
  assert.throws(()=>b.configure(data),is('app_stale'));
  const again=options(await b.control(connect));
  assert.notEqual(again.session,data.session);assert.equal(b.configure(again).id,'codex');
  await b.control({action:'disconnect',provider:'codex'});
  assert.throws(()=>b.configure(again),is('app_stale'));other.close();b.close();
});
test('a replaced binary requires reconnecting even if its new signature is valid',async()=>{
  let stamp=10;
  const {b,calls}=runtime({driver:fixed({verify:async()=>stamp,stamp:()=>stamp})});
  const config=b.configure(options(await b.control(connect)));
  stamp++;
  await assert.rejects(b.generate(config,request,{onReview:()=>{}}),is('app_changed'));
  assert.deepEqual(calls,['connect']);b.close();
});
test('the local approval route releases only the matching text once, with no trace content',async t=>{
  const {json,post,page}=await launch(t);
  const info=await json('applications',connect),cfg=options(info);
  const response=await post('run',{config:cfg,...request,monitor:{slot:'A',role:2,channel:'team'}});
  assert.match(response.headers.get('content-type'),/ndjson/);
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
  const {review}=await readFrame(reader);
  assert.equal(review.kind,'codex-tool');
  assert.equal((await json('metrics',{})).live[0].approval,'waiting');
  const allow={id:review.id,allow:true,text:'attempted replacement'};
  assert.equal((await post('decision',allow,await page())).status,409);
  assert.equal((await post('decision',{...allow,allow:1})).status,409);
  assert.equal((await post('decision',allow)).status,200);
  assert.equal((await post('decision',allow)).status,409);
  const {done}=await readFrame(reader);
  assert.equal(done.text,review.text);assert.equal(done.approval,'codex-tool');
  const snapshot=await json('metrics',{}),wire=JSON.stringify(snapshot);
  for(const value of ['private example',review.id,cfg.session,'attempted replacement'])assert.ok(!wire.includes(value));
  assert.equal(snapshot.recent[0].billing,'subscription');
  assert.equal(snapshot.recent[0].approval,'codex-tool');
  assert.equal(snapshot.totals.done,1);
});
test('pending approvals are revoked on tab close',async t=>{
  const {json,post,tab}=await launch(t);
  const config=options(await json('applications',connect));
  const stream=(await post('run',{config,...request})).body.pipeThrough(new TextDecoderStream()).getReader();
  const frame=await readFrame(stream);
  assert.ok(frame.review.id);await json('close',{});
  assert.equal((await readFrame(stream)).error.code,'cancelled');
  assert.equal((await post('decision',{id:frame.review.id,allow:true},tab)).status,403);
});
for(const branch of ['decline','timeout','disconnect','stop'])test('an outstanding result is not released after '+branch,async()=>{
  const {b}=runtime({reviewMs:25});
  const config=b.configure(options(await b.control(connect)));
  let ticket;
  const controller=new AbortController();
  const output=b.generate(config,request,{signal:controller.signal,onReview:r=>{
    ticket=r.id;
    if(branch==='decline')b.decision({id:r.id,allow:false});
    if(branch==='disconnect')b.control({action:'disconnect',provider:'codex'});
    if(branch==='stop')controller.abort();
  }});
  await assert.rejects(output,is(branch==='decline'?'app_denied':branch==='timeout'?'app_expired':'cancelled'));
  assert.throws(()=>b.decision({id:ticket,allow:true}),is('app_stale'));
  b.close();
});
test('an adapter cannot replace already accepted text',async()=>{
  const changed=async({job})=>{
    if(!job)return meta;
    job.match(meta);await job.review('accepted','handoff');
    return {text:'unapproved',approval:'handoff'};
  };
  const {b}=runtime({adapters:{codex:changed}});
  const config=b.configure(options(await b.control(connect)));
  await assert.rejects(b.generate(config,request,{onReview:p=>b.decision({id:p.id,allow:true})}),is('app_denied'));b.close();
});
test('four simultaneous releases use four distinct one-use tickets, never a session grant',async t=>{
  const {post,json}=await launch(t);
  const config=options(await json('applications',connect));
  const readers=await Promise.all(Array.from({length:4},async()=>(
    await post('run',{config,...request})).body.pipeThrough(new TextDecoderStream()).getReader()));
  const frames=await Promise.all(readers.map(readFrame));
  assert.equal(new Set(frames.map(v=>v.review.id)).size,4);
  assert.equal((await post('run',{config,...request})).status,429);
  for(const i of [3,1,0,2])assert.deepEqual(await json('decision',{id:frames[i].review.id,allow:i!==0}),{ok:true});
  const released=await Promise.all(readers.map(readFrame));
  assert.equal(released[0].error.code,'app_denied');assert.equal(released.filter(r=>r.done).length,3);
});
test('manual desktop handoff never starts an executable and requires explicit pasted text',async()=>{
  const b=broker({driver:{}}),cfg=b.configure(tutorial);
  const out=await b.generate(cfg,request,{onReview:r=>{
    assert.equal(r.kind,'manual');assert.ok(r.text.includes(request.messages[0].content));
    for(const text of ['',null,' '])assert.throws(()=>b.decision({id:r.id,allow:true,text}),is('empty'));
    assert.throws(()=>b.decision({id:r.id,allow:true,text:'x'.repeat(65537)}),is('large'));
    assert.throws(()=>b.decision({id:r.id,allow:true,text:'sk-'+'x'.repeat(30)}),is('app_private'));
    b.decision({id:r.id,allow:true,text:'Reviewed in Desktop'});
  }});
  assert.equal(out.text,'Reviewed in Desktop');assert.equal(out.approval,'manual');assert.equal(out.usage.input,null);
  b.close();
});
test('a stored native team contains no connection capability, acknowledgements or private key',()=>{
  const nodes=[{id:'n1',name:'One',slot:'A',duty:'Summarize',parents:[]}];
  const data=Flow.save(nodes,{A:{...options({session:'hidden-session',billing:'subscription'}),key:'private key',acknowledge:'codex'}});
  assert.ok(!/hidden-session|acknowledge|private key|subscription/.test(data));
  const loaded=Flow.load(data,apps);
  assert.equal(loaded.slots.A.provider,'codex');assert.equal(loaded.slots.A.key,'');
  assert.throws(()=>Flow.load(data,require('../lib/catalog.cjs').CATALOG));
});
test('manual steps are scheduled after automatic siblings, not during their approval window',async()=>{
  const nodes=['n1','n2','n3'].map((id,i)=>({id,name:id,duty:'Work',slot:'ABC'[i],parents:i===2?['n1','n2']:[]}));
  const order=[],results=new Map();
  const status=await Flow.execute({nodes,task:'Text',results,manual:n=>n.slot==='A',signal:new AbortController().signal,
    call:async(n,m)=>{order.push(n.slot);if(n.slot==='C')assert.equal(JSON.parse(m.at(-1).content).upstream.length,2);return {text:n.name};}});
  assert.equal(status,'done');assert.deepEqual(order,['B','A','C']);
});

test('Codex checks only the account type and recognized plan, never relaying the email',()=>{
  const me={account:{email:'private',type:'chatgpt',planType:'plus',workspaceName:'private workspace'}};
  assert.deepEqual(accountInfo(me),{billing:'subscription',plan:'Plus'});
  assert.equal(accountInfo({account:{type:'chatgpt',planType:'free'}}).billing,'free');
  assert.equal(accountInfo({account:{type:'chatgpt',planType:'not-a-known-plan'}}).billing,'account');
  assert.throws(()=>accountInfo({account:{type:'apiKey'}}),is('app_billing'));
  assert.throws(()=>accountInfo({}),is('app_login'));
  assert.deepEqual(quota({primary:{usedPercent:6,windowDurationMins:300,resetsAt:500,account:'private'},secondary:{usedPercent:-1}}),
    [{used:6,minutes:300,reset:500000}]);
});
test('nonstandard login addresses and credentials in links are refused before launch',()=>{
  for(const url of ['file:///unknown','http://auth.openai.com/oauth/login','https://wrong.invalid/oauth/login',
    'https://x@auth.openai.com/oauth/login','https://auth.openai.com/other','https://auth.openai.com.invalid/oauth/login']){
    assert.throws(()=>authSite(url),is('app_login'));
  }
});
test('general command, filesystem and permission approvals are never granted by an app release',()=>{
  for(const method of ['item/fileChange/requestApproval','item/commandExecution/requestApproval'])assert.deepEqual(guard(method),{decision:'decline'});
  assert.deepEqual(guard('item/permissions/requestApproval'),{permissions:{},scope:'turn'});
  assert.equal(guard('unknown'),undefined);
  assert.deepEqual(acpReject({options:[{kind:'allow_once',optionId:'yes'},{kind:'reject_once',optionId:'no'}]}),
    {outcome:{outcome:'selected',optionId:'no'}});
  assert.deepEqual(acpReject({options:[{kind:'allow_always',optionId:'forever'}]}),{outcome:{outcome:'cancelled'}});
});
const jobFor=(model='text-v1')=>({...request,model,match:info=>assert.ok(info.models.includes(model)),
  review:async(s,tag)=>{assert.equal(s,'Exact release');assert.ok(['handoff','codex-tool'].includes(tag));}});
function codexFixture(tuning={}){
  const methods=[],flags=[],events=[];
  let signedIn=!tuning.login;
  const driver={
    invoke:async()=>({ok:signedIn,stderr:tuning.key?'Logged in using an API key':'Logged in using ChatGPT'}),
    authSite:async()=>{signedIn=true;events[0]('account/login/completed',{loginId:'pending',success:true});},
    wire(file,args,root,signal,handlers){
      flags.push(...args);events.push(handlers.notice);
      const rpc=async(method,p)=>{
        methods.push(method);
        if(method==='initialize')return {};
        if(method==='account/read')return {account:signedIn?{type:'chatgpt',planType:'plus',email:'private'}:null};
        if(method==='account/login/start')return {type:'chatgpt',authUrl:'not-exposed',loginId:'pending'};
        if(method==='model/list')return {data:[{isDefault:true,model:'text-v1'},{hidden:true,model:'secret-model'}]};
        if(method==='account/rateLimits/read')return {rateLimits:{primary:{usedPercent:tuning.spent?100:12}}};
        if(method==='thread/start'){
          assert.equal(p.isolatedDynamicTools,true);assert.deepEqual(p.environments,[]);assert.deepEqual(p.selectedCapabilityRoots,[]);
          assert.deepEqual(p.dynamicTools.map(q=>q.name),['submit_deliverable']);assert.equal(p.allowProviderModelFallback,false);
          return {...p,thread:{id:'thread',ephemeral:true},sandbox:{type:'readOnly',networkAccess:false},
            isolatedDynamicTools:!tuning.unsafe,model:tuning.wrong?'another-model':p.model};
        }
        if(method==='turn/start'){
          const core={threadId:'thread',turnId:'turn'};
          handlers.notice('turn/started',{...core,turn:{id:'turn'}});
          if(tuning.reroute)handlers.notice('model/rerouted',core);
          if(!tuning.text&&!tuning.reroute){
            const call={...core,tool:'submit_deliverable',arguments:{content:'Exact release'}};
            assert.equal((await handlers.request('item/tool/call',{...call,threadId:'other'})).success,false);
            assert.equal((await handlers.request('item/tool/call',call)).success,true);
            assert.equal((await handlers.request('item/tool/call',call)).success,false);
          }
          handlers.notice('item/completed',{...core,item:{type:'agentMessage',text:tuning.text?'Exact release':'Replacement text'}});
          handlers.notice('thread/tokenUsage/updated',{...core,tokenUsage:{total:{inputTokens:9,outputTokens:4}}});
          handlers.notice('turn/completed',{...core,turn:{id:'turn',status:'completed'}});
          return {turn:{id:'turn'}};
        }
      };
      return {rpc,notify:()=>{},onEnd:()=>{},close:async()=>{methods.push('closed');}};
    }
  };
  return {methods,flags,driver};
}
for(const [name,tuning] of [['single tool release',{}],['text-only review',{text:true}]])test('Codex '+name+' preserves the exact reviewed answer',async()=>{
  const f=codexFixture(tuning);
  const out=await codex({driver:f.driver,root:'isolated',job:jobFor(),mode:'run'});
  assert.equal(out.text,'Exact release');assert.deepEqual(out.usage,{input:9,output:4});
  assert.equal(out.approval,tuning.text?'handoff':'codex-tool');
  assert.ok(f.flags.includes('--forced-login-method')&&f.flags.includes('chatgpt'));
  assert.equal(f.methods.at(-1),'closed');
});
test('official sign-in completes only for the active login and yields no link or account data',async()=>{
  const f=codexFixture({login:true});
  const info=await codex({driver:f.driver,root:'isolated',mode:'login'});
  assert.deepEqual(info.models,['text-v1']);
  assert.ok(!JSON.stringify(info).match(/private|not-exposed|pending|secret-model/));
  assert.ok(!f.methods.includes('turn/start'));
});
for(const [reason,code] of [['unsafe','app_isolation'],['wrong','app_model'],['spent','app_quota'],['key','app_billing'],['reroute','app_model']])
  test('Codex refuses unsafe or inconsistent state · '+reason,async()=>{
    const f=codexFixture({[reason]:true});
    await assert.rejects(codex({driver:f.driver,root:'isolated',mode:'run',job:jobFor()}),is(code));
    if(reason!=='reroute')assert.ok(!f.methods.includes('turn/start'));
  });
test('the public build offers only manual Claude sessions and refuses retired provider IDs',async t=>{
  const {json}=await launch(t);
  const catalogue=await json('catalog',{});
  assert.deepEqual(Object.keys(catalogue.applications).sort(),['antigravity','claudeDesktop','codex','copilot']);
  assert.equal(catalogue.applications.claudeDesktop.manual,true);
  assert.equal(catalogue.providers.anthropic.protocol,'claude');
  for(const provider of ['claudeCode','claudeDesktop','deepseek']){
    assert.throws(()=>configure({provider,model:'example'},{exporting:true}),is('provider'));
    for(const action of ['connect','login']) {
      const result=await json('applications',{action,provider,consent:provider});
      assert.equal(result.error.code,'provider');
    }
  }
});
test('ACP tier and quota reporting excludes private fields and unknown model groups',()=>{
  const base={models:{availableModels:[{modelId:'gemini-a'},{modelId:'../private'}]}};
  const agy={...base,_meta:{antigravity:{tier:{id:'g1-pro-tier',name:'private',upgradeUri:'private'}}}};
  const info=acpAccount('antigravity',agy,{});
  assert.equal(info.plan,'Google AI Pro');assert.deepEqual(info.models,['gemini-a']);assert.equal(info.billing,'subscription');
  assert.equal(acpAccount('copilot',agy,{}).billing,'unconfirmed');
  assert.throws(()=>acpAccount('antigravity',{...base,_meta:{antigravity:{tier:{id:'api-key'}}}},{}),is('app_billing'));
  const buckets=[{window:'weekly',remaining_fraction:.74},{window:'5h',remaining_fraction:0}];
  const q=googleQuota({command:{data:{groups:[{name:'Gemini',buckets},{name:'Claude and GPT',buckets},{name:'Private',buckets}]}}});
  assert.deepEqual(q.map(x=>[x.pool,x.used,x.exhausted]),[['Gemini',26,false],['Gemini',100,true],['Claude / GPT',26,false],['Claude / GPT',100,true]]);
});
test('ACP plan mode, selected model, own session and output are checked',async()=>{
  const calls=[];
  const driver={invoke:async()=>({ok:false}),wire:(file,args,root,signal,h)=>{
    assert.ok(args.includes('--sandbox'));assert.ok(!args.some(s=>s.includes('skip-permissions')));
    return {close:async()=>{},notify:()=>{},rpc:async(method,p)=>{
      calls.push(method);
      if(method==='initialize')return {protocolVersion:1};
      if(method==='session/new')return {sessionId:'s',models:{currentModelId:'a',availableModels:[{modelId:'a'},{modelId:'b'}]}};
      if(method==='session/set_model'){assert.equal(p.modelId,'b');return {};}
      if(method==='session/set_config_option')return {configOptions:[{id:p.configId,currentValue:p.value}]};
      if(method==='session/prompt'){
        const update=(sessionId,text)=>h.notice('session/update',{sessionId,update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text}}});
        update('unrelated','wrong text');update('s','Exact ');update('s','release');return {stopReason:'end_turn'};
      }
    }};
  }};
  const result=await acpAgent({id:'antigravity',root:'isolated',driver,job:jobFor('b')});
  assert.equal(result.text,'Exact release');assert.equal(result.reportedModel,'b');
  assert.deepEqual(calls,['initialize','session/new','session/set_model','session/set_config_option','session/prompt','session/close']);
});
