'use strict';
// Trusted native entry points for the Windows build. Paths, flags and the shell
// program are compiled in. A browser cannot supply any of them.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn,execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {Issue,check}=require('./catalog.cjs');
const exec=promisify(execFile);
const SYSTEM=path.join(process.env.SystemRoot||'C:\\Windows','System32');
const PS=path.join(SYSTEM,'WindowsPowerShell','v1.0','powershell.exe');
const apps=Object.freeze({
  codex:{name:'Codex',protocol:'codex-app',scope:'application',docs:'https://developers.openai.com/codex/cli/'},
  claudeDesktop:{name:'Claude Desktop',protocol:'manual-copy',scope:'application',manual:true,docs:'https://claude.com/download'},
  antigravity:{name:'Antigravity',protocol:'agy-acp',scope:'application',docs:'https://antigravity.google/docs/cli/overview/'},
  copilot:{name:'GitHub Copilot',protocol:'copilot-acp',scope:'application',docs:'https://docs.github.com/en/copilot/how-tos/set-up/install-copilot-cli'}
});
const executables={codex:'codex.exe',antigravity:'agy.exe',copilot:'copilot.exe'};
const signer={codex:['OpenAI OpCo, LLC','OpenAI, L.L.C.'],
  antigravity:['Google LLC'],copilot:['GitHub, Inc.','Microsoft Corporation']};
