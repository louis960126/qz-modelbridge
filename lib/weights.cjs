'use strict';
const {randomBytes}=require('node:crypto');
const {Issue,check}=require('./catalog.cjs');
const {machine,chooseRoot,freeBytes}=require('./device.cjs');
const {latest,live}=require('./upstream.cjs');
const {findItem,verify,install,saved,remember,fingerprint,stat}=require('./storage.cjs');
const bundled=require('./weights.json');
const packs={studio:['sdxl','clip','vae22','wan22'],wan22:['clip','vae22','wan22'],lite:['clip','vae21','wan21']};
const reserve=2*1024**3;
const total=items=>items.reduce((n,i)=>n+i.length,0);
const token=()=>randomBytes(18).toString('hex');
function safeFailure(e,signal){
  if(signal?.aborted)return new Issue('cancelled',409);
  if(e instanceof Issue)return e;
  return new Issue(({ENOSPC:'model_space',EACCES:'model_write',EPERM:'model_write',ENOENT:'model_path',
    EROFS:'model_write',EEXIST:'model_conflict',ELOOP:'model_path',EMFILE:'busy'})[e?.code]||'model_io');
}
function manager({offline=false,fetcher=fetch,now=Date.now,fixed='',candidates,library=bundled,
  disk=freeBytes,device=machine,presets=packs,block,retryMs}={}){
  const seen=new Map();
  let active=null,system=null;
  async function inspect(owner,data,signal){
    const {pack,online=false,directory=''}=data;
    check(typeof pack==='string'&&Object.hasOwn(presets,pack)&&typeof directory==='string'&&typeof online==='boolean','options');
    check(!online||!offline,'offline',403);
    check(!online||data.confirm===true,'consent',403);
    const base=presets[pack].map(id=>library.find(item=>item.id===id));
    const root=await chooseRoot({fixed,candidates,directory});
    const prior=root?await saved(root,pack,base):base;
    const items=online?await latest(base,{fetcher,signal}):prior;
    const entries=[];
    for(const [i,item] of items.entries()){
      let entry=root?await findItem(root,item,seen):{file:null,resume:0,ref:item.name};
      // Replacements are often byte-for-byte the same *length*. Do not mistake
      // an older same-sized file for the new digest on a cold start.
      if(online&&entry.file&&!entry.verified&&item.sha256!==prior[i].sha256){
        try{await verify(entry.file,item,{signal,seen});}
        catch(e){if(e.code!=='model_hash'||entry.managed)throw e;}
        entry=await findItem(root,item,seen);
      }
      entries.push(entry);
    }
    const free=root?await disk(root):null;
    const remaining=items.reduce((n,i,k)=>n+(entries[k].file?0:i.length-entries[k].resume),0);
    const toCheck=entries.some(e=>!e.file);
    const changed=items.some((v,i)=>v.sha256!==prior[i].sha256);
    const ticket=token(),at=now();
    live(signal);
    owner.plan={ticket,pack,root,items,entries,at,remaining,toCheck,changed,online};
    return {ticket,pack,at,online,root,locked:!!fixed,free,reserve,remaining,total:total(items),toCheck,changed,
      capacity:Math.ceil((total(base)+base.length*4194304)/1e9)*1e9,
      files:items.map(({id,folder,name,license,rev,repo,length,sha256},i)=>({id,folder,name,license,rev,repo,length,sha256,
        path:entries[i].ref,found:!!entries[i].file,verified:!!entries[i].verified,conflict:!!entries[i].conflict,
        resume:entries[i].resume,changed:sha256!==prior[i].sha256}))};
  }
  async function prepare(owner,data,signal){
    const plan=owner.plan;
    check(plan&&data.ticket===plan.ticket&&now()-plan.at<30*60*1000,'model_expired',409);
    check(!active,'model_busy',409);
    const {root,entries,items,pack,remaining,toCheck}=plan;
    check(root,'model_path');
    check(data.confirm===true,'consent',403);
    if(toCheck){
      check(!offline||remaining===0,'offline',403);
      check(data.acceptTerms===true&&data.limit===remaining,'consent',403);
    }
    active=owner;
    owner.plan=null;
    owner.progress={phase:'check',index:0,count:items.length,bytes:0,length:0};
    const files={};
    try{
      live(signal);
      check(await disk(root)>=remaining+reserve,'model_space',409);
      // Do not spend bandwidth if an existing model has an unexpected hash.
      // Re-inspection exposes the exact additional byte budget to the user.
      const order=items.map((_,i)=>i).sort((a,b)=>Number(!entries[a].file)-Number(!entries[b].file));
      let transferred=0,verified=0;
      const work=total(items)+remaining;
      for(let i=0;i<order.length;i++){
        live(signal);
        const n=order[i],item=items[n],entry=entries[n];
        const incoming=entry.file?0:item.length-entry.resume;
        const report=(phase,bytes)=>{
          const downloaded=transferred+(phase==='download'?bytes-entry.resume:incoming);
          const done=downloaded+verified+(phase==='verify'?bytes:0);
          owner.progress={phase,index:i+1,count:items.length,id:item.id,length:item.length,bytes,
            transferred:downloaded,planned:remaining,done,work};
        };
        const next=await findItem(root,item,seen);
        check(next.file===entry.file&&next.resume===entry.resume,'model_changed',409);
        let file=entry.file;
        if(file)await verify(file,item,{signal,seen,report:b=>report('verify',b)});
        else{
          check(await disk(root)>=item.length-entry.resume+reserve,'model_space',409);
          file=await install(root,item,entry,{signal,seen,fetcher,report,block,retryMs});
        }
        transferred+=incoming;
        verified+=item.length;
        files[item.id]=entry.ref;
        entry.file=file;
      }
      for(let i=0;i<entries.length;i++){
        const {file}=entries[i],s=await stat(file),record=seen.get(file);
        check(s&&record?.fingerprint===fingerprint(s)&&record.hash===items[i].sha256,'model_changed',409);
      }
      live(signal);
      if(plan.changed)await remember(root,pack,items);
      owner.progress={phase:'ready',count:items.length,index:items.length,bytes:total(items),length:total(items)};
      return {pack,files,bytes:remaining,updated:plan.changed};
    }finally{active=null;}
  }
  async function control(owner,data,signal){
    try{
      live(signal);
      if(data.action==='machine'){
        if(!system||now()-system.at>5000)system={at:now(),info:device()};
        return await system.info;
      }
      if(data.action==='progress')return {active:owner===active,progress:owner.progress??null};
      check(data.action==='inspect'||data.action==='prepare','options');
      check(!owner.loading,'model_busy',409);
      owner.loading=true;
      try{
        if(data.action==='prepare')return await prepare(owner,data,signal);
        owner.plan=null;
        return await inspect(owner,data,signal);
      }finally{owner.loading=false;}
    }catch(e){throw safeFailure(e,signal);}
  }
  return {control};
}
module.exports={manager,packs,reserve};
