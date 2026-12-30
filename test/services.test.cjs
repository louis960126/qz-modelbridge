'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {CATALOG,configure,headers,plan,input}=require('../lib/catalog.cjs');
const {generate,listModels}=require('../lib/transport.cjs');
const {kit}=require('../lib/kit.cjs');
const {archive}=require('../lib/archive.cjs');
const key='fixture-only-never-a-live-key';
const make=(provider,version)=>configure({provider,version,model:'unit-model',key,consent:provider});
for(const [id,meta] of Object.entries(CATALOG))if(meta.scope==='cloud'){
  test(id+' includes eligibility and service terms in the local client guide',()=>{
    const cfg=make(id);
    assert.equal(new URL(meta.terms).protocol,'https:');
    assert.equal(new URL(meta.terms).search,'');
    const exported=kit(cfg),manual=exported.files['README.md'];
    for(const label of ['zh','en']){
      const info=meta.eligibility[label];
      assert.ok(info.length>12&&manual.includes(info));
    }
    assert.ok(manual.includes(meta.terms));
    assert.ok(!JSON.stringify(exported).includes(key));
    assert.deepEqual(Object.keys(headers(cfg)).filter(k=>/term|eligib/i.test(k)),[]);
    assert.ok(!JSON.stringify(plan(cfg,qt(false))).includes(meta.terms));
  });
}
const qt=stream=>input({messages:[{role:'system',content:'Be concise'},{role:'user',content:'Hi'}],max_tokens:64,stream});
function response(value,status=200) {return new Response(JSON.stringify(value),{status});}
const jsonBodies={
  ollama:{done:true,message:{content:'Yes'},prompt_eval_count:3,eval_count:2},
  chat:{choices:[{message:{content:'Yes'},finish_reason:'stop'}],usage:{prompt_tokens:3,completion_tokens:2}},
  responses:{status:'completed',output:[{type:'reasoning',summary:[]},{type:'message',content:[{type:'output_text',text:'Yes'}]}],usage:{input_tokens:3,output_tokens:2}},
  claude:{content:[{type:'thinking',thinking:'NO'},{type:'text',text:'Yes'}],usage:{input_tokens:3,output_tokens:2}},
  gemini:{candidates:[{content:{parts:[{thought:true,text:'NO'},{text:'Yes'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:3,candidatesTokenCount:2}}
};
const events={
  ollama:[{message:{content:'你'},done:false},{message:{content:'好'},done:true,prompt_eval_count:4,eval_count:2}],
  chat:[{choices:[{delta:{content:'你'}}]},{choices:[{delta:{content:'好'},finish_reason:'stop'}],usage:{prompt_tokens:4,completion_tokens:2}},'[DONE]'],
  responses:[{type:'response.output_text.delta',delta:'你'},{type:'response.output_text.delta',delta:'好'},
    {type:'response.completed',response:{status:'completed',usage:{input_tokens:4,output_tokens:2}}}],
  claude:[{type:'message_start',message:{usage:{input_tokens:4,output_tokens:0}}},{type:'content_block_delta',delta:{type:'thinking_delta',thinking:'NO'}},
    {type:'content_block_delta',delta:{type:'text_delta',text:'你'}},{type:'content_block_delta',delta:{type:'text_delta',text:'好'}},
    {type:'message_delta',delta:{stop_reason:'end_turn'},usage:{output_tokens:2}},{type:'message_stop'}],
  gemini:[{candidates:[{content:{parts:[{text:'你'}]}}]},{candidates:[{content:{parts:[{text:'好'}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:4,candidatesTokenCount:2}}]
};
function stream(protocol,list=events[protocol]){
  const prefix=protocol==='ollama'?'':'data: ';
  const line=prefix?'\r\n\r\n':'\n';
  const raw=list.map(v=>prefix+(typeof v==='string'?v:JSON.stringify(v))+line).join('');
  const bytes=new TextEncoder().encode(raw);
  return new Response(new ReadableStream({
    start(c){for(let i=0;i<bytes.length;i+=3)c.enqueue(bytes.slice(i,i+3));c.close();}
  }));
}
const endpoints={
  ollama:'http://127.0.0.1:11434/api/chat',lmstudio:'http://127.0.0.1:1234/v1/chat/completions',
  compatible:'http://127.0.0.1:8080/v1/chat/completions',openai:'https://api.openai.com/v1/responses',
  anthropic:'https://api.anthropic.com/v1/messages',gemini:'https://generativelanguage.googleapis.com/v1beta/models/unit-model:generateContent',
  openrouter:'https://openrouter.ai/api/v1/chat/completions',
  mistral:'https://api.mistral.ai/v1/chat/completions',groq:'https://api.groq.com/openai/v1/chat/completions'
};
for (const id of Object.keys(CATALOG)) {
  const cfg=make(id);
  const p=cfg.meta.protocol;
  test(id+' · sends a bounded, non-redirecting text request',async()=>{
    let n=0;
    const result=await generate(cfg,qt(false),{fetcher:async(url,opt)=>{
      n++;
      assert.equal(url,endpoints[id]);assert.equal(opt.redirect,'manual');assert.equal(opt.method,'POST');
      assert.ok(!url.includes(key)&&!opt.body.includes(key));
      assert.equal(Object.values(opt.headers).join().includes(key),id!=='ollama');
      const body=JSON.parse(opt.body);
      assert.equal(body.options?.num_predict??body.max_tokens??body.max_output_tokens??body.max_completion_tokens??body.generationConfig?.maxOutputTokens,64);
      assert.match(opt.body,/Be concise/);assert.match(opt.body,/Hi/);
      if(id==='openai')assert.equal(body.store,false);
      return response(jsonBodies[p]);
    }});
    assert.equal(n,1);assert.equal(result.text,'Yes');assert.equal(result.firstMs,null);
    assert.deepEqual(result.usage,{input:3,output:2});
  });
  test(id+' · handles split UTF-8 streaming text',async()=>{
    const output=[];
    const result=await generate(cfg,qt(true),{fetcher:async()=>stream(p),onDelta:t=>output.push(t)});
    assert.deepEqual(output,['你','好']);assert.equal(result.text,'你好');
    assert.deepEqual(result.usage,{input:4,output:2});assert.ok(result.firstMs>=0);
  });
  test(id+' · extracts exact model IDs and filters malformed rows',async()=>{
    const arr=[{id:'unit-model',name:'unit-model'},{name:'unit-model',id:'unit-model'},{id:'../escape'},null,{id:'old',archived:true}];
    const result=await listModels(cfg,{fetcher:async(url,opt)=>{
      assert.equal(opt.method,'GET');assert.ok(!url.includes(key));
      return response(p==='ollama'||p==='gemini'?{models:arr}:id==='mistral'?arr:{data:arr});
    }});
    assert.deepEqual(result.models,['unit-model']);
  });
  test(id+' · generated clients contain no entered keys and use the selected URL',()=>{
    const k=kit(cfg,null,256);
    for(const name of ['ask.py','ask.mjs']){
      assert.ok(k.files[name].includes(endpoints[id]));
      assert.ok(!k.files[name].includes(key));
      if(cfg.meta.env)assert.ok(k.files[name].includes(cfg.meta.env));
    }
    assert.ok(!archive(k.files).includes(key));
  });
}
test('different returned model IDs are reported, while absent or unsafe values remain null',async()=>{
  for(const [id,extra,expected] of [
    ['openai',{model:'version-2026-12'},'version-2026-12'],
    ['gemini',{modelVersion:'gemini-test-020'},'gemini-test-020'],
    ['openrouter',{model:'vendor/edition:current'},'vendor/edition:current'],
    ['lmstudio',{model:'../file'},null],
    ['anthropic',{model:key},null],['groq',{},null]
  ]){
    const cfg=make(id),raw={...jsonBodies[cfg.meta.protocol],...extra};
    const out=await generate(cfg,qt(false),{fetcher:async()=>response(raw)});
    assert.equal(out.reportedModel,expected);
  }
  const payload=structuredClone(events.claude);payload[0].message.model='claude-test-revision';
  const out=await generate(make('anthropic'),qt(true),{fetcher:async()=>stream('claude',payload)});
  assert.equal(out.reportedModel,'claude-test-revision');
});
test('local and cloud settings reject malformed or ambiguous values',()=>{
  for(const value of [
    {provider:'__proto__'}, {provider:'constructor'}, {provider:'garbage'},
    {provider:'ollama',model:'a',port:80}, {provider:'lmstudio',model:'a',port:17852},
    {provider:'ollama',model:'sk-'+'x'.repeat(40)}, {provider:'openrouter',model:'qz-'+'a'.repeat(64)},
    {provider:'openai',model:'a',key}, {provider:'openai',model:'a',consent:'openai'},
    {provider:'gemini',key,model:'x/v1',consent:'gemini'}, {provider:'ollama',model:'../test'},
    {provider:'anthropic',key,model:'a',consent:'anthropic',version:'9999-99-99'},
    {provider:'lmstudio',model:'a',key:'bad\nvalue'}])assert.throws(()=>configure(value,{self:17852}));
  const safe=configure({provider:'ollama',model:'ok',base:'https://invalid.example',key});
  assert.equal(safe.key,'');assert.equal(safe.base,'http://127.0.0.1:11434');
  for(const v of [{},{messages:[{role:'user',content:''}]},{messages:[{role:'assistant',content:'a'}]},
    {messages:[{role:'user',content:'大'.repeat(22000)}]},{messages:[{role:'user',content:'a'}],max_tokens:5000}])assert.throws(()=>input(v));
});
test('selected API versions are used by headers, request plans and exports',()=>{
  for(const version of CATALOG.anthropic.versions) {
    const cfg=make('anthropic',version);
    assert.equal(headers(cfg)['anthropic-version'],version);
    assert.ok(JSON.stringify(kit(cfg).files).includes(version));
    assert.equal(headers(cfg).authorization!=null,version==='2026-10-21');
  }
  const chat=make('openai','chat'),p=plan(chat,qt(false));
  assert.equal(p.path,'/chat/completions');assert.equal(p.body.max_completion_tokens,64);
  assert.ok(kit(chat).files['ask.py'].includes('/v1/chat/completions'));
  const gemini=make('gemini','v1');
  assert.match(kit(gemini).files['ask.mjs'],/v1\/models\/unit-model:generateContent/);
  assert.ok(plan(gemini,qt(true)).body.systemInstruction);
});
for(const provider of ['openai','openrouter','groq','lmstudio','compatible']){
  test(provider+' · opt-in Responses requests and streamed responses preserve the pinned route',async()=>{
    const cfg=make(provider,'responses');
    const out=await generate(cfg,qt(true),{fetcher:async(url,opts)=>{
      assert.equal(url,cfg.base+'/responses');
      const body=JSON.parse(opts.body);
      assert.equal(body.instructions,'Be concise');
      assert.equal(body.store,provider==='groq'?undefined:false);
      assert.equal(body.max_output_tokens,64);
      return stream('responses');
    }});
    assert.equal(out.text,'你好');
    assert.ok(kit(cfg).files['ask.mjs'].includes(cfg.base+'/responses'));
  });
}
test('pagination preserves exact provider IDs and next page limits',async()=>{
  for(const provider of ['openai','anthropic','gemini']){
    let n=0;
    const out=await listModels(make(provider),{fetcher:async url=>{
      const google=provider==='gemini';
      n++;
      if(n===1)return response(google?{models:[{name:'models/vision',supportedGenerationMethods:['embedContent']},{name:'models/alpha'}],nextPageToken:'aaa b'}:{data:[{id:'alpha'}],has_more:true,last_id:'alpha'});
      assert.match(url,google?/pageToken=aaa%20b/:provider==='openai'?/after=alpha/:/after_id=alpha/);
      return response(google?{models:[{name:'models/beta'}]}:{data:[{id:'beta'}]});
    }});
    assert.deepEqual(out.models,['alpha','beta']);assert.equal(n,2);
  }
});
test('never count a truncated stream or an error inside HTTP 200 as success',async()=>{
  for(const [cfg,resp,code] of [
    ['openrouter',response({error:{code:429}}),'rate'],
    ['openrouter',response({choices:[{error:{code:403}}]}),'permission'],
    ['openai',response({status:'incomplete',incomplete_details:{reason:'max_output_tokens'}}),'no_budget'],
    ['gemini',response({promptFeedback:{blockReason:'SAFETY'}}),'blocked'],
    ['lmstudio',response({choices:[{message:{content:''}}]}),'empty'],
    ['anthropic',new Response('<html>'),'bad_json'],
    ['openai',response({},302),'redirect'], ['groq',response({},401),'unauthorized']
  ])await assert.rejects(generate(make(cfg),qt(false),{fetcher:async()=>resp}),{code});
  await assert.rejects(generate(make('groq'),qt(true),{fetcher:async()=>stream('chat',events.chat.slice(0,1))}),{code:'incomplete'});
});
test('a cancelled call and a timeout are distinct failures',async()=>{
  const fetcher=async(_u,{signal})=>new Promise((_,reject)=>{
    const id=setTimeout(()=>reject(Error('dead')),1000);
    const cancel=()=>{clearTimeout(id);reject(signal.reason);};
    if(signal.aborted)cancel();else signal.addEventListener('abort',cancel,{once:true});
  });
  await assert.rejects(generate(make('ollama'),qt(false),{fetcher,timeout:10}),{code:'timeout'});
  await assert.rejects(generate(make('ollama'),qt(false),{fetcher,signal:AbortSignal.abort()}),{code:'cancelled'});
});
