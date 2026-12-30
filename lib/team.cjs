'use strict';
const Flow=require('../web/flow.js');
const {configure,check,input,Issue}=require('./catalog.cjs');
const {generate}=require('./transport.cjs');
const {ref}=require('./meter.cjs');

function prepareTeam(team,{self,offline}){
  check(team && typeof team==='object' && team.pause===false,'team_pause');
  check(Array.isArray(team.nodes)&&!team.nodes.some(n=>n?.slot==='IMG'),'invalid_flow');
  let nodes,concurrency;
  try{nodes=Flow.validate(team.nodes);concurrency=Flow.parallel(team.concurrency);}catch{throw new Issue('invalid_flow');}
  check(nodes.length<=Flow.relayLimit,'team_quota');
  const ends=nodes.filter(n=>!nodes.some(r=>r.parents.includes(n.id)));
  check(ends.length===1,'team_end');
  const configs={},refs={},ids=new Set(nodes.map(n=>n.slot));
  check(team.slots&&typeof team.slots==='object'&&Object.keys(team.slots).length===ids.size,'invalid_flow');
  for(const id of ids){
    check(Object.hasOwn(team.slots,id),'invalid_flow');
    configs[id]=configure(team.slots[id],{self});
    refs[id]=ref(team.slots[id].monitor,id);
    check(!offline||configs[id].meta.scope==='local','offline',403);
  }
  return {nodes,configs,refs,concurrency,terminal:ends[0].id,cloud:Object.values(configs).some(c=>c.meta.scope==='cloud')};
}

function teamRequest(team,request){
  check(request.messages.length===1&&request.messages[0].role==='user','team_input');
  check(request.max>=16,'limit');
  const task=request.messages[0].content;
  for(const node of team.nodes){
    input({messages:[{role:'system',content:node.duty},{role:'user',content:task}],max_tokens:request.max});
  }
  return task;
}
async function teamAnswer(team,request,options){
  const task=teamRequest(team,request);
  const results=new Map(), deadline=AbortSignal.timeout(115000);
  const signal=AbortSignal.any([options.signal,deadline]);
  const state=await Flow.execute({
    nodes:team.nodes,task,results,signal,concurrency:team.concurrency,
    call:(node,messages)=>{
      const final=node.id===team.terminal;
      const req=input({messages,max_tokens:request.max,stream:final&&request.stream});
      const cfg=team.configs[node.slot];
      const opts={...options,signal,onDelta:final?options.onDelta:undefined};
      if(!options.meter)return generate(cfg,req,opts);
      const role=team.nodes.findIndex(n=>n.id===node.id)+1;
      return options.meter.track(cfg,req,opts,{...team.refs[node.slot],channel:'team-api',role},generate);
    }
  });
  if(signal.aborted)throw new Issue(deadline.aborted?'timeout':'cancelled',deadline.aborted?504:499);
  if(state!=='done'){
    const failure=[...results.values()].find(r=>r.state==='failed');
    throw new Issue(failure?.error||'incomplete',502);
  }
  const last=results.get(team.terminal);
  // Intermediate text stays out of the response. Do not imply that the last
  // model's usage accounts for every provider in the workflow.
  return {text:last.text,usage:{input:null,output:null},reason:last.reason};
}
module.exports={prepareTeam,teamAnswer,teamRequest};
