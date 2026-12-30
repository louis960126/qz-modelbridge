'use strict';

// Public metadata only. The host list is not derived from user data or from a
// downloaded response. Nothing retrieved here is imported or evaluated.
const sources = Object.freeze({
  openai:'https://raw.githubusercontent.com/openai/openai-openapi/main/openapi.json',
  sdk:'https://raw.githubusercontent.com/anthropics/anthropic-sdk-typescript/main/src/client.ts',
  v1beta:'https://generativelanguage.googleapis.com/$discovery/rest?version=v1beta',
  v1:'https://generativelanguage.googleapis.com/$discovery/rest?version=v1',
  openrouter:'https://openrouter.ai/openapi.json'
});
const seeded=Object.freeze({
  openai:{revision:'2.3.0',active:'responses',available:['responses','chat']},
  anthropic:{revision:'2026-10-21',active:'2026-10-21',available:['2026-10-21','2023-06-01']},
  gemini:{revision:'v1beta 20261223 · v1 20261223',active:'v1beta',available:['v1beta','v1']},
  openrouter:{revision:'1.0.0',active:'chat',available:['chat','responses']}
});
async function readPublic(url,fetcher,accept) {
  const r=await fetcher(url,{method:'GET',signal:AbortSignal.timeout(24000),
    ...(accept?{headers:{accept}}:{}),
    redirect:'manual',credentials:'omit',cache:'no-store'});
  if (!r.ok || !r.body) {
    await r.body?.cancel().catch(()=>{});
    throw new Error('http');
  }
  const chunks=[];
  let n=0;
  for await (const chunk of r.body) {
    if ((n+=chunk.length)>16*1024*1024) throw new Error('size');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}
function ensure(ok) { if (!ok) throw new Error('changed'); }
function inspectOpenAPI(text,provider) {
  const doc=JSON.parse(text);
  ensure(['openai','openrouter'].includes(provider));
  const root = provider==='openai'?'https://api.openai.com/v1':'https://openrouter.ai/api/v1';
  const revision=doc.info?.version;
  ensure(typeof revision==='string' && /^[\w.+-]{1,44}$/.test(revision) &&
    doc.servers?.some(s=>s.url===root) && doc.paths?.['/models']?.get && doc.paths?.['/chat/completions']?.post);
  // Resolve in-document component references only. Never fetch remote refs.
  function deref(node){
    if(node?.$ref===undefined)return node;
    ensure(typeof node.$ref==='string'&&/^#\/components\/(?:schemas|responses|requestBodies)\/[-.\w]+$/.test(node.$ref));
    return node.$ref.slice(2).split('/').reduce((value,name)=>value&&Object.hasOwn(value,name)?value[name]:undefined,doc);
  }
  function fields(schema,required){
    const keys=new Set(),visited=new Set();
    function visit(s,depth){
      const node=deref(s);if(!node||visited.has(node))return;
      ensure(depth<9&&visited.size<250);visited.add(node);
      for(const key of Object.keys(node.properties||{}))keys.add(key);
      for(const type of ['anyOf','oneOf','allOf']){
        if(Array.isArray(node[type]))for(const branch of node[type])visit(branch,depth+1);
      }
    }
    visit(schema,0);
    ensure(required.every(name=>keys.has(name)));
  }
  const jsonSchema=node=>deref(node)?.content?.['application/json']?.schema;
  for(const [path,needs,returns] of [
    ['/models',[],['data']],
    ['/chat/completions',['model','messages','stream',provider==='openai'?'max_completion_tokens':'max_tokens'],['choices']],
    ['/responses',['model','input','instructions','store','stream','max_output_tokens'],['output']]
  ]){
    const method=doc.paths[path]?.[needs.length?'post':'get'];
    ensure(method);
    if(needs.length)fields(jsonSchema(method.requestBody),needs);
    fields(jsonSchema(method.responses?.['200']),returns);
  }
  return {...seeded[provider],revision};
}
function inspectClaude(sdk) {
  const dates=[...sdk.matchAll(/['"]anthropic-version['"]\s*:\s*['"](\d{4}-\d\d-\d\d)['"]/g)].map(m=>m[1]);
  ensure(dates.length===1);
  if (dates[0]!==seeded.anthropic.active)return {pending:true,revision:dates[0]};
  return {...seeded.anthropic};
}
function inspectGemini(text,version) {
  const doc=JSON.parse(text);
  const m=doc.resources?.models?.methods;
  ensure(doc.version===version && /^\d{8}$/.test(doc.revision) &&
    m?.list?.httpMethod==='GET' && m.list.path===version+'/models' &&
    m.generateContent?.httpMethod==='POST' && m.generateContent.path===version+'/{+model}:generateContent' &&
    m.streamGenerateContent?.httpMethod==='POST' && m.streamGenerateContent.path===version+'/{+model}:streamGenerateContent' &&
    ['contents','systemInstruction','generationConfig'].every(k=>doc.schemas?.GenerateContentRequest?.properties?.[k]) &&
    doc.schemas?.GenerationConfig?.properties?.maxOutputTokens && doc.schemas?.GenerateContentResponse?.properties?.candidates &&
    doc.schemas?.ListModelsResponse?.properties?.models);
  return version+' '+doc.revision;
}
function publicReader(fetcher) {
  // Share a single OpenAPI response for schema and model checks in this run.
  const cache=new Map();
  return (url,accept)=>{
    if(!cache.has(url))cache.set(url,readPublic(url,fetcher,accept));
    return cache.get(url);
  };
}
async function refresh(fetcher=fetch,read=publicReader(fetcher)) {
  const get=key=>read(sources[key]);
  const jobs={
    openai:async()=>inspectOpenAPI(await get('openai'),'openai'),
    anthropic:async()=>inspectClaude(await get('sdk')),
    gemini:async()=>{
      const values=await Promise.all(['v1beta','v1'].map(async version=>inspectGemini(await get(version),version)));
      return {...seeded.gemini,revision:values.join(' · ')};
    },
    openrouter:async()=>inspectOpenAPI(await get('openrouter'),'openrouter')
  };
  const result={};
  await Promise.all(Object.keys(jobs).map(async id=>{
    try { result[id]=await jobs[id](); }
    catch(e) { result[id]={error:e.message==='changed'?'changed':'unavailable'}; }
  }));
  return result;
}
module.exports={seeded,publicReader,refresh,inspectClaude,inspectGemini,inspectOpenAPI,readPublic};
