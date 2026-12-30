'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runHost}=require('../lib/server.cjs');
const {once}=require('node:events');
const http=require('node:http');
const cfg={provider:'compatible',port:17001,model:'local-test',key:'local-fixture-credential'};
const request={model:'qz-bridge',messages:[{role:'user',content:'What is two plus two?'}]};
async function fixture(t,options={}) {
  const sent=[];
  const fetcher=async(url,opt)=>{
    sent.push({url,opt});
    const body=opt.body&&JSON.parse(opt.body);
    if(!body)return Response.json({data:[{id:'local-test'}]});
    if(body.stream)return new Response('data: {"choices":[{"delta":{"content":"4"}}]}\n\ndata: [DONE]\n\n');
    return Response.json({choices:[{message:{role:'assistant',content:'4'},finish_reason:'stop'}],usage:{prompt_tokens:9,completion_tokens:1}});
  };
  const app=runHost({readAsset:()=>'<meta content="__TAB_ID__">',fetcher,...options});
  const origin=await app.listen();
  t.after(()=>app.close());
  const fresh=async()=> (await (await fetch(origin)).text()).split('"')[1];
  const id=await fresh();
  const call=(path,data,headers={},method='POST')=>fetch(origin+path,{method,headers:{'content-type':'application/json',...headers},
    ...(method==='POST'?{body:JSON.stringify(data)}:{})});
  const ui=async(path,data={},tab=id)=>call('/ui/'+path,data,{origin,'x-qz-tab':tab});
  const start=async(conf=cfg)=> (await ui('enable',{config:conf,confirm:true,max_tokens:100})).json();
  const bridge=(s,data=request)=>call('/v1/chat/completions',data,{authorization:'Bearer '+s});
  return {ui,start,bridge,sent,fresh,call,origin,id};
}
const team={
  pause:false,
  nodes:[
    {id:'n1',slot:'A',name:'Role One',duty:'Check risks',parents:[]},
    {id:'n2',slot:'B',name:'Role Two',duty:'Propose a plan',parents:[]},
    {id:'n3',slot:'A',name:'Role Three',duty:'Reconcile both views',parents:['n1','n2']}
  ],
  slots:{A:cfg,B:{...cfg,model:'second-model'}}
};
const teamReq={...request,model:'qz-team'};
const enableTeam=(ui,flow=team)=>ui('enable',{team:flow,confirm:true,max_tokens:80});
test('team API preflights topology, pauses, all credentials and local-only mode',async t=>{
  const {ui,sent}=await fixture(t,{offline:true});
  const remote={provider:'openai',model:'cloud-test',key:'test-only',consent:'openai'};
  for(const patch of [{pause:true},{nodes:team.nodes.slice(0,2)},{nodes:[]},{slots:{A:cfg}},
      {slots:{A:cfg,B:remote}},{slots:{A:cfg,B:{...remote,key:''}}}]){
    const r=await enableTeam(ui,{...team,...patch});
    assert.ok(r.status>=400);
  }
  assert.equal(sent.length,0);
  assert.equal((await enableTeam(ui)).status,200);
});
test('team API counts whole rounds and rejects multi-turn input before forwarding',async t=>{
  const {ui,sent,bridge,call}=await fixture(t);
  const session=await (await enableTeam(ui)).json();
  assert.equal(session.alias,'qz-team');assert.equal(session.remaining,6);assert.equal(session.calls,3);
  const models=await call('/v1/models',{}, {authorization:'Bearer '+session.secret},'GET');
  assert.equal((await models.json()).data[0].id,'qz-team');
  for(const data of [request,{...teamReq,messages:[{role:'system',content:'extra'},...request.messages]},
      {...teamReq,max_tokens:81}])assert.ok((await bridge(session.secret,data)).status>=400);
  assert.equal(sent.length,0);
  const exported=await(await ui('kit',{bridge:true})).json();
  assert.ok(exported.files['ask.py'].includes('"qz-team"'));
  for(const privateValue of [cfg.key,team.nodes[0].duty,session.secret,team.slots.B.model])
    assert.ok(!Buffer.from(exported.archive,'base64').includes(privateValue));
  for(let i=0;i<6;i++){
    const response=await(await bridge(session.secret,teamReq)).json();
    assert.equal(response.model,'qz-team');assert.equal(response.choices[0].message.content,'4');
    assert.equal(response.usage,undefined);
  }
  assert.equal(sent.length,18);assert.equal((await bridge(session.secret,teamReq)).status,429);
  const final=JSON.parse(sent.at(-1).opt.body);
  assert.equal(final.max_tokens,80);
  assert.equal(JSON.parse(final.messages[1].content).upstream.length,2);
});
test('streaming a team reveals only final role text',async t=>{
  const requests=[];
  const {ui,bridge}=await fixture(t,{fetcher:async(_url,opt)=>{
    const data=JSON.parse(opt.body);
    requests.push(data);
    if(data.stream)return new Response('data: {"choices":[{"delta":{"content":"public result"}}]}\n\ndata: [DONE]\n\n');
    return Response.json({choices:[{message:{content:'intermediate only'},finish_reason:'stop'}]});
  }});
  const {secret}=await(await enableTeam(ui)).json();
  const out=await(await bridge(secret,{...teamReq,stream:true})).text();
  assert.deepEqual(requests.map(r=>r.stream),[false,false,true]);
  assert.ok(out.includes('public result'));assert.ok(!out.includes('intermediate only'));
  assert.ok(out.includes('[DONE]'));
});
test('a failed parent blocks the join and consumes one reserved round',async t=>{
  let sent=0;
  const {ui,bridge}=await fixture(t,{fetcher:async()=>{sent++;return new Response('private message',{status:429});}});
  const {secret}=await(await enableTeam(ui)).json();
  const r=await bridge(secret,teamReq);
  assert.equal(r.status,502);assert.equal((await r.json()).error.code,'rate');assert.equal(sent,2);
  assert.equal((await(await ui('status')).json()).remaining,5);
});
test('team sessions serialize rounds and stop in-flight branches on revocation',async t=>{
  let entered,callCount=0;
  const started=new Promise(resolve=>entered=resolve);
  const {ui,bridge}=await fixture(t,{fetcher:async(url,{signal})=>new Promise((resolve,reject)=>{
    callCount++;if(callCount===2)entered();
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  })});
  const {secret}=await(await enableTeam(ui)).json();
  const running=bridge(secret,teamReq);await started;
  assert.equal((await bridge(secret,teamReq)).status,429);
  await ui('disable');
  assert.equal((await running).status,499);assert.equal(callCount,2);
  assert.equal((await bridge(secret,teamReq)).status,401);
});
test('browser controls require both the same origin and tab; no cross-origin reads',async t=>{
  const {call,origin,id}=await fixture(t);
  assert.equal((await call('/ui/catalog',{}, {'x-qz-tab':id})).status,403);
  assert.equal((await call('/ui/catalog',{}, {origin})).status,403);
  assert.equal((await call('/ui/catalog',{}, {origin:'https://invalid.example','x-qz-tab':id})).status,403);
  const page=await fetch(origin);
  assert.equal(page.headers.get('cache-control'),'no-store');
  assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.equal(page.headers.get('access-control-allow-origin'),null);
  assert.equal((await fetch(origin+'/not-a-page')).status,404);
});
test('offline startup blocks public lookups and all cloud traffic, still allowing local use and code export',async t=>{
  const {ui,sent}=await fixture(t,{offline:true});
  const cloud={provider:'openai',model:'unit-id',key:'test-value',consent:'openai'};
  for(const route of ['enable','run','models','specs']){
    const r=await ui(route,{config:cloud,confirm:true,...request,publicOnly:true});
    assert.equal(r.status,403);assert.equal((await r.json()).error.code,'offline');
  }
  assert.equal((await ui('kit',{config:cloud})).status,200);
  assert.equal(sent.length,0);
  assert.equal((await ui('models',{config:cfg})).status,200);
  assert.equal(sent.length,1);assert.match(sent[0].url,/^http:\/\/127\.0\.0\.1:/);
});
test('bridge starts disabled; activation requires explicit confirmation',async t=>{
  const {ui,bridge}=await fixture(t);
  assert.equal((await bridge('missing')).status,401);
  assert.equal((await ui('enable',{config:cfg})).status,400);
  assert.equal((await (await ui('status')).json()).enabled,false);
});
test('owning tab only; rotate the bearer, then revoke it',async t=>{
  const {ui,start,bridge,sent,fresh,call}=await fixture(t);
  const first=await start();
  const other=await fresh();
  assert.equal((await ui('enable',{config:cfg,confirm:true},other)).status,409);
  const view=await (await ui('status',{},other)).json();
  assert.deepEqual(view,{enabled:false,busy:true});
  await ui('disable',{},other);
  assert.equal((await bridge('bad')).status,401);
  const models=await call('/v1/models',{}, {authorization:'Bearer '+first.secret},'GET');
  assert.equal((await models.json()).data[0].id,'qz-bridge');
  const result=await(await bridge(first.secret)).json();
  assert.equal(result.choices[0].message.content,'4');
  assert.equal(result.usage.total_tokens,10);
  assert.equal(sent.length,1);
  assert.equal(sent[0].opt.headers.authorization,'Bearer '+cfg.key);
  assert.equal(JSON.parse(sent[0].opt.body).model,'local-test');
  assert.equal(JSON.parse(sent[0].opt.body).max_tokens,100);
  const second=await start();
  assert.notEqual(first.secret,second.secret);assert.equal((await bridge(first.secret)).status,401);
  assert.equal((await bridge(second.secret)).status,200);
  await ui('disable');
  assert.equal((await bridge(second.secret)).status,401);
});
test('quota stops the 21st generation, expiration revokes access',async t=>{
  let now=Date.now();
  const {start,bridge,sent}=await fixture(t,{now:()=>now});
  const first=await start();
  for(let i=0;i<20;i++)assert.equal((await bridge(first.secret)).status,200);
  assert.equal((await bridge(first.secret)).status,429);assert.equal(sent.length,20);
  const second=await start();now+=30*60*1000;
  assert.equal((await bridge(second.secret)).status,401);assert.equal(sent.length,20);
});
test('reject unsupported options before forwarding',async t=>{
  const {start,bridge,sent}=await fixture(t);
  const state=await start();
  for(const patch of [{temperature:1},{model:'other'},{tools:[]},{max_tokens:101},{max_tokens:1,max_completion_tokens:2},
      {messages:[{role:'user',content:[{type:'image_url'}]}]},{messages:[{role:'user',content:'x',name:'other'}]}]){
    assert.ok((await bridge(state.secret,{...request,...patch})).status>=400);
  }
  assert.equal(sent.length,0);
});
test('text streaming uses SSE for external clients and NDJSON in the UI',async t=>{
  const {start,bridge,ui}=await fixture(t);
  const state=await start();
  const r=await bridge(state.secret,{...request,stream:true});
  assert.match(r.headers.get('content-type'),/text\/event-stream/);
  const text=await r.text();
  assert.match(text,/"delta":\{"content":"4"\}/);
  assert.match(text,/data: \[DONE\]\n\n$/);
  const uiStream=await ui('run',{config:cfg,messages:request.messages,stream:true});
  const lines=(await uiStream.text()).trim().split('\n').map(JSON.parse);
  assert.equal(lines[0].delta,'4');assert.equal(lines[1].done.text,'4');
});
test('the exported archive and status never include keys or question text',async t=>{
  const {ui,start}=await fixture(t);
  const state=await start();
  const catalog=await (await ui('kit',{bridge:true})).json();
  const exported=Buffer.from(catalog.archive,'base64');
  const status=await (await ui('status')).text();
  for(const item of [state.secret,cfg.key,request.messages[0].content]){
    assert.ok(!exported.includes(item));assert.ok(!status.includes(item));
  }
  assert.ok(exported.includes('QZ_BRIDGE_KEY'));
  assert.ok(exported.includes('ask.py'));assert.ok(exported.includes('ask.mjs'));
  assert.ok(catalog.url.endsWith('/v1/chat/completions'));
});
test('non-200 provider bodies never leak back through error text',async t=>{
  const {ui}=await fixture(t,{fetcher:async()=>new Response('never expose '+cfg.key,{status:401})});
  const r=await ui('run',{config:cfg,messages:request.messages});
  const txt=await r.text();
  assert.equal(r.status,502);assert.ok(!txt.includes(cfg.key));assert.match(txt,/unauthorized/);
});
test('loopback integration calls a real HTTP listener with the exact chosen model',async t=>{
  let count=0,model;
  const upstream=http.createServer(async(req,res)=>{
    if(req.url==='/v1/models')return res.end(JSON.stringify({data:[{id:cfg.model}]}));
    let text='';for await(const c of req)text+=c;
    model=JSON.parse(text).model;count++;
    res.end(JSON.stringify({choices:[{message:{content:'accepted'}}]}));
  });
  upstream.listen(0,'127.0.0.1');await once(upstream,'listening');t.after(()=>upstream.close());
  const {start,bridge,ui}=await fixture(t,{fetcher:fetch});
  const local={...cfg,port:upstream.address().port};
  assert.deepEqual((await (await ui('models',{config:local})).json()).models,[cfg.model]);
  const state=await start(local);
  const r=await bridge(state.secret);
  assert.equal((await r.json()).choices[0].message.content,'accepted');
  assert.equal(count,1);assert.equal(model,cfg.model);
});

