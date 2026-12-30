'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const project=path.resolve(__dirname,'..');
const version=require('../package.json').version;
const read=name=>fs.readFileSync(path.join(project,name),'utf8');

for(const lang of ['en','zh-TW'])test('the '+lang+' workflow is importable without credentials and starts paused',()=>{
  const flow=require('../web/flow.js');
  const {CATALOG}=require('../lib/catalog.cjs');
  const file='examples/openai-team.'+lang+'.json';
  const data=read(file),parsed=flow.load(data,CATALOG);
  assert.deepEqual(parsed.settings,{pause:true,max_tokens:1400});
  assert.equal(JSON.stringify(JSON.parse(data)),JSON.stringify(JSON.parse(flow.save(parsed.nodes,parsed.slots,parsed.settings))));
  assert.deepEqual(flow.layers(parsed.nodes).map(level=>level.map(n=>n.slot)),[['A','B'],['A']]);
  assert.deepEqual(parsed.nodes[2].parents,['n1','n2']);
  assert.ok(Object.values(parsed.slots).every(c=>!c.key&&c.provider==='openai'&&c.version==='responses'));
  const args=[path.join(project,'app.cjs'),'--flow',path.join(project,file),'--json'];
  const info=JSON.parse(execFileSync(process.execPath,args,{encoding:'utf8',windowsHide:true}));
  assert.equal(info.pause,true);
  assert.ok(JSON.stringify(info).includes('QZ_B_OPENAI_API_KEY'));
});

test('project license, service notices and public connection boundaries agree',()=>{
  assert.equal(require('../package.json').license,'MIT');
  assert.match(read('LICENSE'),/^MIT License\r?\n\r?\nCopyright \(c\) 2026 QZ ModelBridge contributors/);
  const notice=read('THIRD_PARTY.md');
  for(const m of Object.values(require('../lib/catalog.cjs').CATALOG)){
    if(m.scope==='cloud')assert.ok(notice.includes(m.terms),m.name);
  }
  for(const name of ['lib/agents.cjs','lib/applications.cjs','lib/native.cjs','web/applications.js','lib/catalog.cjs']){
    const source=read(name);
    assert.doesNotMatch(source,/claudeCode|--claudeai|api\.deepseek\.com/i);
    for(const line of source.split('\n').filter(line=>/claude\.exe/i.test(line))){
      // Desktop detection may only test for the presence of the installed app.
      assert.equal(name,'lib/native.cjs');
      assert.match(line,/fs\.existsSync\(path\.join\(local,/);
    }
  }
});
test('CLI and interface identify the same release version',()=>{
  const result=execFileSync(process.execPath,[path.join(project,'app.cjs'),'--version'],{encoding:'utf8',windowsHide:true});
  assert.equal(result.trim(),'QZ ModelBridge '+version);
  assert.ok(read('web/index.html').includes('v'+version));
});
test('UI labels exist in both languages and static assets are local',()=>{
  const labels=vm.runInNewContext(read('web/language.js')+'\nLANG;',Object.create(null),{timeout:1000});
  assert.deepEqual(Object.keys(labels.zh).sort(),Object.keys(labels.en).sort());
  const markup=read('web/index.html');
  for(const [,name] of markup.matchAll(/data-t="([^"]+)"/g)){
    for(const language of ['zh','en'])assert.ok(labels[language][name]?.trim(),language+' · '+name);
  }
  for(const [,file] of markup.matchAll(/(?:src|href)="([^"]+)"/g)){
    assert.match(file,/^\/[\w.-]+$/);
    assert.ok(fs.existsSync(path.join(project,'web',file)));assert.ok(read('build.cjs').includes(file.slice(1)));
  }
  for(const language of ['zh','en']){
    const d=labels[language];
    assert.equal(d.helpTabs.length,d.lessons.length);assert.equal(d.tplNames.length,d.presets.length);
  }
});
test('packaged documentation has resolvable local links and images',()=>{
  for(const file of ['README.md','README.zh-TW.md','THIRD_PARTY.md','SECURITY.md','CHANGELOG.md','CONTRIBUTING.md',...fs.readdirSync(path.join(project,'docs')).filter(n=>n.endsWith('.md')).map(n=>'docs/'+n)]){
    for(const [,target] of read(file).matchAll(/\]\(([^)]+)\)/g)){
      if(target.startsWith('https://')||target.startsWith('#'))continue;
      const full=path.resolve(project,path.dirname(file),target.split('#')[0]);
      assert.ok(full.startsWith(project+path.sep));
      assert.ok(fs.statSync(full).isFile(),target);
    }
  }
});

for(const lang of ['en','zh-TW'])test(lang+' Codex palette team has two independent roles, an editor and no account data',()=>{
  const Flow=require('../web/flow.js');
  const {CATALOG}=require('../lib/catalog.cjs');
  const {apps}=require('../lib/applications.cjs');
  const text=read('examples/codex-palette.'+lang+'.json');
  const {nodes,slots,settings}=Flow.load(text,{...CATALOG,...apps});
  const t=vm.runInNewContext(read('web/language.js')+'\nLANG;',Object.create(null),{timeout:1000})[lang==='en'?'en':'zh'];
  assert.deepEqual(Flow.layers(nodes).map(s=>s.length),[2,1]);
  assert.equal(JSON.stringify(nodes.map(n=>[n.name,n.duty,n.parents.map(k=>Number(k.slice(1))-1)])),JSON.stringify(t.presets[3]));
  assert.equal(settings.concurrency,2);
  assert.equal(slots.A.provider,'codex');
  assert.equal(slots.A.key,'');assert.equal(slots.A.model,'');
  assert.deepEqual(JSON.parse(text),JSON.parse(Flow.save(nodes,slots,settings)));
  assert.throws(()=>Flow.load(text,CATALOG),/invalid_flow/);
});
test('portable ComfyUI example uses the five preview colors with no file, custom or weight nodes',()=>{
  const image=require('../web/image-flow.js');
  const graph=JSON.parse(read('examples/brand-palette.api.json'));
  assert.deepEqual(graph,image.palette(['#15203B','#315BE5','#89A6FF','#50C7AA','#FFE4A0']));
  assert.deepEqual(image.normalize(graph).models,[]);
});
