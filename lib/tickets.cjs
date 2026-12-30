'use strict';
const {check}=require('./catalog.cjs');
const {maxParallel}=require('../web/flow.js');
// High-concurrency teams must leave browser connections available for review,
// stop and status. Starts are short POSTs. One page-bound read can wait for
// any of its active jobs. There is no disk queue or background replay.
const valid=id=>typeof id==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
function tickets({fail,lease=120000,interval=3500}){
  const pending=new Map();
  let wake=null,disposed=false;
  function forget(id,cancel=true){
    const slot=pending.get(id);
    if(!slot)return;
    pending.delete(id);clearTimeout(slot.timer);slot.frame=null;
    if(cancel)slot.abort.abort();
    wake?.();
  }
  function renew(id,slot){
    clearTimeout(slot.timer);
    slot.timer=setTimeout(()=>forget(id),lease);
    slot.timer.unref();
  }
  function start(id,abort,run,finished){
    check(!disposed,'closed',409);
    check(valid(id)&&!pending.has(id),'options');
    check(pending.size<maxParallel,'busy',429);
    const slot={abort,frame:null,complete:false};
    pending.set(id,slot);renew(id,slot);
    function notify(frame,complete=false){
      if(pending.get(id)!==slot)return;
      slot.frame=frame;slot.complete=complete;
      wake?.();
    }
    Promise.resolve().then(()=>run(review=>notify({review})))
      .then(done=>notify({done},true),error=>notify(fail(error),true)).finally(finished);
    wake?.();
  }
  async function read(ids,signal){
    check(!disposed,'closed',409);
    check(Array.isArray(ids)&&ids.length>0&&ids.length<=maxParallel&&new Set(ids).size===ids.length&&ids.every(valid),'options');
    if(!ids.some(id=>!pending.has(id)||pending.get(id).frame)&&!signal.aborted){
      check(!wake,'busy',429);
      await new Promise(resolve=>{
        const timer=setTimeout(end,interval);
        function end(){
          clearTimeout(timer);signal.removeEventListener('abort',end);
          wake=null;resolve();
        }
        wake=end;signal.addEventListener('abort',end,{once:true});
      });
    }
    check(!signal.aborted&&!disposed,'cancelled');
    const frames=[];
    for(const ticket of ids){
      const slot=pending.get(ticket);
      if(!slot){frames.push({ticket,error:{code:'closed'}});continue;}
      renew(ticket,slot);
      if(!slot.frame)continue;
      frames.push({ticket,...slot.frame});
      slot.frame=null;
      if(slot.complete)forget(ticket,false);
    }
    return {frames};
  }
  function control(data,signal){
    if(data.action==='read')return read(data.tickets,signal);
    check(data.action==='cancel'&&valid(data.ticket),'options');
    forget(data.ticket);return {ok:true};
  }
  function close(){
    disposed=true;
    for(const id of pending.keys())forget(id);
    wake?.();
  }
  return {start,control,close};
}
module.exports={tickets};
