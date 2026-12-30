'use strict';
// Manual maintenance entry point. Checking never changes files. --write-models
// is opt-in and can update only the bundled list of public model identifiers.
const fs=require('node:fs');
const path=require('node:path');
const {seeded}=require('../lib/specs.cjs');
const {checkPublic}=require('../lib/directory.cjs');
const target=path.join(__dirname,'..','lib','models.json');
async function main() {
  const args=process.argv.slice(2);
  if (args.length>1 || (args.length && args[0]!=='--write-models')) throw Error('arguments');
  const old=fs.existsSync(target) ? JSON.parse(fs.readFileSync(target,'utf8')):{models:{}};
  const [versions,results]=await checkPublic();
  const snapshots={...old.models}, changes={},contracts={};
  let blocked=false;
  for(const id of Object.keys(seeded)){
    const r=versions[id];
    const needsReview=!!(r.error||r.pending||r.active!==seeded[id].active||
      JSON.stringify(r.available)!==JSON.stringify(seeded[id].available));
    if (needsReview) blocked=true;
    contracts[id]={previous:seeded[id].revision,...r,needsReview};
  }
  for(const [id,data] of Object.entries(results)){
    if(data.error){blocked=true;changes[id]={error:data.error};continue;}
    const models=data.models, prev=old.models[id]||[];
    const added=models.filter(x=>!prev.includes(x));
    const unlisted=prev.filter(x=>!models.includes(x));
    // A major drop in coverage often means that a document has changed shape.
    const needsReview=prev.length>=4 && unlisted.length>prev.length/2;
    if (needsReview) blocked=true;
    // The live OpenRouter directory stays in memory, out of release files.
    if(id!=='openrouter')snapshots[id]=models;
    changes[id]={count:models.length,added:prev.length?added:[],unlisted,needsReview};
  }
  const checkedAt=new Date().toISOString();
  if(args.length&&!blocked){
    const temp=target+'.'+process.pid+'.tmp';
    fs.writeFileSync(temp,JSON.stringify({checkedAt,models:snapshots},null,2)+'\n',{flag:'wx'});
    fs.renameSync(temp,target);
  }
  console.log(JSON.stringify({checkedAt,contracts,changes,blocked,written:!!args.length&&!blocked},null,2));
  if(blocked)process.exitCode=1;
}
main().catch(e=>{
  console.error(e.message==='arguments'?'Usage: node scripts/refresh.cjs [--write-models]':'Could not verify public metadata or write the local catalog.');
  process.exitCode=2;
});
