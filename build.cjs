'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=__dirname;
const output=path.join(root,'dist');
const target=path.join(output,process.platform==='win32'?'QZ ModelBridge.exe':'qz-modelbridge');
if (Number(process.versions.node.split('.')[0])<26) throw new Error('Use Node.js 26 for the build.');
fs.mkdirSync(output,{recursive:true});
const source=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n?/g,'\n');
const modules=['catalog','transport','kit','archive','specs','directory','meter','team','native','codex','agents','applications','device','upstream','storage','weights','narration','comfy','tickets','server','runner'];
const lines=[
  "'use strict';",
  'const nativeRequire=require, modules=Object.create(null);',
  "modules['./weights.json']="+JSON.stringify(JSON.parse(source('lib/weights.json')))+';',
  "modules['./models.json']="+JSON.stringify(JSON.parse(source('lib/models.json')))+';',
  'function local(id) {',
  "  if (id.startsWith('node:')) return nativeRequire(id);",
  "  if (Object.hasOwn(modules,id)) return modules[id];",
  "  throw new Error('Missing bundled module');",
  '}'
];
lines.push("modules['../web/flow.js'] = ((module,require)=>{",source('web/flow.js'),'return module.exports;', "})({exports:{}},id=>local('../web/'+id.slice(2)));");
lines.push("modules['../web/image-flow.js'] = ((module)=>{",source('web/image-flow.js'),'return module.exports;', '})({exports:{}});');
for (const mod of modules) {
  lines.push("modules['./"+mod+".cjs'] = ((module,require)=>{", source('lib/'+mod+'.cjs'),
    'return module.exports;', '})({exports:{}},local);');
}
lines.push("modules['./lib/server.cjs']=modules['./server.cjs'];",
  "modules['./lib/runner.cjs']=modules['./runner.cjs'];",
  '((require)=>{',source('app.cjs').replace(/^#!.*\n/,''),'})(local);');
fs.writeFileSync(path.join(output,'main.cjs'),lines.join('\n'));
const assets=Object.fromEntries(['index.html','style.css','app.js','language.js','flow.js','staffing.js','updates.js','monitor.js','monitor.css','applications.js','applications.css','comfy.js','image-flow.js','comfy.css','movie.css','movie.js','video-codec.js','media-agent.js','film-flow.js','film-engine.js','film-models.js','film.js','film.css','lake.svg','mark.svg'].map(f=>[f,'web/'+f]));
const config={main:'dist/main.cjs', output:path.relative(root,target).replaceAll('\\','/'),
  execArgvExtension:'none', disableExperimentalSEAWarning:true,
  useCodeCache:false, useSnapshot:false, assets};
fs.writeFileSync(path.join(output,'sea.json'),JSON.stringify(config,null,2));
execFileSync(process.execPath,['--build-sea','dist/sea.json'],{cwd:root,windowsHide:true,stdio:'inherit'});
execFileSync(target,['--version'],{cwd:root,windowsHide:true,stdio:'inherit'});
