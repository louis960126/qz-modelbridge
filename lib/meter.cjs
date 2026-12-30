'use strict';
// One counter per page capability. Neither requests nor responses enter the log.
const {Issue,check}=require('./catalog.cjs');
const codes=new Set(['limit','bad_request','unauthorized','billing','permission','not_found','timeout',
  'large','rate','busy','redirect','upstream','connect','cancelled','empty','too_large','bad_json',
  'blocked','tools','incomplete','no_budget','options','internal','app_stale','app_expired','app_denied',
  'app_login','app_changed','app_closed','app_quota','app_unconfirmed','app_model','app_billing','app_tools',
  'app_verify','app_launch','app_protocol','app_failed','app_isolation','app_missing','app_platform','app_private']);
const counter=()=>({started:0,done:0,truncated:0,failed:0,stopped:0,ms:0,firstMs:0,firstReports:0,
  input:0,output:0,inputReports:0,outputReports:0});
const number=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12?x:null;
function ref(raw,forced){
  const slot=forced??raw?.slot;
  return {slot:typeof slot==='string'&&/^[A-H]$/.test(slot)?slot:'-',
    stamp:typeof raw?.stamp==='string'&&/^[a-f0-9]{16}$/.test(raw.stamp)?raw.stamp:''};
}
function count(totals,record){
  totals[record.state]++;
  if(record.state==='done'){
    totals.ms+=record.ms;
    if(record.firstMs!==null){totals.firstMs+=record.firstMs;totals.firstReports++;}
  }
  for(const key of ['input','output']){
    if(record[key]!==null){totals[key]+=record[key];totals[key+'Reports']++;}
  }
}
function meter(clock=Date.now){
  let seq=0,revision=0,totals=counter(),finished=[],since=clock();
  const running=new Map(),groups=new Map();
  const keyFor=row=>[row.slot,row.stamp,row.provider,row.version].join('|');
  function getGroup(row){
    const k=keyFor(row);
    let g=groups.get(k);
    if(!g){
      if(groups.size>=40){
        const id=[...groups.keys()].find(id=>![...running.values()].some(r=>keyFor(r)===id));
        if(id)groups.delete(id);
      }
      const {slot,stamp,provider,version}=row;
      g={slot,stamp,provider,version,last:null,...counter()};
    }
    groups.delete(k);groups.set(k,g);
    return g;
  }
  async function track(config,request,options,who,call){
    const row={seq:++seq,at:clock(),...ref(who),provider:config.id,version:config.meta.version,
      billing:config.meta.scope==='application'?config.meta.billing:config.meta.scope,
      channel:['team','bridge','team-api'].includes(who?.channel)?who.channel:'lab',
      role:Number.isInteger(who?.role)&&who.role>=1&&who.role<=32?who.role:null,
      stream:request.stream===true,state:'running',ms:null,firstMs:null,input:null,output:null,code:null};
    const group=getGroup(row);
    group.started++;totals.started++;running.set(row.seq,row);revision++;
    function acceptUsage(u) {
      row.input=number(u?.input);row.output=number(u?.output);
    }
    try {
      const value=await call(config,request,{...options,onUsage:acceptUsage,
        ...(options.onReview?{onReview:info=>{row.approval='waiting';revision++;options.onReview(info);}}:{})});
      if(row.approval)row.approval=['codex-tool','manual'].includes(value.approval)?value.approval:'handoff';
      row.state=value.reason==='length'?'truncated':'done';
      row.firstMs=number(value.firstMs);
      row.ms=number(value.ms);
      acceptUsage(value.usage);
      return value;
    } catch(err){
      row.code=err instanceof Issue&&codes.has(err.code)?err.code:'internal';
      if(row.approval)row.approval=row.code==='app_denied'?'denied':row.code==='app_expired'?'expired':'closed';
      row.state=options.signal?.aborted||row.code==='cancelled'?'stopped':
        ['no_budget','incomplete'].includes(row.code)?'truncated':'failed';
      throw err;
    } finally {
      row.ms??=Math.max(0,clock()-row.at);row.ended=clock();
      running.delete(row.seq);count(totals,row);count(group,row);
      group.last=row;
      finished.unshift(row);
      if(finished.length>60)finished.length=60;
      revision++;
    }
  }
  function clear(){
    check(!running.size,'busy',409);
    totals=counter();groups.clear();finished=[];since=clock();revision++;
  }
  function snapshot(){
    return {since,revision,totals:{...totals},groups:[...groups.values()].map(g=>({...g})),
      live:[...running.values()].map(row=>({...row})),recent:[...finished]};
  }
  return {track,snapshot,clear};
}
module.exports={meter,ref};
