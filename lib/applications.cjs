'use strict';
const {randomBytes}=require('node:crypto');
const {Issue,check,validate}=require('./catalog.cjs');
const {looksPrivate}=require('../web/flow.js');
const native=require('./native.cjs');
const {codex}=require('./codex.cjs');
const {acpAgent}=require('./agents.cjs');
const {apps}=native;
const runners={codex,antigravity:acpAgent,copilot:acpAgent};
const token=()=>randomBytes(24).toString('hex');
const idle=30*60*1000;
const approvalMs=150000;
const manualMs=15*60*1000;
const manualId='claudeDesktop';
function isApp(id){return typeof id==='string'&&Object.hasOwn(apps,id);}
function broker({driver=native,adapters=runners,now=Date.now,reviewMs=approvalMs}={}){
  const connected=new Map(),pending=new Map(),active=new Map(),checks=new Map();
  const host=new AbortController();
  let snapshot=null;
  const inventory=async(refresh=false)=>{
    if(!snapshot||refresh)snapshot=driver.inventory(host.signal).catch(()=>{snapshot=null;throw new Issue('app_verify');});
    return snapshot;
  };
  function disconnect(id){
    connected.delete(id);
    for(const task of active.values())if(task.id===id)task.abort.abort();
  }
  function close(){
    host.abort();
    for(const a of active.values())a.abort.abort();
    connected.clear();snapshot=null;
  }
  function decision(data){
    const p=pending.get(data.id);
    check(p&&typeof data.allow==='boolean'&&p.until>now(),'app_stale',409);
    if(p.manual&&data.allow){
      check(typeof data.text==='string'&&data.text.trim(),'empty');
      check(Buffer.byteLength(data.text)<=65536,'large',413);
      check(!looksPrivate(data.text),'app_private');
      p.finish(true,null,data.text);
    }else p.finish(data.allow);
    return {ok:true};
  }
  function review(text,kind,opts,signal){
    check(typeof text==='string'&&text.trim(),'empty');
    check(!looksPrivate(text),'app_private');
    check(Buffer.byteLength(text)<=(kind==='manual'?66560:65536),'large',413);
    check(!signal.aborted,'cancelled');
    const manual=kind==='manual',ms=manual?manualMs:reviewMs;
    const id=token(),until=now()+ms;
    return new Promise((resolve,reject)=>{
      let done=false;
      function finish(allow,code='app_denied',reply){
        if(done)return;done=true;
        pending.delete(id);clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        if(allow)resolve(reply);else reject(new Issue(code,403));
      }
      const cancel=()=>finish(false,'cancelled');
      const timer=setTimeout(()=>finish(false,'app_expired'),ms);
      pending.set(id,{finish,until,manual});
      signal.addEventListener('abort',cancel,{once:true});
      try{opts.onReview({id,kind,text,until});}catch{cancel();}
    });
  }
  async function fileFor(id){
    const list=await inventory();
    check(list.platform,'app_platform',409);
    const file=list.found[id];
    check(file,'app_missing',409);
    let mark;
    try{mark=driver.stamp(file);}catch{throw new Issue('app_verify',409);}
    if(checks.get(id)?.file!==file||checks.get(id)?.mark!==mark){
      const signed=await driver.verify(id,file,host.signal);
      check(signed===mark,'app_verify',409);
      checks.set(id,{file,mark});
    }
    return {file,mark};
  }
  async function control(data,signal){
    check(data&&typeof data==='object','options');
    if(data.action==='scan'){
      const list=await inventory(true);
      return {platform:list.platform,desktop:list.desktop,installed:Object.fromEntries(Object.keys(apps).map(id=>[id,!!list.found[id]]))};
    }
    const id=data.provider;
    check(isApp(id)&&id!==manualId,'provider');
    if(data.action==='disconnect'){disconnect(id);return {ok:true};}
    check(['connect','login'].includes(data.action)&&data.consent===id,'consent',403);
    check(![...active.values()].some(a=>a.id===id),'busy',409);
    disconnect(id);
    return run(id,signal,async current=>{
      const {file,mark}=await fileFor(id);
      check(!current.aborted,'cancelled');
      if(data.action==='login'&&id!=='codex'){
        // The native app's own terminal handles credentials and verification codes.
        await driver.loginTerminal(id,file);
        return {external:true};
      }
      const info=await driver.withFolder(async root=>{
        const result=await adapters[id]({id,file,root,signal:current,mode:data.action,driver});
        if(driver.versionOf)result.version=await driver.versionOf(file,root,current);
        return result;
      });
      check(!current.aborted,'cancelled');
      const session=token();
      connected.set(id,{file,mark,session,info,until:now()+idle});
      return {...info,session,until:now()+idle};
    });
  }
  function run(id,signal,action){
    const key=token(),abort=new AbortController();
    const current=AbortSignal.any([host.signal,abort.signal,...(signal?[signal]:[])]);
    check(!current.aborted,'cancelled');
    active.set(key,{id,abort});
    return Promise.resolve().then(()=>action(current)).finally(()=>{abort.abort();active.delete(key);});
  }
  function configure(data){
    const id=data?.provider;
    check(isApp(id)&&data.consent===id,'consent',403);
    check(Object.keys(data).every(k=>['provider','version','model','consent','session','billing','acknowledge'].includes(k))&&
      data.version===apps[id].protocol,'options');
    if(id===manualId){
      check(data.billing==='manual'&&data.model==='desktop-choice'&&!data.session&&!data.acknowledge,'options');
      return {id,model:data.model,meta:{...apps[id],version:apps[id].protocol,billing:'manual'}};
    }
    const a=connected.get(id);
    check(a&&a.session===data.session&&a.until>now(),'app_stale',409);
    check(a.info.billing===data.billing,'app_changed',409);
    if(['unconfirmed','account'].includes(data.billing))check(data.acknowledge===id,'app_unconfirmed',409);
    check(validate(data.model)&&a.info.models.includes(data.model),'app_model',409);
    return {id,model:data.model,meta:{...apps[id],version:apps[id].protocol,billing:a.info.billing},session:a.session};
  }
  async function generate(cfg,request,opts){
    const {id,model}=cfg;
    const start=now();
    check(!request.stream&&typeof opts.onReview==='function','options');
    check(!request.messages.some(m=>looksPrivate(m.content)),'app_private');
    if(id===manualId)return run(id,opts.signal,async signal=>{
      const text=request.messages.map(m=>m.role.toUpperCase()+'\n'+m.content).join('\n\n');
      const reply=await review(text,'manual',opts,signal);
      check(!signal.aborted,'cancelled');
      return {text:reply,approval:'manual',usage:{input:null,output:null},firstMs:null,reason:'stop',ms:Math.max(0,now()-start)};
    });
    const entry=connected.get(id);
    check(entry&&entry.session===cfg.session&&entry.until>start,'app_stale',409);
    return run(id,opts.signal,async signal=>{
      try{
        const {file,mark}=await fileFor(id);
        check(entry.file===file&&entry.mark===mark,'app_changed',409);
        check(!signal.aborted,'cancelled');
        let reviewed=false,released,kind,availability;
        const job={messages:request.messages,max:request.max,model,
          onUsage:opts.onUsage,
          match(info){
            check(!signal.aborted&&entry===connected.get(id),'cancelled');
            check(info.plan===entry.info.plan&&info.billing===entry.info.billing,'app_changed',409);
            check(info.models.includes(model),'app_model',409);
            if(Array.isArray(info.quota))availability={at:now(),windows:info.quota};
          },
          async review(text,type){
            check(!reviewed,'app_stale',409);reviewed=true;
            await review(text,type,opts,signal);
            released=text;kind=type;
          }
        };
        const out=await driver.withFolder(root=>adapters[id]({id,file,root,signal,mode:'run',job,driver}));
        check(!signal.aborted&&entry===connected.get(id),'cancelled');
        check(released&&released===out.text&&kind===out.approval,'app_denied',403);
        entry.until=now()+idle;
        return {text:released,approval:kind,reportedModel:out.reportedModel,usage:out.usage,firstMs:out.firstMs,
          reason:'stop',ms:Math.max(0,now()-start),until:entry.until,...(availability?{availability}:{})};
      }catch(e){
        if(['app_verify','app_login','app_changed','app_billing','app_unconfirmed'].includes(e.code))disconnect(id);
        throw e instanceof Issue?e:new Issue('app_failed',409);
      }
    });
  }
  return {decision,close,control,configure,generate};
}
module.exports={broker,apps,isApp,approvalMs};
