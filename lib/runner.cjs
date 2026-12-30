'use strict';
const fs=require('node:fs');
const {CATALOG,configure,input,Issue}=require('./catalog.cjs');
const {generate}=require('./transport.cjs');
const Flow=require('../web/flow.js');

function parseFlags(args){
  const flags={};
  for(let i=0;i<args.length;i++){
    const k=args[i];
    if(Object.hasOwn(flags,k))throw new Issue('args');
    if(['--run','--json','--all-stages','--offline'].includes(k)) flags[k]=true;
    else if(['--task','--flow','--tokens','--parallel'].includes(k)&&args[i+1]&&!args[i+1].startsWith('--'))flags[k]=args[++i];
    else throw new Issue('args');
  }
  if(!flags['--flow']||(!flags['--run']&&flags['--all-stages'])||(flags['--run']&&!flags['--task']))throw new Issue('args');
  if(flags['--tokens']&&!/^[1-9]\d{0,3}$/.test(flags['--tokens']))throw new Issue('limit');
  if(flags['--parallel']&&!/^[1-8]$/.test(flags['--parallel']))throw new Issue('parallel');
  return flags;
}
async function readText(file,max,allowStdin=false){
  const stdin=allowStdin&&file==='-';
  if(!stdin){
    const stat=await fs.promises.stat(file);
    if(!stat.isFile()||stat.size>max)throw new Issue('file');
  }
  const source=stdin?process.stdin:fs.createReadStream(file);
  const chunks=[];
  let bytes=0;
  for await(const piece of source){
    bytes+=piece.length;
    if(bytes>max)throw new Issue('large');
    chunks.push(piece);
  }
  const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
  if(!text.trim()||text.includes('\0'))throw new Issue('file');
  return text;
}
function keyName(id,slot){
  const meta=CATALOG[slot.provider];
  if(!meta.env)return null;
  return 'QZ_'+id+'_'+meta.env+(meta.scope==='local'?'_'+slot.port:'');
}
// Environment variables scoped to both the slot and the destination keep a
// changed flow from picking up a key intended for a different provider or port.
function prepare(text,flags,environment){
  const flow=Flow.load(text,CATALOG);
  const max=flags['--tokens']?Number(flags['--tokens']):flow.settings.max_tokens;
  if(!Number.isInteger(max)||max<16||max>4096)throw new Issue('limit');
  const slots={}, accesses=[];
  for(const [id,slot] of Object.entries(flow.slots)){
    const env=keyName(id,slot), name=CATALOG[slot.provider].name;
    if(flags['--offline']&&environment&&CATALOG[slot.provider].scope==='cloud')throw new Issue('offline');
    const cfg=configure({...slot,consent:slot.provider,key:env&&environment?environment[env]:''},
      {exporting:!environment,list:!environment&&!slot.model});
    slots[id]=cfg;
    accesses.push({id,provider:name,url:cfg.base,version:cfg.meta.version,model:cfg.model||null,key:env,required:cfg.meta.scope==='cloud',
      ...(cfg.meta.eligibility?{eligibility:cfg.meta.eligibility.en,terms:cfg.meta.terms}:{})});
  }
  const stages=Flow.layers(flow.nodes).map(level=>level.map(n=>n.id));
  const concurrency=Flow.parallel(flags['--parallel']?Number(flags['--parallel']):flow.settings.concurrency);
  const plan={connections:accesses,roles:flow.nodes,stages,max_tokens:max,pause:flow.settings.pause,calls:flow.nodes.length,concurrency};
  return {plan,slots};
}
const safe=s=>String(s).replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'');
function summary(plan){
  const lines=['QZ ModelBridge · workflow','At most '+plan.calls+' generation requests · '+plan.max_tokens+' tokens each · concurrency '+plan.concurrency];
  for(const c of plan.connections)lines.push(
    c.id+' · '+c.provider+' · '+c.url+' · '+c.version+' · '+(c.model||'(select a model)'),
    c.key?'    '+c.key+(c.required?' (required)':' (optional)'):'    No API key');
  for(const c of plan.connections)if(c.terms)lines.push('  '+c.id+' · '+c.eligibility+' '+c.terms);
  for(const [i,group] of plan.stages.entries()){
    lines.push('Stage '+(i+1));
    for(const id of group){
      const n=plan.roles.find(r=>r.id===id);
      lines.push('  '+id+' · '+safe(n.name)+' → '+n.slot+' · inputs: task'+(n.parents.length?' + '+n.parents.join(', '):''),
        '    '+safe(n.duty).replaceAll('\n','\n    '));
    }
  }
  if(plan.pause)lines.push('Pauses are enabled. Run in the app to review each stage. --all-stages explicitly skips pauses.');
  lines.push('Check all destinations and instructions. Each role gets the entire task and its selected inputs. Cloud calls may incur charges.');
  return lines.join('\n');
}
function explain(e){
  const messages={
    parallel:'Choose an integer from 1 to 8 for --parallel.',
    args:'Invalid workflow arguments. See --help.',invalid_flow:'Invalid flow. Export a reviewed workflow from the app. 請檢查分工設定，訂閱版與 ComfyUI 節點要在工作台執行。',
    limit:'Use a token limit from 16 to 4096.',model:'Select a valid model for every role.',
    missing_key:'Missing provider key. Run --flow FILE without --run to see the required environment names.',
    key:'Invalid key format.',paused:'This flow requires stage reviews. Use the app, or explicitly pass --all-stages to skip them.',
    large:'Task or assembled input exceeds 64 KiB.',file:'Use a nonempty UTF-8 file within the size limit.',
    messages:'Check the task and role instructions.',offline:'A cloud destination is blocked by --offline.'
  };
  return Object.hasOwn(messages,e.code||e.message)?messages[e.code||e.message]:'Cannot load or run this workflow. Check the files, connections and arguments.';
}
async function run(args,{environment=process.env,log=console.log,warn=console.error,fetcher,read=readText,controller=new AbortController()}={}){
  const stop=()=>controller.abort();
  try{
    const flags=parseFlags(args);
    const text=await read(flags['--flow'],Flow.maxFile);
    const {plan,slots}=prepare(text,flags,flags['--run']?environment:null);
    if(!flags['--run']){
      log(flags['--json']?JSON.stringify(plan,null,2):summary(plan)+'\nNo requests sent. Use --task FILE --run to execute.');
      return 0;
    }
    if(plan.pause&&!flags['--all-stages'])throw new Issue('paused');
    const task=(await read(flags['--task'],65536,true)).trim();
    // Preflight every slot and instruction before the first paid request.
    for(const node of plan.roles)input({messages:[{role:'system',content:node.duty},{role:'user',content:task}],max_tokens:plan.max_tokens});
    const results=new Map();
    process.once('SIGINT',stop);
    for(const c of plan.connections)if(c.terms)warn(c.id+' · '+c.eligibility+' '+c.terms);
    warn('Running '+plan.calls+' roles. Cloud use may incur charges. 將執行 '+plan.calls+' 個角色，雲端服務可能收費。');
    const state=await Flow.execute({
      nodes:plan.roles,task,results,signal:controller.signal,concurrency:plan.concurrency,
      call:(node,messages,signal)=>generate(slots[node.slot],input({messages,max_tokens:plan.max_tokens}),{signal,fetcher}),
      changed:id=>warn(id+' · '+results.get(id).state+(results.get(id).error?' · '+safe(results.get(id).error):''))
    });
    const terminal=plan.roles.filter(n=>!plan.roles.some(r=>r.parents.includes(n.id)));
    if(flags['--json']){
      const roles=plan.roles.map(n=>{
        const r=results.get(n.id);
        return {id:n.id,slot:n.slot,model:slots[n.slot].model,state:r?.state||'stopped',
          reportedModel:r?.reportedModel,error:r?.error,ms:r?.ms,usage:r?.usage,text:r?.text};
      });
      log(JSON.stringify({state,roles,terminal:terminal.map(n=>n.id)},null,2));
    } else if(state==='done'){
      for(const node of terminal){
        if(terminal.length>1)log('['+node.id+'] '+safe(node.name));
        log(safe(results.get(node.id).text));
      }
    } else warn('No complete final answer. Use the interactive app to review or retry individual stages. 尚無完整結果，請回工作台查看或重試。');
    return state==='done'?0:state==='stopped'?130:1;
  }catch(e){warn(explain(e));return 2;}
  finally{process.removeListener('SIGINT',stop);}
}
module.exports={run,parseFlags,keyName,prepare};
