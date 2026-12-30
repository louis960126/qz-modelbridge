'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {inspect,sources,refreshDirectory,checkPublic}=require('../lib/directory.cjs');
const {configure}=require('../lib/catalog.cjs');
const {seeded}=require('../lib/specs.cjs');
const real=require('../lib/models.json');
const {create,week}=require('../web/updates.js');

const sourcesText={
  openai:JSON.stringify({servers:[{url:'https://api.openai.com/v1'}],components:{schemas:{ModelIdsShared:{anyOf:[{enum:['gpt-example.3','gpt-image-1','gpt-oss-example','https://invalid.example/']}]}}}}),
  anthropic:"export type Model =\n  | 'claude-example-3'\n  | '../bad';\n  | 'claude-other';",
  openrouter:JSON.stringify({data:['lab/name:v1','../invalid','lab/voice'].map((id,i)=>({id,architecture:{input_modalities:['text'],output_modalities:i===2?['audio']:['text']}}))})
};
const parsed={openai:'gpt-example.3',anthropic:'claude-example-3',openrouter:'lab/name:v1'};
for(const id of Object.keys(sources))test('public directory: '+id+' accepts bounded IDs and detects layout changes',()=>{
  assert.deepEqual(inspect(id,sourcesText[id]),[parsed[id]]);
  assert.throws(()=>inspect(id,'nothing found'));
  assert.throws(()=>inspect(id,'<script>alert(1)</script>'));
});
test('every bundled ID passes routing validation without credentials or network',()=>{
  assert.deepEqual(Object.keys(real.models).sort(),['anthropic','gemini','groq','mistral','openai','openrouter']);
  assert.ok(real.models.openrouter.length<=3);
  for(const [provider,models] of Object.entries(real.models)){
    assert.ok(models.length>0&&models.length<=2000);
    assert.equal(new Set(models).size,models.length);
    for(const model of models)assert.equal(configure({provider,model},{exporting:true}).model,model);
  }
});
test('directory checks only GET preset URLs, omitting credentials and redirects',async()=>{
  const calls=[];
  const result=await refreshDirectory(async(url,opts)=>{
    calls.push({url,opts});
    const provider=Object.keys(sources).find(key=>sources[key]===url);
    return new Response(sourcesText[provider]);
  });
  assert.equal(calls.length,3);
  for(const {url,opts} of calls){
    assert.ok(Object.values(sources).includes(url));
    assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'manual');assert.equal(opts.body,undefined);
    assert.deepEqual(opts.headers,url===sources.openrouter?{accept:'application/json'}:undefined);
  }
  for(const id of Object.keys(sources))assert.deepEqual(result[id].models,[parsed[id]]);
});
test('public checks use seven distinct machine sources and keep example-only lists',async()=>{
  const requests=[];
  const [records,directory]=await checkPublic(async(url,opts)=>{
    requests.push(url);
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'manual');
    assert.equal(opts.method,'GET');assert.equal(opts.body,undefined);
    return new Response('',{status:503});
  });
  assert.equal(requests.length,7);
  assert.equal(new Set(requests).size,7);
  for(const url of requests)assert.match(url,/^https:\/\/(?:raw\.githubusercontent\.com\/(?:openai|anthropics)\/|generativelanguage\.googleapis\.com\/\$discovery\/|openrouter\.ai\/(?:openapi\.json|api\/v1\/models))/);
  const c=create(seeded,real);
  assert.equal(c.weekly,false);
  c.apply({records,directory,checked:Date.parse(real.checkedAt)+1});
  for(const id of ['gemini','groq','mistral']){
    assert.deepEqual(c.directory[id].models,real.models[id]);
    assert.equal(c.directory[id].error,undefined);
  }
  assert.equal(c.directory.openai.error,'unavailable');
});
test('public type data cannot change service destinations or run as code',()=>{
  const badTypes=[
    "export type Model =\n  | 'https://invalid.example';",
    "export type Model =\n  | 'claude-example';\nexport type Other = 'claude-other';"
  ];
  assert.throws(()=>inspect('anthropic',badTypes[0]));
  assert.deepEqual(inspect('anthropic',badTypes[1]),['claude-example']);
  assert.throws(()=>inspect('openai',sourcesText.openai.replace('api.openai.com','example.org')));
  assert.throws(()=>inspect('openrouter','{"data":[]}'));
});
const base=Date.parse('2026-11-01T00:00:00Z');
const bundled={checkedAt:new Date(base).toISOString(),models:{openai:['one','two','three','four'],gemini:['alpha']}};
const data={checked:base+week,records:seeded,directory:{openai:{models:['one','two','three','new']},gemini:{error:'unavailable'}}};
test('weekly update and opt-out persist, without inheriting arbitrary fields',()=>{
  const c=create(seeded,bundled);
  assert.equal(c.due(base+week),false);
  c.weekly=true;
  assert.equal(c.due(base+week-1),false);assert.equal(c.due(base+week),true);
  c.apply({...data,key:'test-value',task:'test-value'});
  assert.equal(c.due(base+week),false);assert.equal(c.due(base+2*week),true);
  assert.deepEqual(c.directory.openai.added,['new']);assert.deepEqual(c.directory.openai.lost,['four']);
  assert.equal(c.directory.gemini.error,'unavailable');assert.deepEqual(c.directory.gemini.models,['alpha']);
  c.weekly=false;
  const stored=c.save();
  assert.ok(!stored.includes('test-value'));
  const restore=create(seeded,bundled);
  restore.load(JSON.parse(stored),base+week);
  assert.equal(restore.due(base+10*week),false);
  assert.deepEqual(restore.directory,c.directory);
});
test('keep last known good data on ambiguous revisions, massive shrink or malformed IDs',()=>{
  const c=create(seeded,bundled);
  c.apply(data);
  c.apply({checked:base+2*week,records:{anthropic:{pending:true,revision:'2099-01-01'},openai:{error:'unavailable'}},
    directory:{openai:{models:['new']},gemini:{models:['<bad>']}}});
  assert.deepEqual(c.directory.openai.models,data.directory.openai.models);
  assert.equal(c.directory.gemini.error,'changed');assert.equal(c.directory.openai.error,'changed');
  assert.equal(c.errors.anthropic,'changed');assert.equal(c.errors.openai,'unavailable');
  assert.equal(c.records.anthropic.active,seeded.anthropic.active);
  const restored=create(seeded,bundled);
  restored.load(JSON.parse(c.save()),base+2*week);
  assert.deepEqual(restored.directory,c.directory);assert.deepEqual(restored.errors,c.errors);
});
test('future or obsolete metadata and injected destinations are ignored',()=>{
  for(const checked of [base-1,base+week+1]){
    const c=create(seeded,bundled);
    c.load({...data,checked},base+week);
    assert.equal(c.checked,0);
  }
  const c=create(seeded,bundled);
  c.load({...data,records:{openai:{...seeded.openai,at:base+week,url:'https://invalid.example'}},
    directory:{openai:{...data.directory.openai,at:base+week,url:'https://invalid.example'}}},base+week);
  assert.ok(!c.save().includes('invalid.example'));
});
