'use strict';
const {createHash}=require('node:crypto');
const {setTimeout:delay}=require('node:timers/promises');
const {Issue,check}=require('./catalog.cjs');
const chunk=32*1024*1024;
const hex40=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
const hex64=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function live(signal){
  check(!signal?.aborted,'cancelled',409);
}
function target(url){
  let u;
  try{u=new URL(url);}catch{throw new Issue('model_origin');}
  check(u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.hash&&
    (u.hostname==='huggingface.co'||u.hostname.endsWith('.huggingface.co')||u.hostname.endsWith('.hf.co')),'model_origin');
  return u.href;
}
async function request(fetcher,url,signal,headers={},file=false){
  for(let n=0;n<=5;n++){
    live(signal);
    const r=await fetcher(target(url),{signal,redirect:'manual',credentials:'omit',cache:'no-store',
      headers:{'accept-encoding':'identity',accept:file?'application/octet-stream':'application/json',...headers}});
    if([301,302,303,307,308].includes(r.status)){
      await r.body?.cancel().catch(()=>{});
      const location=r.headers.get('location');
      check(file&&location&&location.length<16384,'model_origin');
      try{url=target(new URL(location,url));}catch{throw new Issue('model_origin');}
      continue;
    }
    if(!r.ok){
      await r.body?.cancel().catch(()=>{});
      throw new Issue('model_network',502,r.status);
    }
    return r;
  }
  throw new Issue('model_origin');
}
async function readMetadata(fetcher,repo,signal){
  const local=AbortSignal.timeout(16000);
  try{
    const r=await request(fetcher,'https://huggingface.co/api/models/'+repo+'?blobs=true',
      signal?AbortSignal.any([signal,local]):local);
    check(r.status===200&&r.body,'model_metadata');
    const data=[];let length=0;
    for await(const bytes of r.body){
      live(signal);length+=bytes.length;check(length<=2*1024**2,'model_metadata');
      data.push(bytes);
    }
    let info;
    try{info=JSON.parse(Buffer.concat(data).toString('utf8'));}catch{throw new Issue('model_metadata');}
    check(info?.id===repo&&hex40(info.sha)&&info.private===false&&info.gated===false&&!info.disabled&&
      Array.isArray(info.siblings),'model_metadata');
    return info;
  }catch(e){
    live(signal);throw e instanceof Issue?e:new Issue('model_network',502);
  }
}
// Only update immutable content under the shipped repository, filename, model
// family and license. Metadata cannot supply paths, commands or URLs.
function version(base,{rev,sha256,length}){
  check(hex40(rev)&&hex64(sha256)&&Number.isSafeInteger(length)&&
    Math.abs(length-base.length)<=Math.min(4*1024**2,Math.ceil(base.length*.01)),'model_metadata');
  if(sha256===base.sha256)check(length===base.length,'model_metadata');
  return {...base,rev,sha256,length};
}
async function latest(items,{fetcher=fetch,signal}={}){
  const repos=new Map();
  for(const item of items){
    if(!repos.has(item.repo))repos.set(item.repo,await readMetadata(fetcher,item.repo,signal));
  }
  return items.map(base=>{
    const info=repos.get(base.repo);
    check(info.cardData?.license===base.license,'model_license');
    const files=info.siblings.filter(f=>f?.rfilename===base.file);
    const f=files[0];
    check(files.length===1&&f?.lfs&&f.size===f.lfs.size,'model_metadata');
    return version(base,{rev:info.sha,sha256:f.lfs.sha256,length:f.size});
  });
}
// A byte range is written only after a matching HTTP 206 response. Retrying
// starts at the last appended byte, including after an expired CDN signature.
async function transfer(file,item,start,{fetcher=fetch,signal,report=()=>{},block=chunk,retryMs=450}={}){
  const url='https://huggingface.co/'+item.repo+'/resolve/'+item.rev+'/'+item.file;
  let offset=start,failures=0;
  while(offset<item.length){
    live(signal);
    const end=Math.min(item.length,offset+block)-1;
    const timer=new AbortController();
    let timeout;
    const arm=()=>{clearTimeout(timeout);timeout=setTimeout(()=>timer.abort(),60000);timeout.unref?.();};
    try{
      arm();
      const r=await request(fetcher,url,signal?AbortSignal.any([signal,timer.signal]):timer.signal,
        {range:'bytes='+offset+'-'+end},true);
      if(r.status!==206||!r.body||r.headers.get('content-range')!=='bytes '+offset+'-'+end+'/'+item.length||
        (r.headers.has('content-length')&&Number(r.headers.get('content-length'))!==end-offset+1)||
        !['identity',null].includes(r.headers.get('content-encoding'))){
        await r.body?.cancel().catch(()=>{});throw new Issue('model_range');
      }
      for await(const bytes of r.body){
        live(signal);arm();
        check(offset+bytes.length<=end+1,'model_range');
        let written=0;
        while(written<bytes.length){
          const {bytesWritten}=await file.write(bytes,written,bytes.length-written,null);
          check(bytesWritten>0,'model_write');
          written+=bytesWritten;offset+=bytesWritten;
        }
        report(offset);
      }
      check(offset===end+1,'model_network');
      failures=0;
    }catch(e){
      live(signal);
      if(e.code==='ENOSPC')throw new Issue('model_space');
      if(e instanceof Issue&&e.code!=='model_network')throw e;
      if(['EIO','EACCES','EPERM','EBADF','EROFS'].includes(e.code))throw new Issue('model_write');
      if(++failures>3)throw new Issue('model_network',502,e.upstream);
      await delay(retryMs*2**(failures-1),null,{signal}).catch(()=>{});
    }finally{clearTimeout(timeout);timer.abort();}
  }
  live(signal);
}
// Verify tensor layout, including all names, dtypes, shapes and contiguous
// byte extents, against the known-good build. Never execute repository code.
async function checkLayout(handle,item){
  const header=Buffer.alloc(8);
  check((await handle.read(header,0,8,0)).bytesRead===8,'model_layout');
  const n=Number(header.readBigUInt64LE());
  check(n>=2&&n<=4*1024**2&&8+n<item.length,'model_layout');
  const raw=Buffer.alloc(n);
  check((await handle.read(raw,0,n,8)).bytesRead===n&&raw[0]===123,'model_layout');
  let manifest;
  try{manifest=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(raw));}
  catch{throw new Issue('model_layout');}
  const widths={F16:2,BF16:2,F32:4,F8_E4M3:1,U8:1};
  const names=Object.keys(manifest).filter(k=>k!=='__metadata__').sort();
  const spans=[];
  const layout=names.map(k=>{
    const v=manifest[k];
    check(v&&Object.hasOwn(widths,v.dtype)&&Array.isArray(v.shape)&&v.shape.length<=16&&
      v.shape.every(d=>Number.isSafeInteger(d)&&d>=0)&&Array.isArray(v.data_offsets)&&
      v.data_offsets.length===2&&v.data_offsets.every(x=>Number.isSafeInteger(x)&&x>=0),'model_layout');
    const [a,b]=v.data_offsets;
    check(v.shape.reduce((p,d)=>p*d,widths[v.dtype])===b-a,'model_layout');
    spans.push([a,b]);return [k,v.dtype,v.shape];
  });
  let pos=0;
  for(const [a,b] of spans.sort(([a,b],[c,d])=>a-c||b-d)){
    check(a===pos,'model_layout');pos=b;
  }
  check(pos===item.length-n-8&&digest(JSON.stringify(layout))===item.layout,'model_layout');
}
module.exports={target,live,digest,version,latest,transfer,checkLayout};
