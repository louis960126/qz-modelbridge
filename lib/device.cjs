'use strict';
// Return a hardware summary, never a full OS diagnostic or ComfyUI argv.
const os=require('node:os');
const fs=require('node:fs/promises');
const path=require('node:path');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {Issue,check}=require('./catalog.cjs');
const run=promisify(execFile);
const MiB=1024**2, GiB=1024**3;
const folders=['checkpoints','text_encoders','diffusion_models','vae'];
const clean=s=>typeof s==='string'?s.replace(/[^\p{L}\d .@()+:/_-]/gu,'').trim().slice(0,84):'';
const validSize=n=>Number.isSafeInteger(n)&&n>=0&&n<=1024*1024*GiB;
const system=()=>path.join(process.env.SystemRoot||'C:\\Windows','System32');
function parseGPU(stdout){
  return stdout.trim().split(/\r?\n/).slice(0,16).flatMap(line=>{
    const fields=line.trim().split(/,\s*/);
    const [name,mem,avail,util]=fields;
    const total=Number(mem)*MiB,free=Number(avail)*MiB;
    if(!clean(name)||fields.length!==4||!validSize(total)||total<128*MiB)return [];
    return [{name:clean(name),total,free:validSize(free)&&free<=total?free:null,
      load:/^\d+$/.test(util)&&+util<=100?+util:null,type:'cuda'}];
  });
}
async function graphics(){
  // No shell, no PATH search, no inventory of running programs.
  const bins=process.platform==='win32'?[path.join(system(),'nvidia-smi.exe'),
    path.join(process.env.ProgramFiles||'C:\\Program Files','NVIDIA Corporation','NVSMI','nvidia-smi.exe')]:['/usr/bin/nvidia-smi','/usr/local/bin/nvidia-smi'];
  for(const bin of bins)try{
    const result=await run(bin,['--query-gpu=name,memory.total,memory.free,utilization.gpu','--format=csv,noheader,nounits'],
      {shell:false,windowsHide:true,timeout:3500,maxBuffer:8192,encoding:'utf8'});
    const list=parseGPU(result.stdout);
    if(list.length)return list;
  }catch{}
  return [];
}
function hardware({cpus,ram,available,gpus,platform,arch}){
  return {platform,arch,cpu:clean(cpus[0]?.model),threads:cpus.length,ram,available,gpus};
}
async function machine(){
  return hardware({cpus:os.cpus(),ram:os.totalmem(),available:os.freemem(),gpus:await graphics(),platform:process.platform,arch:process.arch});
}
function localPath(input){
  check(typeof input==='string'&&input.length>0&&input.length<1024&&path.isAbsolute(input)&&
    !/[\x00-\x1f\x7f]/.test(input)&&!/^[/\\]{2}/.test(input)&&!input.split(/[/\\]/).includes('..'),'model_path');
  if(process.platform==='win32')check(/^[A-Za-z]:[/\\]/.test(input)&&!/[<>:"|?*]/.test(input.slice(2))&&
    input.split(/[/\\]/).slice(1).every(e=>!/[ .]$/.test(e)&&!/^(?:CON|PRN|AUX|NUL|COM\d|LPT\d)(?:\.|$)/i.test(e)),'model_path');
  return path.resolve(input);
}
// Managed paths must stay under an existing local models directory. A GUI path
// never selects an interpreter, a filename, an executable or a download URL.
async function ordinary(directory){
  const resolved=localPath(directory);
  const start=path.parse(resolved).root;
  let at=start;
  for(const next of resolved.slice(start.length).split(path.sep).filter(Boolean)){
    at=path.join(at,next);
    const stat=await fs.lstat(at);
    check(stat.isDirectory()&&!stat.isSymbolicLink(),'model_path');
  }
  check(path.relative(resolved,await fs.realpath(resolved))==='','model_path');
  return resolved;
}
async function validateRoot(input){
  const raw=localPath(input.trim());
  const dir=await ordinary(path.basename(raw).toLowerCase()==='models'?raw:path.join(raw,'models'));
  let count=0;
  for(const name of folders){
    try{await ordinary(path.join(dir,name));count++;}
    catch(e){if(e.code!=='ENOENT')throw e;}
  }
  const main=await fs.lstat(path.join(path.dirname(dir),'main.py')).catch(()=>null);
  check(count>=2||main?.isFile(),'model_path');
  return dir;
}
function choices(home=os.homedir(),exe=path.dirname(process.execPath),cwd=process.cwd()){
  const homes=[cwd,exe,path.dirname(exe),home,path.join(home,'Documents'),path.join(home,'Desktop')];
  if(process.platform==='win32')homes.push(path.parse(exe).root,path.parse(home).root);
  return [...new Set(homes.flatMap(d=>[path.join(d,'ComfyUI'),path.join(d,'ComfyUI_windows_portable','ComfyUI')]).map(p=>path.join(p,'models')))];
}
async function chooseRoot({fixed='',directory='',candidates=choices()}={}){
  if(fixed||directory){
    try{
      const root=await validateRoot(fixed||directory);
      if(fixed&&directory)check(root===await validateRoot(directory),'model_path');
      return root;
    }catch{throw new Issue('model_path');}
  }
  for(const name of candidates)try{return await validateRoot(name);}catch{}
  return null;
}
async function freeBytes(root){
  const state=await fs.statfs(root,{bigint:true});
  const bytes=Number(state.bavail*state.bsize);
  check(Number.isSafeInteger(bytes)&&bytes>=0,'model_space');
  return bytes;
}
function describeDevice(d){
  const type=String(d?.type||'').toLowerCase();
  if(!['cuda','mps','xpu','cpu','directml'].includes(type)||!validSize(d.vram_total))return null;
  const total=d.vram_total;
  return {type,name:clean(d.name).replace(/^cuda:\d+\s*/,'').split(' : ')[0],total,
    free:validSize(d.vram_free)&&d.vram_free<=total?d.vram_free:null};
}
module.exports={parseGPU,hardware,machine,localPath,ordinary,validateRoot,chooseRoot,freeBytes,describeDevice};
