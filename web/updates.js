'use strict';

// Only the public directory, provider revisions and the public-check preference
// are accepted here. User-selected models and authenticated lists stay in RAM.
const Updates=(()=>{
  const week=7*86400000;
  const date=(n,now)=>Number.isSafeInteger(n)&&n>0&&n<=now;
  const version=s=>typeof s==='string'&&/^[a-zA-Z0-9_.·+ -]{1,70}$/.test(s);
  function valid(models) {
    return Array.isArray(models)&&models.length>0&&models.length<=2000&&
      new Set(models).size===models.length&&models.every(s=>typeof s==='string'&&
        /^[a-zA-Z0-9_][\w.:@+/-]{0,190}$/.test(s)&&!s.includes('..')&&!s.includes('//')&&!s.endsWith('/'));
  }
  function create(seed,bundled) {
    const base=Date.parse(bundled.checkedAt);
    const sources=Object.keys(bundled.models);
    const specs=Object.keys(seed);
    const directory={},records={},errors={};
    const validRow=(id,r)=>version(r?.revision)&&seed[id].available.includes(r.active)&&
      Array.isArray(r.available)&&r.available.includes(r.active)&&r.available.every(x=>seed[id].available.includes(x));
    function init(){
      for(const id of sources)directory[id]={models:bundled.models[id],added:[],lost:[]};
      for(const id of specs)records[id]={...seed[id]};
    }
    init();
    let checked=0,weekly=false;
    function load(pref,now=Date.now()) {
      if(typeof pref?.weekly==='boolean')weekly=pref.weekly;
      if(!date(pref?.checked,now)||pref.checked<base)return;
      checked=pref.checked;
      for(const id of specs) {
        const r=pref.records?.[id];
        if(validRow(id,r)&&date(r.at,now)&&r.at>=base)
          records[id]={at:r.at,revision:r.revision,active:r.active,available:[...r.available]};
        if(['changed','unavailable'].includes(pref.errors?.[id]))errors[id]=pref.errors[id];
      }
      for(const id of sources) {
        const d=pref.directory?.[id];
        if(valid(d?.models)&&date(d.at,now)&&d.at>=base) {
          directory[id]={models:d.models,at:d.at,added:valid(d.added)?d.added:[],lost:valid(d.lost)?d.lost:[]};
        }
        if(['changed','unavailable'].includes(d?.error))directory[id].error=d.error;
      }
    }
    function apply(data) {
      if (!Number.isSafeInteger(data?.checked)||data.checked<checked)return;
      checked=data.checked;
      for(const id of specs){
        const r=data.records?.[id];
        if(r?.error||r?.pending||!validRow(id,r)){
          errors[id]=r?.error==='unavailable'?'unavailable':'changed';
          continue;
        }
        records[id]={revision:r.revision,active:r.active,available:[...r.available],at:checked};
        delete errors[id];
      }
      for(const id of sources){
        const before=directory[id], next=data.directory?.[id];
        if(!Object.hasOwn(data.directory||{},id))continue;
        if(next?.error||!valid(next?.models)) {
          before.error=next?.error==='unavailable'?'unavailable':'changed';
          continue;
        }
        const prev=new Set(before.models), current=new Set(next.models);
        const added=next.models.filter(x=>!prev.has(x)), lost=before.models.filter(x=>!current.has(x));
        if(prev.size>=4 && lost.length>prev.size/2){
          before.error='changed';
          continue;
        }
        directory[id]={models:next.models,at:checked,added,lost};
      }
    }
    const due=now=>weekly&&now-Math.max(checked,base)>=week;
    const save=()=>JSON.stringify({weekly,checked,records,directory,errors});
    return {directory,records,errors,load,apply,save,due,get checked(){return checked;},
      get weekly(){return weekly;},set weekly(value){weekly=value===true;}};
  }
  return {create,week};
})();
if(typeof module!=='undefined')module.exports=Updates;
