'use strict';
const path=require('node:path');
const {Issue,check}=require('./catalog.cjs');
const io=require('./native.cjs');
const {goodModel,brief,count,clientInfo}=require('./codex.cjs');

function jsonOrNull(s){try{return JSON.parse(s);}catch{return null;}}
function acpAccount(id,newSession,init){
  const meta=newSession?._meta?.antigravity||init?.agentCapabilities?._meta?.antigravity;
  const tier=meta?.tier;
  let plan='',billing='unconfirmed';
  if(id==='antigravity'){
    // Tiers are reported by the signed app. No account identifiers or links
    // from its extension metadata enter a page or measurement.
    const plans={'g1-pro-tier':'Google AI Pro','g1-ultra-tier':'Google AI Ultra','g1-plus-tier':'Google AI Plus',
      'g1-premium-tier':'Google AI Premium','free-tier':'Free'};
    if(tier&&Object.hasOwn(plans,tier.id)){plan=plans[tier.id];billing=plan==='Free'?'free':'subscription';}
    if(/(api[-_ ]?key|vertex|platform|pay.as.you.go)/i.test(String(tier?.id)+' '+String(tier?.name)))throw new Issue('app_billing',409);
  }
  const choices=newSession.configOptions?.find(x=>x.category==='model'||x.id==='model');
  const selectable=newSession.models?.availableModels?.map(x=>x.modelId)||
    choices?.options?.flatMap(x=>x.options?.map(o=>o.value)??[x.value])||[];
  const models=[...new Set(selectable.filter(goodModel))].slice(0,200);
  check(models.length,'app_model',409);
  const current=newSession.models?.currentModelId||choices?.currentValue;
  return {plan,billing,models,defaultModel:models.includes(current)?current:models[0]};
}
function acpReject(p){
  const deny=p.options?.find(o=>o.kind==='reject_once'&&typeof o.optionId==='string');
  return {outcome:deny?{outcome:'selected',optionId:deny.optionId}:{outcome:'cancelled'}};
}
function googleQuota(raw){
  const groups=raw?.command?.data?.groups;
  if(!Array.isArray(groups))return [];
  const result=[];
  for(const g of groups){
    const pool=/claude|gpt/i.test(g?.name)?'Claude / GPT':/gemini/i.test(g?.name)?'Gemini':null;
    if(!pool||!Array.isArray(g.buckets))continue;
    for(const b of g.buckets){
      const fraction=b?.remaining_fraction;
      const minutes=({weekly:10080,'5h':300,daily:1440})[b?.window];
      if(!Number.isInteger(minutes)||!Number.isFinite(fraction)||fraction<0||fraction>1)continue;
      const reset=Date.parse(b.reset_time);
      result.push({pool,minutes,used:Math.round(1000*(1-fraction))/10,exhausted:fraction===0,
        reset:Number.isFinite(reset)&&reset>0&&reset<1e13?reset:null});
    }
  }
  return result.slice(0,8);
}
async function getGoogleQuota(driver,file,root,signal){
  const snapshot=await driver.invoke(file,['usage','--json'],root,signal,'',11000).catch(()=>null);
  if(signal?.aborted)throw new Issue('cancelled');
  return snapshot?.ok?googleQuota(jsonOrNull(snapshot.out)):[];
}
async function acpAgent({id,file,root,signal,job,driver=io}){
  const google=id==='antigravity';
  const args=google?['acp','--stdio','--process-per-session','--sandbox','--disable-telemetry',
    '--include-default-customizations=false','--log-file',path.join(root,'client.log')]:
    ['--acp','--stdio','--sandbox','--no-auto-update','--no-custom-instructions','--disable-client-telemetry',
      '--disable-builtin-mcps','--disable-mcp-server=computer-use','--available-tools=ask_user',
      '--deny-tool=read,write,shell,url,memory','--sync-session=off'];
  let sessionId,text='',firstMs=null,started=0,blocked=false,large=false,changed=false;
  const usage={input:null,output:null};
  const cancel=()=>{if(sessionId)rpc.notify('session/cancel',{sessionId});};
  const request=(method,p)=>{
    if(method==='session/request_permission'){
      blocked=true;
      return acpReject(p);
    }
    // In particular we never provide fs/* or terminal/* methods.
  };
  function notice(method,p){
    if(!sessionId||method!=='session/update'||sessionId!==p.sessionId||!job)return;
    const u=p.update;
    if(u?.sessionUpdate==='current_model_update'&&u.currentModelId&&u.currentModelId!==job.model)changed=true;
    if(!started)return;
    if(u?.sessionUpdate==='agent_message_chunk'&&u.content?.type==='text'&&typeof u.content.text==='string'){
      firstMs??=Date.now()-started;
      if(!large)text+=u.content.text;
      if(!large&&Buffer.byteLength(text)>65536){large=true;cancel();}
    }
  }
  const rpc=driver.wire(file,args,root,signal,{acp:true,request,notice});
  signal?.addEventListener('abort',cancel,{once:true});
  try{
    const init=await rpc.rpc('initialize',{protocolVersion:1,clientInfo,clientCapabilities:{}});
    check(init?.protocolVersion===1,'app_protocol',409);
    const session=await rpc.rpc('session/new',{cwd:root,mcpServers:[]});
    sessionId=session?.sessionId;
    check(typeof sessionId==='string'&&sessionId,'app_protocol');
    const info=acpAccount(id,session,init);
    if(google&&info.billing==='subscription')info.quota=await getGoogleQuota(driver,file,root,signal);
    if(!job)return info;
    job.match(info);
    check(info.models.includes(job.model),'app_model');
    const pool=/^(claude|gpt)/i.test(job.model)?'Claude / GPT':'Gemini';
    check(!info.quota?.some(q=>q.pool===pool&&q.exhausted),'app_quota',429);
    if(session.models?.availableModels){
      if(session.models.currentModelId!==job.model)await rpc.rpc('session/set_model',{sessionId,modelId:job.model});
    }else{
      const m=session.configOptions.find(x=>x.category==='model'||x.id==='model');
      const next=await rpc.rpc('session/set_config_option',{sessionId,configId:m.id,value:job.model});
      check(next?.configOptions?.find(x=>x.id===m.id)?.currentValue===job.model,'app_model');
    }
    if(google){
      const mode=await rpc.rpc('session/set_config_option',{sessionId,configId:'mode',value:'plan'});
      check(mode?.configOptions?.find(m=>m.id==='mode')?.currentValue==='plan','app_isolation',409);
    }
    check(!changed,'app_model',409);
    const prompt='Text task only. Do not use tools, inspect files, open links, or change anything. Reply with the requested answer directly.\n'+brief(job.messages,job.max);
    started=Date.now();
    const result=await rpc.rpc('session/prompt',{sessionId,prompt:[{type:'text',text:prompt}]},240000);
    check(!large,'large',413);
    check(!changed,'app_model',409);
    check(!blocked,'app_tools',403);
    if(result?.stopReason==='cancelled')throw new Issue('cancelled');
    check(result?.stopReason==='end_turn',result?.stopReason==='max_tokens'?'incomplete':'app_failed');
    usage.input=count(result.usage?.inputTokens);
    usage.output=count(result.usage?.outputTokens);
    job.onUsage?.(usage);
    await job.review(text,'handoff');
    return {text,usage,reportedModel:job.model,firstMs,approval:'handoff'};
  }finally{
    signal?.removeEventListener('abort',cancel);
    if(sessionId)await rpc.rpc('session/close',{sessionId},1400).catch(()=>{});
    await rpc.close();
  }
}
module.exports={acpAgent,acpAccount,acpReject,googleQuota};
