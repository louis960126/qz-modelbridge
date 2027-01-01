'use strict';
const path=require('node:path');
const fs=require('node:fs/promises');
const {randomBytes,createHash}=require('node:crypto');
const {check,Issue}=require('./catalog.cjs');
const {ordinary}=require('./device.cjs');
const {live,version,checkLayout,transfer}=require('./upstream.cjs');
const nonce=()=>randomBytes(8).toString('hex');
const fingerprint=s=>[s.dev,s.ino,s.size,s.birthtimeNs,s.mtimeNs,s.ctimeNs].join(':');
const groupName='ModelBridge';
async function stat(file){
  try{
    const s=await fs.lstat(file,{bigint:true});
    check(s.isFile()&&!s.isSymbolicLink(),'model_path');
    return s;
  }catch(e){if(e.code==='ENOENT')return null;throw e;}
}
async function chain(root,parts,create=false){
  let dir=await ordinary(root);
  for(const segment of parts){
    dir=path.join(dir,segment);
    if(create)try{await fs.mkdir(dir);}catch(e){if(e.code!=='EEXIST')throw e;}
    try{await ordinary(dir);}catch(e){if(!create&&e.code==='ENOENT')return null;throw e;}
  }
  return dir;
}
const suffix=item=>[groupName,item.sha256];
const relative=item=>[...suffix(item),item.name].join('/');
async function findItem(root,item,seen){
  const base=await chain(root,[item.folder]);
  const dir=base&&await chain(root,[item.folder,...suffix(item)]);
  const partial=dir&&path.join(dir,'download.part');
  const target=dir&&path.join(dir,item.name);
  const original=base&&path.join(base,item.name);
  let conflict=false;
  for(const [file,ref,managed] of [[target,relative(item),true],[original,item.name,false]]){
    if(!file)continue;
    const s=await stat(file);
    if(!s)continue;
    const known=seen.get(file);
    const hash=known?.fingerprint===fingerprint(s)?known.hash:null;
    if(Number(s.size)===item.length&&(!hash||hash===item.sha256)){
      return {file,ref,resume:0,verified:hash===item.sha256,managed};
    }
    check(!managed,'model_conflict');conflict=true;
  }
  const s=partial&&await stat(partial);
  check(!s||s.nlink===1n&&Number(s.size)<=item.length,'model_conflict');
  return {file:null,ref:relative(item),resume:s?Number(s.size):0,verified:false,managed:true,conflict};
}
async function verify(file,item,{signal,seen,report=()=>{}}){
  live(signal);
  const s=await stat(file);
  check(s&&Number(s.size)===item.length,'model_changed');
  const key=fingerprint(s),record=seen.get(file);
  if(record?.fingerprint===key&&record.hash===item.sha256){
    report(item.length);return;
  }
  const handle=await fs.open(file,'r');
  try{
    check(fingerprint(await handle.stat({bigint:true}))===key,'model_changed');
    const hash=createHash('sha256'),buf=Buffer.allocUnsafe(4*1024**2);
    let offset=0;report(0);
    while(offset<item.length){
      live(signal);
      const {bytesRead:n}=await handle.read(buf,0,Math.min(buf.length,item.length-offset),offset);
      check(n>0,'model_changed');
      hash.update(buf.subarray(0,n));offset+=n;report(offset);
    }
    live(signal);
    const value=hash.digest('hex');
    const after=await stat(file);
    check(after&&fingerprint(after)===key,'model_changed');
    if(value===item.sha256)await checkLayout(handle,item);
    if(seen.size>=160)seen.delete(seen.keys().next().value);
    seen.set(file,{fingerprint:key,hash:value});
    check(value===item.sha256,'model_hash');
  }finally{await handle.close();}
}
async function lock(dir,work){
  const file=path.join(dir,'writing.lock');
  const last=await stat(file);
  if(last){
    check(last.nlink===1n&&last.size<=100n,'model_busy');
    const raw=await fs.readFile(file,'utf8');
    check(/^\d{1,10} [0-9a-f]{16}$/.test(raw),'model_busy');
    let stale=false;
    try{process.kill(Number(raw.split(' ')[0]),0);}catch(e){stale=e.code==='ESRCH';}
    check(stale&&await fs.readFile(file,'utf8')===raw,'model_busy');
    await fs.unlink(file);
  }
  const owner=process.pid+' '+nonce();
  try{await fs.writeFile(file,owner,{flag:'wx',mode:0o600});}
  catch(e){if(e.code==='EEXIST')throw new Issue('model_busy');throw e;}
  try{return await work();}
  finally{
    if(await fs.readFile(file,'utf8').catch(()=>'')===owner)await fs.unlink(file);
  }
}
async function install(root,item,entry,{signal,seen,fetcher,report,block,retryMs}){
  live(signal);
  const dir=await chain(root,[item.folder,...suffix(item)],true);
  const target=path.join(dir,item.name),partial=path.join(dir,'download.part');
  return lock(dir,async()=>{
    check(!(await stat(target)),'model_changed');
    const old=await stat(partial);
    check(old?old.nlink===1n&&Number(old.size)===entry.resume:entry.resume===0,'model_changed');
    const file=await fs.open(partial,old?'a':'ax',0o600);
    let identity;
    try{
      identity=await file.stat({bigint:true});
      check(identity.isFile()&&identity.nlink===1n&&Number(identity.size)===entry.resume&&
        (!old||fingerprint(identity)===fingerprint(old)),'model_changed');
      report('download',entry.resume);
      await transfer(file,item,entry.resume,{signal,fetcher,block,retryMs,report:n=>report('download',n)});
      await file.sync();
    }finally{await file.close();}
    const same=async()=>{
      await ordinary(dir);
      const s=await stat(partial);
      check(s&&s.nlink===1n&&s.ino===identity.ino&&s.dev===identity.dev&&Number(s.size)===item.length,'model_changed');
    };
    await same();
    try{await verify(partial,item,{seen,signal,report:n=>report('verify',n)});}
    catch(e){
      // A failed checksum can never replace an existing model. Remove only the
      // complete, unusable part owned by this transfer. Interrupted parts stay.
      if(['model_hash','model_layout'].includes(e.code)){
        await same();await fs.unlink(partial);seen.delete(partial);
      }
      throw e;
    }
    live(signal);await same();
    check(fingerprint(await stat(partial))===seen.get(partial)?.fingerprint,'model_changed');
    // Same-volume hard link publishes atomically without a replace-on-rename race.
    try{await fs.link(partial,target);}catch(e){throw new Issue(e.code==='EEXIST'?'model_conflict':'model_link');}
    await fs.unlink(partial);seen.delete(partial);
    const final=await stat(target);
    check(final&&final.dev===identity.dev&&final.ino===identity.ino&&Number(final.size)===item.length,'model_changed');
    seen.set(target,{fingerprint:fingerprint(final),hash:item.sha256});
    return target;
  });
}
// A snapshot only stores immutable pins after the entire group passed. It
// cannot change the repository, license, path, workflow or layout at startup.
async function saved(root,pack,items){
  const dir=await chain(root,[groupName,pack]);
  if(!dir)return items;
  const files=(await fs.readdir(dir)).filter(n=>/^\d{13}-[a-f0-9]{16}\.json$/.test(n)).sort().reverse().slice(0,20);
  for(const name of files){
    try{
      const file=path.join(dir,name),s=await stat(file);
      if(!s||s.size>8192n)continue;
      const meta=JSON.parse(await fs.readFile(file,'utf8'));
      if(!Array.isArray(meta)||meta.length!==items.length)continue;
      const pins=items.map((item,i)=>{
        check(meta[i]?.id===item.id,'model_metadata');return version(item,meta[i]);
      });
      let valid=true;
      for(const item of pins){
        const entry=await findItem(root,item,new Map());
        if(!entry.file){valid=false;break;}
      }
      if(valid)return pins;
    }catch{}
  }
  return items;
}
async function remember(root,pack,items){
  const dir=await chain(root,[groupName,pack],true);
  const data=items.map(({id,rev,length,sha256})=>({id,rev,length,sha256}));
  await fs.writeFile(path.join(dir,Date.now()+'-'+nonce()+'.json'),JSON.stringify(data),{flag:'wx',mode:0o600});
}
module.exports={findItem,verify,install,saved,remember,fingerprint,stat};