const protectedCloud={provider:'openai',model:'cloud-example',version:'chat',key:'fixture-only',consent:'openai'};
const guard=(ui,blocked=true,tab)=>ui('guard',{blocked,confirm:true},tab);
test('the spending guard blocks cloud discovery, attempts and bridges before a network request',async t=>{
  const {ui,sent}=await fixture(t);
  for(const data of [{blocked:true},{confirm:true},{blocked:0,confirm:true},{blocked:'false',confirm:true}])
    assert.equal((await ui('guard',data)).status,403);
  assert.deepEqual(await(await guard(ui)).json(),{blocked:true,stopped:false});
  for(const path of ['models','run','enable']){
    const res=await ui(path,{config:protectedCloud,confirm:true,messages:request.messages,max_tokens:128,stream:false});
    assert.equal(res.status,403);assert.equal((await res.json()).error.code,'cloud_blocked');
  }
  const r=await enableTeam(ui,{...team,slots:{A:cfg,B:protectedCloud}});
  assert.equal(r.status,403);assert.equal((await r.json()).error.code,'cloud_blocked');
  assert.equal((await ui('metrics').then(r=>r.json())).totals.started,0);
  assert.equal((await ui('kit',{config:{...protectedCloud,key:undefined}})).status,200);
  assert.equal(sent.length,0);
  assert.equal((await ui('run',{config:cfg,messages:request.messages,max_tokens:80,stream:false})).status,200);
  assert.equal(sent.length,1);assert.ok(String(sent[0].url).startsWith('http://127.0.0.1:'));
});
test('a guard revokes only its own cloud bridge, handles mixed teams and never restores old keys',async t=>{
  const {ui,start,bridge,fresh,sent}=await fixture(t),other=await fresh();
  const billed=await start(protectedCloud);
  assert.ok(billed.secret&&billed.cloud);
  assert.deepEqual(await(await guard(ui,true,other)).json(),{blocked:true,stopped:false});
  assert.equal((await(await ui('status')).json()).enabled,true);
  assert.deepEqual(await(await guard(ui)).json(),{blocked:true,stopped:true});
  assert.equal((await bridge(billed.secret)).status,401);
  const local=(await start()).secret;
  assert.equal((await(await guard(ui)).json()).stopped,false);
  assert.equal((await bridge(local)).status,200);
  await guard(ui,false);assert.equal((await bridge(billed.secret)).status,401);
  const mixed=await(await enableTeam(ui,{...team,slots:{A:cfg,B:protectedCloud}})).json();
  assert.equal(mixed.cloud,true);assert.equal((await(await guard(ui)).json()).stopped,true);
  assert.equal((await bridge(mixed.secret,teamReq)).status,401);
  assert.equal(sent.length,1);
});
test('unlocking one page cannot relax another page or --offline',async t=>{
  const {ui,sent,fresh}=await fixture(t);
  const other=await fresh();
  await guard(ui);await guard(ui,false,other);
  assert.equal((await ui('models',{config:protectedCloud})).status,403);
  assert.equal((await ui('models',{config:protectedCloud},other)).status,200);
  assert.equal(sent.length,1);
  const local=await fixture(t,{offline:true});
  await guard(local.ui,true);await guard(local.ui,false);
  assert.equal((await local.ui('models',{config:protectedCloud})).status,403);
  assert.equal(local.sent.length,0);
});