function cleanEnv(source=process.env){
  // A provider must not inherit a key, model override, helper, alternate
  // billing endpoint, preload script or credentials for a different service.
  const allowed=new Set(('systemroot windir systemdrive comspec userprofile username userdomain homedrive homepath home '+
    'path pathext appdata localappdata programdata programfiles programfiles(x86) programw6432 public '+
    'temp tmp tmpdir processor_architecture number_of_processors os lang lc_all term allusersprofile').split(' '));
  return Object.fromEntries(Object.entries(source).filter(([k])=>allowed.has(k.toLowerCase())));
}
function ps(script,extra={},timeout=25000,signal){
  return exec(PS,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(
    "$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);"+script,
    'utf16le').toString('base64')],{windowsHide:true,shell:false,cwd:SYSTEM,timeout,signal,env:{...cleanEnv(),...extra},maxBuffer:131072,encoding:'utf8'})
    .then(r=>r.stdout.replace(/^\uFEFF/,'').trim()).catch(()=>{throw new Issue('app_verify',409);});
}
async function inventory(signal){
  if(process.platform!=='win32')return {platform:false,desktop:false,found:{}};
  const home=os.homedir(),local=process.env.LOCALAPPDATA||path.join(home,'AppData','Local');
  const npm=path.join(process.env.APPDATA||path.join(home,'AppData','Roaming'),'npm','node_modules');
  let packages={};
  try{
    packages=JSON.parse(await ps("$c=Get-AppxPackage -Name OpenAI.Codex -ErrorAction SilentlyContinue|Select-Object -First 1;"+
      "$d=Get-AppxPackage -Name Claude -ErrorAction SilentlyContinue|Select-Object -First 1;"+
      "[pscustomobject]@{codex=$c.InstallLocation;desktop=[bool]$d}|ConvertTo-Json -Compress",{},25000,signal));
  }catch{}
  check(!signal?.aborted,'cancelled');
  const dirs=(process.env.PATH||'').split(';').map(d=>d.replace(/^"|"$/g,'')).filter(d=>/^[A-Za-z]:[\\/]/.test(d));
  const arch=process.arch==='arm64'?'arm64':'x64';
  const dist='codex-win32-'+arch,build=(arch==='x64'?'x86_64':'aarch64')+'-pc-windows-msvc';
  const candidates={
    codex:[...(packages.codex?[path.join(packages.codex,'app','resources')]:[]),
      path.join(npm,'@openai','codex','node_modules','@openai',dist,'vendor',build,'bin'),
      path.join(npm,'@openai',dist,'vendor',build,'bin'),path.join(home,'.local','bin')],
    antigravity:[path.join(home,'.gemini','bin'),path.join(local,'agy','bin'),path.join(home,'.local','bin')],
    copilot:[path.join(home,'.local','bin'),path.join(local,'Microsoft','WinGet','Links'),
      path.join(npm,'@github','copilot-win32-'+arch),path.join(npm,'@github','copilot','node_modules','@github','copilot-win32-'+arch)]
  };
  const found={};
  for(const [id,entries] of Object.entries(candidates)){
    for(const dir of [...new Set([...entries,...dirs])]){
      try{
        const file=path.join(dir,executables[id]);
        if(!fs.statSync(file).isFile())continue;
        const real=fs.realpathSync.native(file);
        if(!/^[A-Za-z]:[\\/]/.test(real))continue;
        found[id]=real;break;
      }catch{}
    }
  }
  return {platform:true,desktop:!!packages.desktop||fs.existsSync(path.join(local,'Programs','Claude','Claude.exe'))||
    fs.existsSync(path.join(local,'AnthropicClaude','Claude.exe')),found};
}
function stamp(file){
  const s=fs.statSync(file,{bigint:true});
  return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
}
async function verify(id,file,signal){
  try{
    check(Object.hasOwn(signer,id)&&!!file,'app_missing');
    const before=stamp(file);
    const name=await ps("$s=Get-AuthenticodeSignature -LiteralPath $env:QZ_APP_FILE;"+
      "if ($s.Status -eq 'Valid') { $s.SignerCertificate.GetNameInfo('SimpleName',$false) }",{QZ_APP_FILE:file},25000,signal);
    check(signer[id].includes(name)&&stamp(file)===before,'app_verify',409);
    return before;
  }catch(e){throw e instanceof Issue?e:new Issue('app_verify',409);}
}
async function withFolder(job){
  const root=await fs.promises.mkdtemp(path.join(os.tmpdir(),'qz-agent-'));
  try{return await job(root);}
  finally{
    // Only remove the workbench's own newly created temporary directory.
    if(path.dirname(root)===path.resolve(os.tmpdir())&&/^qz-agent-[A-Za-z0-9]{6}$/.test(path.basename(root))){
      await fs.promises.rm(root,{force:true,recursive:true,maxRetries:5,retryDelay:120}).catch(()=>{});
    }
  }
}
async function loginTerminal(id,file){
  const args={antigravity:'acp --login',copilot:'login'};
  check(Object.hasOwn(args,id),'options');
  // Keep the official prompt in its own visible window. Wait for the CLI's
  // result instead of mistaking success on a browser page for a working CLI.
  const display=apps[id].name+' - Official sign-in';
  const encodedFile=Buffer.from(file,'utf16le').toString('base64');
  const code=[
    "$Host.UI.RawUI.WindowTitle='"+display+"'",
    "$file=[Text.Encoding]::Unicode.GetString([Convert]::FromBase64String('"+encodedFile+"'))",
    "Write-Host 'Complete sign-in in the official browser. Keep this window open.' -ForegroundColor Cyan",
    "Write-Host 'Only enter a code here if the official app asks for one.'",
    '& $file '+args[id],
    '$ok=($LASTEXITCODE -eq 0)',
    "if ($ok) { Write-Host 'CLI SIGN-IN COMPLETE. Return to ModelBridge and check the connection.' -ForegroundColor Green }",
    "else { Write-Host 'CLI SIGN-IN INCOMPLETE. Check the official message above and retry.' -ForegroundColor Yellow }",
    "Read-Host 'Press Enter to close this window' | Out-Null"
  ].join('\r\n');
  const encoded=Buffer.from(code,'utf16le').toString('base64');
  await ps("$wt=Join-Path $env:LOCALAPPDATA 'Microsoft\\WindowsApps\\wt.exe';"+
    "$a=@('-NoLogo','-NoProfile','-EncodedCommand','"+encoded+"');"+
    "if(Test-Path -LiteralPath $wt){$a=@('-w','new','new-tab','--title','\""+display+"\"','--suppressApplicationTitle','-d',('\"'+$env:TEMP+'\"'),'powershell.exe')+$a}"+
    "else{$wt=Join-Path $PSHOME 'powershell.exe'};"+
    "Start-Process -FilePath $wt -ArgumentList $a -WorkingDirectory $env:TEMP -WindowStyle Normal");
}
function authSite(url){
  let u;
  try{u=new URL(url);}catch{throw new Issue('app_login');}
  check(u.origin==='https://auth.openai.com'&&!u.username&&!u.password&&u.pathname.startsWith('/oauth/')&&
    url.length<12000&&!/[\s"\\]/.test(url),'app_login');
  return new Promise((resolve,reject)=>{
    const p=spawn(path.join(SYSTEM,'rundll32.exe'),['url.dll,FileProtocolHandler',u.href],
      {windowsHide:true,detached:true,shell:false,stdio:'ignore',cwd:SYSTEM,env:cleanEnv()});
    p.once('spawn',()=>{p.unref();resolve();});p.once('error',()=>reject(new Issue('app_login')));
  });
}
function fault(value,otherwise='app_protocol'){
  const m=String(value||'').toLowerCase();
  if(/(unauthenticated|not logged in|sign[ -]?in required|authenticat(ion|e) required|login required|not authenticated|invalid_grant|token expired)/.test(m))return new Issue('app_login',401);
  if(/(usage limit|quota|rate.?limit|limit reached|resource.exhausted|too many requests|429)/.test(m))return new Issue('app_quota',429);
  if(/(unavailable model|model not found|unsupported model|model.*not available)/.test(m))return new Issue('app_model',409);
  return new Issue(otherwise,409);
}
function invoke(file,args,root,signal,input='',timeout=30000){
  return new Promise((resolve,reject)=>{
    if(signal?.aborted)return reject(new Issue('cancelled'));
    const p=execFile(file,args,{cwd:root,env:cleanEnv(),signal,timeout,windowsHide:true,shell:false,maxBuffer:2*1024*1024,
      encoding:'utf8'},(err,out,stderr)=>{
      if(signal?.aborted)return reject(new Issue('cancelled'));
      if(err?.killed)return reject(new Issue('timeout'));
      if(err&&typeof err.code!=='number')return reject(new Issue('app_launch'));
      resolve({ok:!err,out,stderr});
    });
    p.stdin?.on('error',()=>{});p.stdin?.end(input);
  });
}

// Read only a version string from a verified executable, never its install
// path, account, update message or other diagnostic output.
async function versionOf(file,root,signal){
  const result=await invoke(file,['--version'],root,signal,'',6500).catch(()=>null);
  if(signal?.aborted)throw new Issue('cancelled');
  const first=result?.ok?result.out.trim().split(/\r?\n/)[0]:'';
  const v=first.match(/(?:^|\s)v?(\d{1,5}\.\d{1,5}\.\d{1,5}(?:\.\d{1,6})?(?:-(?:alpha|beta|rc|preview)(?:[.-]\d{1,6}){0,3})?)(?=$|[\s+(])/i);
  return v?.[1]||null;
}
// JSON lines over one private pipe. Never expose raw RPC errors or stderr to the UI.
function wire(file,args,root,signal,{acp=false,request,notice}={}){
  check(!signal?.aborted,'cancelled');
  const p=spawn(file,args,{cwd:root,env:cleanEnv(),windowsHide:true,shell:false,stdio:['pipe','pipe','pipe']});
  let buffer='',seq=0,ended=false,closed=false;
  const queue=new Map(),endListeners=new Set();
  const done=new Promise(resolve=>p.once('close',()=>{closed=true;resolve();}));
  const finish=err=>{
    if(ended)return;
    ended=true;
    for(const cb of queue.values())cb(null,err);
    for(const fn of endListeners)fn(err);
    queue.clear();endListeners.clear();
    p.stdin.end();
  };
  function write(data){
    if(!ended&&p.stdin.writable)p.stdin.write(JSON.stringify(acp?{jsonrpc:'2.0',...data}:data)+'\n');
  }
  const notify=(method,params)=>write({method,params});
  function rpc(method,params,ms=30000){
    if(ended)return Promise.reject(new Issue('app_closed'));
    return new Promise((resolve,reject)=>{
      const id=++seq;
      const timer=setTimeout(()=>{queue.delete(id);reject(new Issue('timeout'));},ms);
      queue.set(id,(result,error)=>{clearTimeout(timer);queue.delete(id);if(error)reject(error);else resolve(result);});
      write({method,id,params});
    });
  }
  const onEnd=fn=>{if(ended)fn(new Issue('app_closed'));else endListeners.add(fn);};
  function read(m){
    if(!m||typeof m!=='object')return;
    if(m.method&&m.id!=null){
      const fail=()=>write({id:m.id,error:{code:-32601,message:'Request not supported'}});
      Promise.resolve().then(()=>request?.(m.method,m.params||{})).then(result=>{
        if(result===undefined)fail();else write({id:m.id,result});
      }).catch(fail);
    }else if(m.method)notice?.(m.method,m.params||{});
    else if(m.id!=null)queue.get(m.id)?.(m.result,m.error?
      m.error.code===-32000&&acp?new Issue('app_login',401):fault(m.error.message):null);
  }
  p.stderr.resume();
  p.stdout.setEncoding('utf8');
  p.stdout.on('data',data=>{
    if(ended)return;
    try{
      buffer+=data;
      if(buffer.length>8*1024*1024)return finish(new Issue('too_large'));
      let n;
      while((n=buffer.indexOf('\n'))>=0){
        const line=buffer.slice(0,n);buffer=buffer.slice(n+1);
        if(line.trim())read(JSON.parse(line));
      }
    }catch{finish(new Issue('app_protocol'));}
  });
  p.stdin.on('error',()=>finish(new Issue('app_closed')));
  p.on('error',()=>finish(new Issue('app_launch')));
  p.once('close',()=>finish(new Issue('app_closed')));
  const cancel=()=>finish(new Issue('cancelled'));
  signal?.addEventListener('abort',cancel,{once:true});
  async function close(){
    signal?.removeEventListener('abort',cancel);
    finish(new Issue('app_closed'));
    if(closed)return;
    const timer=setTimeout(()=>{if(!closed)p.kill();},1500);
    await done;clearTimeout(timer);
  }
  return {rpc,notify,write,onEnd,close};
}
module.exports={apps,inventory,verify,stamp,cleanEnv,withFolder,loginTerminal,authSite,invoke,wire,fault,versionOf};
