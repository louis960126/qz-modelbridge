'use strict';
const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const tab=document.querySelector('meta[name=qz-tab]').content;
const html=(tag,txt,cls)=>{
  const node=document.createElement(tag);
  if (txt!=null) node.textContent=txt;
  if (cls) node.className=cls;
  return node;
};
const group=(cls,...nodes)=>{const div=html('div',null,cls);div.append(...nodes);return div;};
const icons={
  film:'M3 8h18v12H3zM3 8l-.8-4 17.6-3 .8 4L3 8M7 3l3 3m3-4 3 3M10 12l5 2.5-5 2.5z',
  chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3',
  image:'M4 4h16v16H4zM4 16l5-5 4 4 2-2 5 5M14 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  pulse:'M2 12h5l3-8 4 16 3-8h5', panel:'M3 4h18v16H3zM11 11h7v6h-7z',
  trace:'M3 4v16h18M6 7h6M6 11h9M13 15h7',clock:'M12 7v5l4 2m-4-11a9 9 0 1 0 .01 0',
  pin:'M9 3h6v2l1 6 3 2v2H5v-2l3-2 1-6zM12 15v6',
  coin:'M4 7a8 3 0 1 0 16 0 8 3 0 1 0-16 0v10a8 3 0 1 0 16 0V7M4 12a8 3 0 1 0 16 0',
  lab:'M3 5h18v14H3z M8 5v14 M11 10l2 2-2 2m4 0h3',
  box:'m12 3 9 5v9l-9 5-9-5V8z M3 8l9 5 9-5m-9 5v9 M8 5l9 5',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  route:'M5 5h6v6H5z M13 13h6v6h-6z M11 8h6v5M5 11v5h8',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  tree:'M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 8v4H5v4m7-4h7v4',
  info:'M12 8v.4M12 11v5m0-13a9 9 0 1 0 .1 0z',
  exit:'M10 4H4v16h6m5-13 5 5-5 5m5-5H9', arrow:'M4 12h16m-6-6 6 6-6 6',
  globe:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18',
  pencil:'M14 6l4 4M4 20l4-1L21 6l-3-3L5 16zM10 20h10',
  paperclip:'M20 12l-8 8a6 6 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8',
  tune:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
  refresh:'M20 11a8 8 0 0 0-14-4L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4l2-2m0 5v-5h-5',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  terminal:'M3 4h18v16H3zM6 9l3 3-3 3m6 0h5',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  copy:'M8 8h13v13H8zM4 16H3V3h13v1',
  key:'M14 14a6 6 0 1 0-4-4l-7 7v4h4v-3h3zM16 7h.1',
  eye:'M2 12q10-16 20 0-10 16-20 0M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  stop:'M5 5h14v14H5z',play:'M6 4l14 8-14 8z',plus:'M4 12h16M12 4v16',
  scan:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M3 12h18',
  chat:'M6 4h12q3 0 3 3v8q0 3-3 3h-7l-6 4v-4q-2 0-2-3V7q0-3 3-3zM7 9h10M7 13h6',
  check:'M4 12l5 5L20 6', close:'M5 5l14 14M19 5 5 19'
};
function icon(name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name]||icons.info);
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.append(path);
  return svg;
}

const button=(txt,cls,click,ic)=>{
  const b=html('button',null,cls);
  if(ic) b.append(icon(ic));
  b.append(txt); b.onclick=click;return b;
};
const select=(list,current,label)=>{
  const box=html('select');
  for(const [id,txt] of list) box.add(new Option(txt,id));
  box.value=current;
  box.setAttribute('aria-label',label);
  return box;
};
const field=(text,child,cls='')=>{
  const f=html('label',null,'field '+cls);
  f.append(html('span',text),child);
  return f;
};
const inp=(value,type='text')=>{
  const e=html('input');
  e.type=type;e.value=value??'';e.autocomplete='off';e.spellcheck=false;
  return e;
};
const tr=(s,obj)=>s.replace(/\{(\w+)\}/g,(_,k)=>String(obj[k]));
const size=s=>new TextEncoder().encode(s).length;
const fmtTime=n=>new Date(n).toLocaleString(lang==='zh'?'zh-TW':'en-US',{hour12:false});
const error=code=>Object.assign(new Error(code),{code});
let lang=location.hash==='#en'?'en':location.hash==='#zh'?'zh':navigator.language.startsWith('zh')?'zh':'en';
let t=LANG[lang],current='lab', providers={},seed={},slots={},responses={},team=[],results=new Map(),selectedRole='n1';
let busy=null,pending=0,activeGuide=0,flowPhase='',toastTimer,versionBusy=false,resetKit=0;
let bridge={enabled:false}, bridgeTimer, kitData=null, kitFile='ask.py',records={},failedSpecs={};
let updates,sources={},autoModels=true,offline=false,publicDate,bridgeVersion=0;
const lifetime=new AbortController();
const ended=()=>lifetime.signal.aborted;
let blockCloud=false;
const guardPref='qz-block-cloud-v1';
const guarded=s=>blockCloud&&scope(s)==='cloud';
const scope=s=>providers[s.provider].scope;
const metaName=id=>id==='compatible'?t.compatible:providers[id].name;
const verName=v=>({responses:'Responses · v1',chat:'Chat Completions',ollama:'Ollama · /api'}[v]||v);
const modelLabel=s=>s.provider==='claudeDesktop'?(lang==='zh'?'桌面版自選':'Choose in Desktop'):s.model||t.unconfigured;
const slotName=(id,s=slots[id])=>id==='IMG'?'ComfyUI':id+' · '+appAccess.name(s.provider)+' / '+modelLabel(s);
const activeIDs=()=>$('compare').checked?['A','B']:['A'];
const ids=()=>Object.keys(slots).sort();
const maxTokens=()=>{
  const n=Number($('tokens').value);
  if(!Number.isInteger(n)||n<16||n>4096) throw error('limit');
  return n;
};
function message(e) {
  return (e.upstream?'HTTP '+e.upstream+' · ':'')+(t.errors[e.code]||t.errors.internal);
}
function toast(text) {
  if(ended())return;
  clearTimeout(toastTimer);
  $('toast').textContent=text;
  toastTimer=setTimeout(()=>$('toast').textContent='',4400);
}
function confirmAction(title,text,connections=[],preview=null) {
  if(ended()||$('confirm').open) return Promise.resolve(false);
  $('confirmTitle').textContent=title;
  const billed=[...new Set(connections.map(id=>slots[id]?.provider))].filter(id=>providers[id]?.eligibility);
  const conditions=billed.map(id=>providers[id].name+' · '+providers[id].eligibility[lang]);
  $('proceed').textContent=billed.length?t.eligible:t.proceed;
  $('confirmDetail').textContent=[...conditions,text].join('\n\n');
  $('confirmDetail').scrollTop=0;$('confirmDetail').tabIndex=0;
  if(preview)$('confirmDetail').before(preview);
  return new Promise(resolve=>{
    $('confirm').onclose=()=>{preview?.remove();$('confirm').onclose=null;resolve($('confirm').returnValue==='yes');};
    $('confirm').returnValue='no';
    $('confirm').showModal();$('confirm').scrollTop=0;$('cancel').focus({preventScroll:true});
  });
}
$('cancel').onclick=()=>$('confirm').close('no');
$('proceed').onclick=()=>$('confirm').close('yes');
async function api(action,data={},signal,onDelta) {
  let r,releaseReview;
  if(ended())throw error('cancelled');
  signal=signal?AbortSignal.any([signal,lifetime.signal]):lifetime.signal;
  try {
    r=await fetch('/ui/'+action,{method:'POST',headers:{'content-type':'application/json','x-qz-tab':tab},
      body:JSON.stringify(data),signal,cache:'no-store',redirect:'error',credentials:'omit'});
    if (r.headers.get('content-type')?.includes('x-ndjson')) {
      const reader=r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer='';
      while(true) {
        const chunk=await reader.read();
        if(signal.aborted)throw error('cancelled');
        if(chunk.done)break;
        const lines=(buffer+chunk.value).split('\n');buffer=lines.pop();
        for (const line of lines) {
          if (!line) continue;
          const frame=JSON.parse(line);
          if(frame.error)throw frame.error;
          if(frame.review)releaseReview=appAccess.enqueue(frame.review,data.monitor,data.config,signal);
          if(frame.delta)onDelta?.(frame.delta);
          if(frame.done)return frame.done;
        }
      }
      throw error('incomplete');
    }
    const result=await r.json();
    if(signal.aborted)throw error('cancelled');
    if(!r.ok||result.error) throw result.error||error('internal');
    return result;
  } catch(e) {
    if(signal?.aborted)throw error('cancelled');
    throw typeof e.code==='string'?e:error('connect');
  }finally{releaseReview?.();}
}
async function copy(value) {
  try { await navigator.clipboard.writeText(value);toast(t.copied); }
  catch { toast(t.failedCopy); }
}
function save(name,content,type='text/plain;charset=utf-8') {
  if(ended())return;
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=html('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function useLocale() {
  t=LANG[lang];
  appAccess.localize();
  studio.localize();
  document.documentElement.lang=lang==='zh'?'zh-Hant':'en';
  all('[data-t]').forEach(n=>n.textContent=t[n.dataset.t]);
  all('nav button').forEach((b,i)=>{b.dataset.short=t.shortNav[i];b.setAttribute('aria-label',t[b.dataset.page]);});
  monitor.localize();
  for(const [id,hint] of Object.entries({prompt:t.promptHint,system:t.systemHint,task:t.promptHint,testPrompt:t.tryHint})) $(id).placeholder=hint;
  $('docHint').textContent=t.fileHelp;
  $('mobileExit').setAttribute('aria-label',t.exit);
  $('profiles').setAttribute('aria-label',t.profiles);$('profiles').title=t.profiles;
  $('reveal').setAttribute('aria-label',t.reveal);
  all('[data-copy]').forEach(b=>b.setAttribute('aria-label',t.copy+' '+b.dataset.copy));
  $('templates').replaceChildren(new Option(t.template,''),...t.tplNames.map((s,i)=>new Option(s,String(i))),...studio.agent.templates().map(([id,s])=>new Option(s,id)));
  $('templates').setAttribute('aria-label',t.template);
  replaceSelect($('teamShape'),[['keep',t.shapeKeep],['merge',t.shapeMerge],['chain',t.shapeChain],['independent',t.shapeIndependent]],$('teamShape').value||'keep');
  replaceSelect($('resultView'),[['all',t.everyRole],['final',t.finalRoles],['issues',t.issuesOnly]],$('resultView').value||'all');
  if(!$('concurrency').options.length){
    for(let n=1;n<=Flow.maxParallel;n++)$('concurrency').add(new Option(String(n),String(n)));
    for(let n=1;n<=Flow.maxRoles;n++)$('roleCount').add(new Option(String(n),String(n)));
    $('concurrency').value=String(Flow.defaultParallel);
  }
  $('teamCompletion').setAttribute('aria-label',t.teamSize);
  t.errors.team_quota=t.relaySize;
  t.errors.cloud_blocked=t.guarded;
  guardView();
  if(offline) {
    document.querySelector('[data-t=tagline]').textContent=t.offlineLabel;
    document.querySelector('[data-t=updateInfo]').textContent=t.errors.offline;
  }
}
function blank(provider) {
  const m=providers[provider];
  const active=records[provider]?.active;
  return {provider,port:m.port,version:m.versions?.includes(active)?active:m.versions?.[0]||m.protocol,key:'',model:'',models:[],when:0,added:0,lost:0,verified:false};
}
function config(s,withKey=true) {
  if(withKey&&scope(s)==='application')return appAccess.configure(s);
  return {provider:s.provider,model:s.model.trim(),version:s.version,port:s.port,...(withKey?{key:s.key.trim(),consent:s.provider}:{})};
}
function valid(s, list=false, exporting=false) {
  if(!s) throw error('provider');
  if(scope(s)==='application')return appAccess.valid(s,exporting);
  if(offline&&!exporting&&scope(s)==='cloud')throw error('offline');
  if(!exporting&&guarded(s))throw error('cloud_blocked');
  if(!exporting && scope(s)==='cloud'&&!s.key.trim()) throw error('missing_key');
  if(!list&&(!/^[a-zA-Z0-9_][\w.:@+/-]{0,190}$/.test(s.model)||s.model.includes('..')||s.model.includes('//')||s.model.endsWith('/')||
    (s.provider==='gemini'&&!/^(?:models\/)?[\w.-]+$/.test(s.model))||
    ids().some(id=>slots[id].key.trim()&&s.model.includes(slots[id].key.trim()))))throw error('model');
  if(scope(s)==='local' && (!Number.isInteger(s.port)||s.port<1024||s.port>65535||Number(location.port)===s.port))throw error('port');
}
function target(s,withModel=true) {
  const meta=providers[s.provider];
  if(scope(s)==='application')return appAccess.source(s.provider)+(withModel?' · '+modelLabel(s):'');
  const base=meta.base ? meta.base.replace(/v1beta$/,s.version) : 'http://127.0.0.1:'+s.port+meta.path;
  return appAccess.name(s.provider)+' · '+base+(withModel?' · '+s.model:'')+' · '+verName(s.version);
}
function dirty(id,credentials=false) {
  if(ended())return;
  const s=slots[id];s.verified=false;
  monitor.changed(id);
  if(credentials) {
    s.models=[]; s.when=0; s.added=0; s.lost=0;
    s.authorized=false;s.note='';s.more=false;
    $('pick-'+id)?.remove();
  }
  delete responses[id];
  for(const n of team.filter(r=>r.slot===id)){Flow.invalidate(team,results,n.id);flowPhase='';}
  if(current==='lab')renderAnswers();
  if(current==='agents'){renderOrg();editRole();renderTeamResults();}
}
function swapProvider(id,provider) {
  slots[id]=blank(provider);
  if(appAccess.app(provider))appAccess.sync(id);
  dirty(id);
  redrawConnections();
}
function paintStatus(id) {
  const s=slots[id];
  const n=$('desc-'+id);
  if (!n)return;
  if(guarded(s)){n.textContent=t.guarded;n.classList.remove('bad');return;}
  if(appAccess.isSlot(id)){
    n.textContent=s.note||appAccess.descriptor(s.provider);
    if(s.model&&s.when&&!s.models.includes(s.model))n.textContent+=' '+t.errors.app_model;
    n.classList.toggle('bad',!!s.note);return;
  }
  n.textContent=s.note || (s.verified?t.verified:s.when ? (s.models.length ? tr(t.loaded,{n:s.models.length}) : t.noModels) :
    (scope(s)==='local'?t.localHelp:t.cloudHelp));
  if (s.more) n.textContent+=' '+t.more;
  if (s.model && s.when && !s.models.includes(s.model) && !s.more) n.textContent+=' '+t.missing;
  if (records[s.provider]&&!records[s.provider].available.includes(s.version)) n.textContent+=' '+t.unlistedVersion;
  n.classList.toggle('bad',!!s.note);
}
const freeSlot=()=>[...'ABCDEFGH'].find(id=>!slots[id]);
async function duplicate(id,dest){
  if(!dest||!slots[id]||busy||pending)return;
  const replace=!!slots[dest];
  if(!await confirmAction(replace?t.copyAToB:t.duplicateSlot,replace?t.copyToBHint:tr(t.copySlotHint,{id:dest})))return;
  const s=slots[id];
  slots[dest]={...blank(s.provider),...config(s,false),key:s.key,models:[...s.models],when:s.when,more:s.more};
  dirty(dest);redrawConnections();
  if(slots[dest].models.length)pickModel(dest);
  else if(updates.directory[s.provider])pickModel(dest,true);
  else $('model-'+dest).focus();
}
function drawConnection(id) {
  const s=slots[id],meta=providers[s.provider];
  const container=html('div',null,'card connection');
  const body=group('connect-row');
  const tag=monitor.editButton(id,'letter');
  const selectProvider=select(Object.keys(providers).map(k=>[k,appAccess.name(k)]),s.provider,t.provider+' '+id);
  selectProvider.title=appAccess.name(s.provider);
  selectProvider.id='provider-'+id;
  selectProvider.onchange=()=>swapProvider(id,selectProvider.value);
  body.append(tag,field(t.provider,selectProvider,'provider'));
  if(meta.port) {
    const port=inp(s.port,'number');port.min=1024;port.max=65535;port.id='port-'+id;
    port.oninput=()=>{
      s.port=Number(port.value);s.key='';dirty(id,true);paintStatus(id);
      if($('key-'+id))$('key-'+id).value='';
      $('models-'+id)?.replaceChildren();
    };
    body.append(field(t.port,port,'port'));
  }
  if(meta.env) {
    const key=inp(s.key,'password');key.maxLength=4096;key.autocomplete='new-password';
    key.disabled=guarded(s);
    key.placeholder=guarded(s)?t.guardOn:scope(s)==='local'?t.optional:t.required;key.id='key-'+id;
    key.oninput=()=>{s.key=key.value;dirty(id,true);paintStatus(id);$('models-'+id).replaceChildren();};
    body.append(field(t.key,key,'key'));
  }
  if(meta.versions) {
    const version=select(meta.versions.map(v=>[v,verName(v)]),s.version,t.inputVersion+' '+id);
    version.id='version-'+id;
    version.onchange=()=>{s.version=version.value;dirty(id,true);redrawConnections();};
    body.append(field(t.inputVersion,version,'version'));
  }
  const application=appAccess.isSlot(id);
  if(application)container.classList.add('native-connection');
  const model=application?select([...(!s.models.includes(s.model)?[[s.model,s.model||t.unconfigured]]:[]),...s.models.map(k=>[k,modelLabel({...s,model:k})])],s.model,t.model+' '+id):inp(s.model);
  model.id='model-'+id;model.placeholder=t.modelHelp;model.maxLength=191;model.title=t.pinHint;
  const models=html('datalist');models.id='models-'+id;
  models.replaceChildren(...s.models.map(key=>new Option(key,key)));
  if(!application)model.setAttribute('list',models.id);
  model.oninput=()=>{s.model=model.value.trim();s.note='';dirty(id);paintStatus(id);};
  const mf=field(t.model,model,'model');
  mf.append(models);
  const load=button(s.loading?t.reading:t.read,'secondary',()=>list(id),'refresh');
  if(application)load.replaceChildren(icon('key'),t.applications);
  load.id='load-'+id;load.disabled=!!s.loading||guarded(s);
  body.append(mf,load);
  const info=html('span',null,'caption');info.id='desc-'+id;
  const footer=group('row note',appAccess.badge(s.provider),info);
  const directory=updates.directory[s.provider];
  if(directory){
    const pick=button(t.publicPick+' ('+directory.models.length+')','text',()=>pickModel(id,true),'book');
    pick.id='public-'+id;footer.append(pick);
  }
  if(s.models.length&&!meta.manual){
    const pick=button(t.pick+' ('+s.models.length+')','text',()=>pickModel(id),'box');
    pick.id='pick-'+id;footer.append(pick);
  }
  if(current==='agents'&&freeSlot()) {
    const dup=button(t.duplicateSlot,'text',()=>duplicate(id,freeSlot()),'copy');
    dup.id='duplicate-'+id;footer.append(dup);
  } else if(current==='lab'&&id==='B'){
    const dup=button(t.copyAToB,'text',()=>duplicate('A','B'),'copy');
    dup.id='copyA';footer.append(dup);
  }
  if(id!=='A'&&id!=='B'&&!team.some(n=>n.slot===id)) footer.append(button(t.removeSlot,'text',()=>{
    delete slots[id];redrawConnections();
  }));
  container.append(body,footer);
  if(meta.eligibility){
    const policy=html('p',meta.eligibility[lang]+' ','caption provider-policy');
    policy.id='policy-'+id;
    policy.append(learnLink(meta.terms,t.providerTerms));
    body.querySelector('input[type=password]')?.setAttribute('aria-describedby',policy.id);
    container.append(policy);
  }
  return container;
}
function redrawConnections() {
  if(ended())return;
  $('connections').replaceChildren();$('slotCards').replaceChildren();
  const onTeam=current==='agents';
  const keys=onTeam?ids():activeIDs();
  const group=onTeam?$('slotCards'):$('connections');
  for(const id of keys) {group.append(drawConnection(id));paintStatus(id);}
  $('addSlot').disabled=ids().length>=8;
  $('slotSummary').textContent=ids().join(' · ');
  monitor.paint();
  if(onTeam){renderOrg();editRole();renderTeamResults();}
  else if(current==='lab')renderAnswers();
}

async function list(id,automatic=false) {
  const s=slots[id];
  if(ended()||!s||s.loading||busy)return;
  if(appAccess.isSlot(id)){if(!automatic)appAccess.openFor(id);return;}
  try {
    valid(s,true);
    if(scope(s)==='cloud' && (!automatic||!s.authorized)) {
      if (!await confirmAction(t.confirmLoad,t.loadWarn+(autoModels?'\n'+t.autoNotice:'')+'\n\n'+target(s,false),[id])) return;
    }
    s.loading=true;s.note='';pending++;lock();
    const snapshot=config(s);
    try {
      const r=await api('models',{config:snapshot});
      if(slots[id]!==s||JSON.stringify(config(s))!==JSON.stringify(snapshot))return;
      const prev=new Set(s.models),now=new Set(r.models);
      s.added=s.when?r.models.filter(m=>!prev.has(m)).length:0;
      s.lost=s.when&&!r.more?s.models.filter(m=>!now.has(m)).length:0;
      s.models=r.models;s.more=r.more;s.when=Date.now();s.authorized=true;
      if(!s.model && s.models.length===1){s.model=s.models[0];dirty(id);}
    } finally {pending--;s.loading=false;lock();}
  } catch(e) {s.note=message(e);toast(s.note);s.attempt=Date.now();}
  if(ended())return;
  if(current==='lab'||current==='agents')redrawConnections();
  if(current==='versions')showVersions();
  else if(!automatic&&s.models.length&&!s.note&&s===slots[id])pickModel(id);
}
function pickModel(id,publicOnly=false) {
  const s=slots[id],box=$('picker'),input=$('filter');
  const catalog=updates.directory[s.provider];
  const models=publicOnly?catalog.models:s.models;
  $('listTitle').textContent=id+' · '+metaName(s.provider)+' · '+(publicOnly?t.publicPick:t.pick);
  $('listNote').textContent=(publicOnly?t.publicChoose:t.listOnly)+' '+t.pinHint;
  input.value='';input.placeholder=t.filter;input.setAttribute('aria-label',t.filter);
  const render=()=>{
    const q=input.value.trim().toLowerCase();
    const matches=models.filter(name=>name.toLowerCase().includes(q));
    const choices=matches.map(name=>{
      const b=button(name,'choice',()=>{
        if(s.model!==name){s.model=name;s.note='';dirty(id);}
        box.close();redrawConnections();$('model-'+id)?.focus();
      },name===s.model?'check':'box');
      b.setAttribute('aria-pressed',String(name===s.model));
      if(publicOnly&&catalog.added.includes(name))b.append(html('span',t.added,'badge local'));
      return b;
    });
    if(!choices.length)choices.push(html('p',t.noModels,'caption'));
    $('choices').replaceChildren(...choices);
  };
  $('closePicker').onclick=()=>box.close();
  box.onclose=()=>{$('choices').replaceChildren();input.value='';input.oninput=null;};
  input.oninput=render;render();box.showModal();input.focus();
}
async function detect() {
  if(busy||pending)return;
  pending++;lock();
  const panel=$('detected');panel.hidden=false;panel.textContent=t.detecting;
  const found=await Promise.all(['ollama','lmstudio'].map(async provider=>{
    const s=blank(provider);
    try {
      const r=await api('models',{config:config(s),detect:true});
      s.models=r.models;s.when=Date.now();s.authorized=true;s.more=r.more;
      if(s.models.length===1)s.model=s.models[0];
    } catch(e){s.note=message(e);}
    return s;
  }));
  pending--;lock();
  if(ended())return;
  panel.replaceChildren(group('row spread',html('p',t.detectedHelp,'caption'),button(t.hide,'text',()=>panel.hidden=true)));
  for(const s of found) {
    const row=group('row detected-one',html('strong',metaName(s.provider)+' · '+s.port),
      html('span',s.note||tr(t.detectedCount,{n:s.models.length}),'caption'));
    for(const id of ['A','B']) {
      const b=button(id==='A'?t.selectA:t.selectB,'secondary',async()=>{
        if((slots[id].key||slots[id].model)&&!await confirmAction(t.detect,t.lessonAsk.replace('A',id)))return;
        if(id==='B')$('compare').checked=true;
        slots[id]={...s};dirty(id);redrawConnections();
        if(s.models.length)pickModel(id);
        else $('model-'+id).focus();
      });
      row.append(b);
    }
    panel.append(row);
  }
}
function lock() {
  if(ended())return;
  const working=!!busy||pending>0;
  $('guardManage').disabled=working;
  if($('appGuard'))$('appGuard').disabled=working;
  $('openApps').disabled=$('manageApps').disabled=working;
  for(const id of ['concurrency','teamShape','roleCount','resizeTeam','distribute'])$(id).disabled=working;
  all('#connections input,#connections select,#connections button,#comparison button,#compare,#detected button,#slotCards input,#slotCards select,#slotCards button,#addSlot,#task,#agentMax,#pause,#resetTeam,#org button,#editor input,#editor button,#editor textarea,#editor select,.team-toolbar button,#templates,#teamResults button,.compose textarea,.compose input,#import,#clear,#lang,nav button,#tour,#nextStep,#enable,#disable,#refreshSpecs,#accountModels button,#lesson button').forEach(n=>{
    if(working){
      if(!n.disabled){n.disabled=true;n.dataset.busy='true';}
    }else if(n.dataset.busy){n.disabled=false;delete n.dataset.busy;}
  });
  $('importTask').disabled=working;
  for(const n of all('nav button')) {
    if(!pending&&(n.dataset.page==='monitor'||n.dataset.page===busy?.type)){
      n.disabled=false;delete n.dataset.busy;
    }
  }
  monitor.workState();
  $('profiles').disabled=working;
  $('send').disabled=pending>0||!!(busy&&busy.type!=='lab');
  $('runTeam').disabled=pending>0||!!(busy&&busy.type!=='agents');
  $('send').replaceChildren(busy?.type==='lab'?t.stop:t.send,icon(busy?.type==='lab'?'stop':'arrow'));
  $('testAPI').disabled=working||!bridge.enabled||!bridge.remaining;
}
function answerCard(id) {
  const s=slots[id],r=responses[id];
  const card=html('div',null,'card answer');
  const title=html('h2');
  title.append(icon('chat'),activeIDs().length>1?t.result+' '+id:t.result);
  const head=group('card-head row spread',title);
  if(r?.text)head.append(button(t.copy,'text',()=>copy(r.text),'copy'));
  if(r?.text&&!r.running&&!r.error&&r.reason!=='length')head.append(studio.transfer(r.text,id));
  card.append(head);
  if(!r) {
    const first=group('first',group('iconbox',icon('route')),html('h3',t.firstTitle));
    if(!$('compare').checked) {
      const isApp=appAccess.isSlot(id);
      const list=isApp?appAccess.steps(s.provider):[t.step1,t.step2,t.step3];
      for (const [i,label] of list.entries())first.append(group('row step',html('b',String(i+1)),html('span',label)));
      first.append(button(t.firstLink,'text',()=>{activeGuide=isApp?7:0;showPage('help');},'book'));
    } else {
      first.replaceChildren(html('strong',slotName(id)),html('p',t.resultWaiting,'caption'));
    }
    card.append(first);
    return card;
  }
  const area=group('area result-body');
  const label=html('span',r.running?t.running:r.error?t.error:r.reason==='length'?t.truncated:t.done,'badge '+(r.error||r.reason==='length'?'warning':'local'));
  area.append(group('row spread',html('strong',slotName(id),'model-label'),label));
  if(r.reportedModel&&r.reportedModel!==s.model)area.append(html('p',t.reported+' · '+r.reportedModel,'caption model-label'));
  if(r.error)area.append(html('p',message(r.error),'warning-message'));
  if(r.approval)area.append(appAccess.approvalActions(r,id));
  if(r.error&&r.text)area.append(html('p',t.partial,'caption'));
  const text=html('pre',r.text||'','answer-text');text.id='reply-'+id;
  area.append(text);
  if(!r.running&&!r.error) {
    const metric=(key,value)=>group('metric',html('span',key),html('strong',value));
    const u=r.usage;
    const usage=u.input==null&&u.output==null?t.notReported:(u.input??'—')+' / '+(u.output??'—');
    area.append(group('metrics',metric(t.time,r.ms+' ms'),metric(t.first,r.firstMs==null?t.na:r.firstMs+' ms'),metric(t.usage,usage)));
  }
  card.append(area);
  return card;
}
function renderAnswers() {
  if(ended())return;
  $('answers').replaceChildren(...activeIDs().map(answerCard));
  const useApp=activeIDs().some(appAccess.isSlot);
  $('appsLink').hidden=offline||useApp;
  $('stream').closest('label').hidden=useApp;
  document.querySelector('label[for=tokens]').textContent=useApp?appAccess.length():t.max;
  $('dest').textContent=useApp?appAccess.workHint():activeIDs().some(id=>scope(slots[id])==='cloud')?t.cloudHint:t.localHint;
  $('pathCard').hidden=useApp||!activeIDs().some(id=>responses[id]?.text&&!responses[id].error&&!responses[id].running);
  $('nextHint').textContent=t.cloudNext;
  $('nextStep').querySelector('span').textContent=t.nextCode;
  lock();
}
async function runLab() {
  if(busy){busy.controller.abort();return;}
  if(pending)return;
  const batch=activeIDs();
  try {
    const max=maxTokens();
    if(!$('prompt').value.trim())throw error('messages');
    const messages=[];
    if($('system').value.trim())messages.push({role:'system',content:$('system').value});
    messages.push({role:'user',content:$('prompt').value});
    if(messages.reduce((n,m)=>n+size(m.content),0)>65536)throw error('large');
    for(const id of batch)valid(slots[id]);
    const useApp=batch.some(appAccess.isSlot);
    if(!await appAccess.mixed(batch))return;
    if((useApp||batch.some(id=>scope(slots[id])==='cloud')) &&
        !await confirmAction(t.confirmSend,(useApp?appAccess.nativeNotice(batch.length):t.sendWarn)+'\n\n'+batch.map(id=>id+' · '+target(slots[id])).join('\n'),batch))return;
    const controller=new AbortController();
    busy={type:'lab',controller};
    for(const id of batch)responses[id]={text:'',running:true};
    renderAnswers();
    await Promise.all(batch.map(async id=>{
      const s=slots[id];
      try {
        const reply=await monitor.generate(id,0,{config:config(s),messages,max_tokens:max,stream:!useApp&&$('stream').checked},controller.signal,delta=>{
          if(ended())return;
          responses[id].text+=delta;
          const box=$('reply-'+id);
          if(box)box.textContent=responses[id].text;
        });
        if(ended())return;
        responses[id]=reply;s.verified=true;
        paintStatus(id);
      } catch(e){ if(ended())return;responses[id].error=e;responses[id].running=false; }
      renderAnswers();
    }));
  }catch(e){toast(message(e));}
  finally{
    busy=null;renderAnswers();
    if(!ended()&&matchMedia('(max-width:870px)').matches&&responses.A)$('answers').scrollIntoView({block:'start'});
  }
}
function clearAnswers() {
  if(Object.keys(responses).length){responses={};renderAnswers();}
}
$('detect').onclick=detect;
$('compare').onchange=()=>{redrawConnections();};
$('send').onclick=runLab;
$('clear').onclick=()=>{$('prompt').value='';clearAnswers();$('prompt').focus();};
$('prompt').oninput=$('system').oninput=clearAnswers;
$('prompt').onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();runLab();}};
$('import').onclick=()=>$('file').click();
$('importTask').onclick=()=>$('taskFile').click();
$('file').onchange=()=>loadText('file','prompt');
$('taskFile').onchange=()=>loadText('taskFile','task');
async function loadText(source,dest) {
  const file=$(source).files[0];$(source).value='';
  if(!file)return;
  try{
    const isTask=dest==='task';
    if(!/\.(txt|md)$/i.test(file.name)||file.size+(isTask?0:size($('system').value))>65536)throw error('large');
    const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
    if(ended())return;
    if(busy||pending||text.includes('\0'))throw error('file');
    if($(dest).value&&!await confirmAction(t.import,isTask?t.importTaskHint:t.uploadHint))return;
    $(dest).value=text;
    if(isTask)clearTeam();else clearAnswers();
    $(dest).focus();
  }catch{toast(t.readFileError);}
}
$('nextStep').onclick=()=>{const id=activeIDs().find(i=>responses[i]?.text&&!responses[i].error);showPage('code',id);};

function fromTemplate(n) {
  return t.presets[n].map(([name,duty,parents],i)=>({
    id:'n'+(i+1),name,duty,slot:'A',parents:parents.map(j=>'n'+(j+1))
  }));
}
const parallelLimit=()=>Flow.parallel(Number($('concurrency').value));
const pendingResize=()=>Number($('roleCount').value)!==team.length||$('teamShape').value!=='keep';
function refreshResize(){
  const staged=pendingResize();
  $('resizeTeam').classList.toggle('primary',staged);
  $('resizeTeam').classList.toggle('secondary',!staged);
  $('resizeTeam').title=staged?t.pendingSize:t.applySize;
}
$('roleCount').onchange=$('teamShape').onchange=refreshResize;
function resetResize(){
  $('roleCount').dataset.count=String(team.length);$('roleCount').value=String(team.length);
  $('teamShape').value='keep';refreshResize();
}
function requireApplied(){
  if(!pendingResize())return true;
  $('resizeTeam').focus();toast(t.pendingSize);return false;
}
function showCapacity(levels){
  const total=team.length;
  const capacity=parallelLimit();
  const peak=Math.max(1,...levels.map(level=>Math.min(capacity,level.filter(r=>r.slot!=='IMG'&&slots[r.slot]?.provider!=='claudeDesktop').length)));
  if($('roleCount').dataset.count!==String(total)){
    resetResize();
  }
  refreshResize();
  const s=tr(t.capacityText,{n:total,stages:levels.length,cap:capacity,peak});
  $('capacityNote').textContent=s+(team.some(studio.agent.tool)?' '+(lang==='zh'?'ComfyUI 節點逐一核准，每個占一個名額。':'Each ComfyUI node takes one place and runs after approval.'):total>Flow.relayLimit?' '+t.relaySize:'');
  const values=team.map(n=>results.get(n.id)?.state);
  const done=values.filter(x=>x==='done').length,active=values.filter(x=>x==='running').length;
  const failed=values.filter(x=>['failed','stopped','truncated','blocked'].includes(x)).length;
  $('teamProgress').hidden=!results.size;
  $('teamCompletion').max=total;$('teamCompletion').value=done;
  $('teamProgressText').textContent=tr(t.progressText,{done,total,active,failed,waiting:total-done-active-failed});
  replaceSelect($('jumpRole'),team.map((n,i)=>[n.id,(i+1)+' · '+(n.name||t.newRole)]),selectedRole);
}
$('concurrency').onchange=()=>{renderOrg();renderTeamResults();};
$('jumpRole').onchange=()=>{
  selectedRole=$('jumpRole').value;renderOrg();editRole();lock();
  if(team.length>8)$('org').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  if(!busy)$('roleName')?.focus({preventScroll:true});
  $('editor').scrollIntoView({block:'center'});
};
$('resizeTeam').onclick=async()=>{
  if(busy||pending)return;
  const count=Number($('roleCount').value),mode=$('teamShape').value;
  const pool=[...new Set(team.map(n=>n.slot).filter(k=>k!=='IMG'))];
  if(mode==='keep'&&count===team.length){$('teamShape').focus();return;}
  try{
    const next=Staffing.plan(count,mode,lang,team,pool);
    const view=next.map((n,i)=>(i+1)+' · '+n.name+' → '+slotName(n.slot)).join('\n');
    if(!await confirmAction(t.applySize,tr(t.resizeWarning,{n:count})+'\n\n'+view)){resetResize();return;}
    team=next;selectedRole=team[0].id;$('teamShape').value='keep';flowPhase='';results.clear();
    refreshTeam();$('jumpRole').focus();
  }catch{toast(t.invalidFlow);}
};
function allocationView(){
  const set=all('#allocationSlots input:checked:not(:disabled)').map(n=>n.value);
  const next=set.length?Staffing.allocate(team,set,$('allocationGroup').value):team;
  const changes=next.flatMap((n,i)=>n.slot===team[i].slot?[]:[{n,prior:team[i].slot}]);
  $('allocationApply').disabled=!changes.length;
  $('allocationState').textContent=set.length?tr(t.allocateNote,{n:changes.length}):t.chooseSlots;
  return {changes,next};
}
$('distribute').onclick=()=>{
  if(pending||busy||!requireApplied())return;
  replaceSelect($('allocationGroup'),[['all',t.everyRole],['first',t.firstRoles],['last',t.finalRoles]],'all');
  $('allocationSlots').replaceChildren(...ids().map(id=>{
    const toggle=inp(id,'checkbox');toggle.id='allocate-'+id;toggle.onchange=allocationView;
    const label=html('label',null,'check');
    const desc=group('allocation-label',html('strong',slotName(id)));
    try{valid(slots[id]);}
    catch(e){toggle.disabled=true;desc.append(html('span',message(e),'caption'));}
    label.append(toggle,desc);return label;
  }));
  allocationView();$('allocation').showModal();$('allocationGroup').focus();
};
$('allocationGroup').onchange=allocationView;
$('allocationClose').onclick=()=>$('allocation').close();
$('allocationApply').onclick=async()=>{
  const {changes,next}=allocationView();
  if(!changes.length||busy||pending)return;
  const diff=changes.map(({n,prior})=>n.name+' · '+prior+' → '+slotName(n.slot)).join('\n');
  $('allocation').close();
  if(!await confirmAction(t.distribute,$('allocationState').textContent+'\n\n'+diff))return;
  for(const {n} of changes)Flow.invalidate(next,results,n.id);
  team=next;flowPhase='';refreshTeam();$('distribute').focus();
};
function clearTeam() {results.clear();flowPhase='';renderTeamResults();renderOrg();if($('editor').querySelector('.node-preview'))editRole();}
function refreshTeam() {
  redrawConnections();
  renderTeamResults();
  lock();
}
let layoutFrame=0;
function queueLines(){
  if(ended())return;
  cancelAnimationFrame(layoutFrame);
  layoutFrame=requestAnimationFrame(drawLines);
}
function drawLines(){
  if(ended())return;
  const org=$('org');
  org.querySelector('.edges')?.remove();org.classList.remove('wired');
  const rect=org.getBoundingClientRect();
  if(team.length>8||rect.width<550||matchMedia('(max-width:700px)').matches)return;
  const positions=new Map();
  for(const [depth,level] of all('#org .branches').entries()){
    const line=level.getBoundingClientRect();
    for(const b of level.children){
      const box=b.getBoundingClientRect();
      if(Math.abs(box.top-line.top)>2)return; // Wrapped stages keep their text handoffs.
      positions.set(b.dataset.role,{x:box.left+box.width/2-rect.left,top:box.top-rect.top,
        bottom:box.bottom-rect.top,width:box.width,depth});
    }
  }
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('class','edges');
  svg.setAttribute('viewBox','0 0 '+rect.width+' '+rect.height);
  const line=(d,active)=>{
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d',d);if(active)path.setAttribute('class','chosen');svg.append(path);
  };
  for(const node of team){
    const target=positions.get(node.id);
    if(!target)continue;
    const inputs=node.parents.map(key=>({...positions.get(key),key})).sort((a,b)=>a.x-b.x);
    inputs.forEach((src,index)=>{
      const x=target.x+(index-(inputs.length-1)/2)*Math.min(48,target.width/(inputs.length+1));
      const y=target.top-5,ax=src.x,ay=src.bottom+3;
      const highlighted=selectedRole===node.id||selectedRole===src.key;
      let d='M'+ax+' '+ay;
      if(src.depth+1===target.depth){
        const mid=(ay+y)/2;
        d+=' C'+ax+' '+(mid+9)+' '+x+' '+(mid-9)+' '+x+' '+y;
      }else {
        const rail=rect.width-11-src.depth*1.5;
        d+=' V'+(ay+12)+' H'+rail+' V'+(y-13)+' H'+x+' V'+y;
      }
      line(d+' M'+(x-3.5)+' '+(y-4)+' L'+x+' '+y+' l3.5 -4',highlighted);
    });
  }
  org.classList.add('wired');org.prepend(svg);
}
const orgObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(queueLines):null;
if(orgObserver)orgObserver.observe($('org'));
else addEventListener('resize',queueLines,{signal:lifetime.signal});
function renderOrg(){
  if(ended())return;
  const org=$('org'),top=org.scrollTop;org.replaceChildren();
  const preview=team.map(n=>({...n,name:n.name.trim()||t.newRole,duty:n.duty.trim()||t.duty}));
  const levels=Flow.layers(preview);
  showCapacity(levels);
  org.classList.toggle('large-org',team.length>8);
  let step=0;
  for (const level of levels) {
    const row=group('level');
    const label=html('span',t.stage+' '+(++step),'stage');row.append(label);
    const cards=group('branches');
    for(const node of level) {
      const b=button('','role-node',()=>{
        selectedRole=node.id;
        $('jumpRole').value=node.id;
        for(const other of all('#org [data-role]'))other.setAttribute('aria-pressed',String(other===b));
        queueLines();editRole();
      });
      b.setAttribute('aria-pressed',String(selectedRole===node.id));b.dataset.role=node.id;
      const state=results.get(node.id)?.state || 'waiting';
      const s=slots[node.slot];
      if(node.slot==='IMG'){
        b.classList.add('media-node');
        b.append(group('row spread',html('b',node.name),html('span',t.phases[state],'phase '+state)),
          group('node-model',monitor.avatar('IMG','mini-avatar'),html('span',node.media.kind==='montage'?(lang==='zh'?'本機':'Local'):'ComfyUI','chip local'),
            html('span',studio.agent.label(node.media.kind),'slot-text')));
        if(state==='running')b.append(studio.agent.progress(node));
      }else b.append(group('row spread',html('b',node.name),html('span',t.phases[state],'phase '+state)),
        group('node-model',monitor.avatar(node.slot,'mini-avatar'),html('span',node.slot,'chip '+scope(s)),
          html('span',appAccess.name(s.provider)+' / '+modelLabel(s),'slot-text')));
      if(node.parents.length)b.append(html('small','↑ '+node.parents.map(id=>preview.find(x=>x.id===id).name).join(' + ')));
      cards.append(b);
    }
    row.append(cards);
    org.append(row);
  }
  if(top&&team.length>8)org.scrollTop=top;
  $('addRole').disabled=$('addComfy').disabled=team.length>=Flow.maxRoles;
  queueLines();
}
function editRole(){
  const n=team.find(x=>x.id===selectedRole);
  if(!n)return;
  const box=$('editor');box.replaceChildren();
  const name=inp(n.name);name.id='roleName';name.maxLength=50;
  const linked=select([...ids().map(id=>[id,slotName(id)]),['IMG',lang==='zh'?'ComfyUI · 本機工具':'ComfyUI · Local tool']],n.slot,t.connect);linked.id='roleSlot';
  const duty=html('textarea');duty.value=n.duty;duty.rows=3;duty.maxLength=4000;duty.id='duty';duty.autocomplete='off';
  function modified(){
    box.querySelector('.node-preview')?.remove();
    Flow.invalidate(team,results,n.id);flowPhase='';renderOrg();renderTeamResults();
  }
  name.oninput=()=>{n.name=name.value;modified();};
  linked.onchange=async()=>{
    if(n.slot==='IMG'&&!await confirmAction(t.connect,lang==='zh'?'改為文字角色會移除這個節點的 ComfyUI 設定。':'Switching to a text role removes this node’s ComfyUI settings.')){
      linked.value='IMG';return;
    }
    if(linked.value==='IMG'&&n.duty.trim()&&!await confirmAction(t.connect,lang==='zh'?'改為 ComfyUI 節點會清除這個文字角色的職責。':'Changing to a ComfyUI node clears this role’s text instructions.')){
      linked.value=n.slot;return;
    }
    const wasTool=n.slot==='IMG';n.slot=linked.value;
    if(n.slot==='IMG'){
      n.media=studio.agent.settings();n.duty=lang==='zh'?'核准後製作並交付。':'Render after approval.';
    }else{delete n.media;if(wasTool)n.duty='';}
    modified();editRole();
  };
  duty.oninput=()=>{n.duty=duty.value;modified();};
  const remove=button(t.removeRole,'text red',()=>{
    if(team.length===1)return;
    Flow.invalidate(team,results,n.id);
    team=team.filter(x=>x.id!==n.id);
    for(const r of team)r.parents=r.parents.filter(id=>id!==n.id);
    selectedRole=team[0].id;flowPhase='';refreshTeam();
  });
  remove.disabled=team.length===1;
  const setup=button(t.chooseForRole,'text',()=>{
    $('teamConnections').open=true;
    $('provider-'+n.slot).focus();$('provider-'+n.slot).scrollIntoView({block:'center'});
  },'tune');
  setup.hidden=n.slot==='IMG';
  box.append(group('role-fields',field(t.roleName,name),field(t.connect,linked),group('row role-actions',setup,remove)));
  if(n.slot==='IMG')studio.agent.editor(box,n,modified);
  else box.append(field(t.duty,duty));
  const first=n.media?.kind==='i2v';
  const options=group('row parents',html('b',first?(lang==='zh'?'首幀與動作提示':'First frame & motion'):t.parents));
  for(const x of team.slice(0,team.indexOf(n))) {
    const l=html('label',null,'check');const c=inp(null,'checkbox');
    c.checked=n.parents.includes(x.id);
    const photo=first&&x.slot==='IMG';
    if(photo&&!c.checked&&!Flow.frameParent({...n,parents:[x.id]},team))c.disabled=true;
    c.onchange=()=>{
      if(photo&&c.checked)n.parents=n.parents.filter(id=>team.find(p=>p.id===id)?.slot!=='IMG');
      n.parents=c.checked?[...n.parents,x.id]:n.parents.filter(p=>p!==x.id);modified();
      if(photo)editRole();
    };
    const suffix=first?(photo?(lang==='zh'?' · 首幀':' · Frame'):(lang==='zh'?' · 動作提示':' · Motion')):'';
    l.append(c,(x.name||t.newRole)+suffix);options.append(l);
  }
  if(!team.indexOf(n))options.append(html('span',t.noParent,'caption'));
  box.append(options);
}
function filterResults(){
  const has=team.filter(n=>results.has(n.id));
  $('resultTools').hidden=!has.length;
  if(!has.length){$('resultView').value='all';$('resultIndex').replaceChildren();return;}
  const nested=new Set(team.flatMap(n=>n.parents)),mode=$('resultView').value;
  const cards=all('#teamResults .role-output');
  let visible=0;
  for(const row of cards){
    const id=row.dataset.result;
    const state=results.get(id)?.state;
    row.hidden=mode==='final'?nested.has(id):mode==='issues'?!['blocked','stopped','failed','truncated'].includes(state):false;
    if(!row.hidden)visible++;
  }
  $('visibleResults').textContent=tr(t.countResults,{n:visible,total:team.length});
  $('saveResults').disabled=!!busy||!Flow.completed(team,results,mode).length;
  replaceSelect($('resultIndex'),[['',t.goResult],...has.map(n=>[n.id,(team.indexOf(n)+1)+' · '+n.name+' · '+t.phases[results.get(n.id).state]])],'');
}
$('resultView').onchange=filterResults;
$('saveResults').onclick=async()=>{
  if(busy||pending)return;
  const mode=$('resultView').value,rows=Flow.completed(team,results,mode);
  if(!rows.length)return;
  let output;
  try{output=Flow.resultText(rows,slots);}
  catch(e){toast(e.message==='private'?t.resultPrivate:t.invalidFlow);return;}
  const list=rows.map(r=>r.position+'. '+r.name).join('\n');
  if(await confirmAction(t.saveResults,tr(t.resultWarning,{n:rows.length})+'\n\n'+list)){
    save('modelbridge-'+(mode==='final'?'final':'results')+'.txt','\uFEFF'+output);
  }
};
$('resultIndex').onchange=()=>{
  const id=$('resultIndex').value;
  if(!id)return;
  $('resultView').value='all';filterResults();
  const card=all('#teamResults .role-output').find(n=>n.dataset.result===id);
  card?.focus({preventScroll:true});card?.scrollIntoView({block:'center'});
};
function billableGroups(nodes){
  const kinds=new Map();
  for(const n of nodes){
    if(n.slot==='IMG'){
      const kind=n.media.kind==='montage'?(lang==='zh'?'本機剪輯':'Local editing'):(lang==='zh'?'ComfyUI 本機工作':'Local ComfyUI job');
      const row=kinds.get(kind)||{kind,count:0,cloud:false};row.count++;kinds.set(kind,row);continue;
    }
    const s=slots[n.slot],kind=appAccess.billing(s.provider);
    const row=kinds.get(kind)||{kind,count:0,cloud:scope(s)==='cloud'};
    row.count++;kinds.set(kind,row);
  }
  return [...kinds.values()].map(row=>({...row,label:tr(t.billingCount,{kind:row.kind,n:row.count})}));
}
function renderTeamResults() {
  if(ended())return;
  const panel=$('teamResults');panel.replaceChildren();
  const count=team.filter(n=>n.slot!=='IMG').length;
  const max=$('agentMax').value;
  const useApp=team.some(n=>appAccess.isSlot(n.slot));
  appAccess.teamNote(useApp);
  if(team.some(studio.agent.tool))$('teamBridge').hidden=true;
  if(!count)$('agentApps').hidden=true;
  document.querySelector('label[for=agentMax] span').textContent=useApp?appAccess.length():t.max;
  $('teamUsage').textContent=useApp?appAccess.workHint():count?tr(t.reqCount,{n:count,limit:max}):
    (lang==='zh'?'只執行本機 ComfyUI，不用文字 API。':'Local ComfyUI only. No text API.');
  document.querySelector('label[for=agentMax]').hidden=!count;
  $('task').placeholder=team.length===1&&team[0].slot==='IMG'&&team[0].media.kind==='cards'
    ?(lang==='zh'?'每行一張文字卡，最多四行，例如\n#1852AC 一起看海\n#17695A 留住夏天':'One title per line, up to four, e.g.\n#1852AC First light\n#17695A Ocean air'):t.promptHint;
  const budget=billableGroups(team);
  $('teamBudget').replaceChildren(html('span',t.assignedBudget,'caption'),...budget.map(g=>html('span',g.label,'badge '+(g.cloud?'warning':'gray'))));
  const issue=flowPhase==='partial'&&team.map(n=>({n,r:results.get(n.id)})).find(x=>x.r?.state==='failed'&&x.r.error);
  $('teamStatus').textContent=issue?issue.n.name+' · '+message({code:issue.r.error}):(t.phases[flowPhase]||'');
  $('runTeam').textContent=busy?.type==='agents'?t.stop:results.size&&team.some(n=>results.get(n.id)?.state!=='done')?t.resume:t.runTeam;
  for (const node of team) {
    const r=results.get(node.id);
    if(!r)continue;
    const title=group('row spread',html('strong',node.name),html('span',t.phases[r.state],'phase '+r.state));
    const card=group('card area role-output',title,html('p',node.slot==='IMG'?studio.agent.tag(node):slotName(node.slot),'caption'));
    card.dataset.result=node.id;card.tabIndex=-1;
    if(r.reportedModel&&r.reportedModel!==slots[node.slot].model)card.append(html('p',t.reported+' · '+r.reportedModel,'caption model-label'));
    if(r.error)card.append(html('p',message({code:r.error}),'warning-message'));
    if(r.approval)card.append(appAccess.approvalActions(r,node.id));
    if(r.text)card.append(html('pre',r.text,'answer-text'));
    const actions=group('row');
    if(r.usage)actions.append(html('span',r.ms+' ms · '+t.usage+' '+(r.usage.input??'—')+' / '+(r.usage.output??'—'),'caption'));
    if(r.text) actions.append(button(t.copy,'text',()=>copy(r.text),'copy'));
    if(node.slot==='IMG')studio.agent.actions(node,r,actions);
    else if(r.state==='done'&&r.text)actions.append(studio.transfer(r.text,node.name));
    if(!busy&&['done','failed','truncated','stopped'].includes(r.state)) {
      actions.append(button(t.retry,'text',async()=>{
        if(!await confirmAction(t.retry,t.retryHint))return;
        await runTeam(node.id);
      },'refresh'));
    }
    card.append(actions);panel.append(card);
  }
  filterResults();
  lock();
}
async function runTeam(rerun) {
  if(busy){busy.controller.abort();return;}
  if(!requireApplied())return;
  let nodes;
  try{nodes=Flow.validate(team);}catch{return toast(t.invalidFlow);}
  const task=$('task').value.trim();
  if(!task)return toast(t.noQuestion);
  const working=new Map(results);
  if(rerun) Flow.invalidate(nodes,working,rerun);
  else if(nodes.every(x=>working.get(x.id)?.state==='done'))working.clear();
  const plan=nodes.filter(r=>working.get(r.id)?.state!=='done');
  for(const node of plan) {
    if(node.slot==='IMG'){
      try{studio.agent.checkNode(node);}catch(e){selectedRole=node.id;renderOrg();editRole();$('editor').scrollIntoView({block:'center'});toast(node.name+' · '+message(e));return;}
      continue;
    }
    try {valid(slots[node.slot]);}
    catch(e){
      $('teamConnections').open=true;
      $('teamConnections').scrollIntoView({block:'start'});
      toast(node.name+' · '+message(e));return;
    }
  }
  const max=team.some(n=>n.slot!=='IMG')?Number($('agentMax').value):1024;
  if(!Number.isInteger(max)||max<16||max>4096)return toast(t.errors.limit);
  const concurrency=parallelLimit();
  const groups=billableGroups(plan),paid=groups.reduce((n,g)=>n+(g.cloud?g.count:0),0);
  const destination=n=>n.slot==='IMG'?studio.agent.tag(n):target(slots[n.slot]);
  const lines=[tr(t.runSummary,{n:plan.length})+' · '+groups.map(x=>x.label).join(' · '),tr(t.parallelHint,{n:concurrency}),
    ...(paid?[tr(t.outputBudget,{n:paid*max})]:[]),'',...plan.map(n=>n.name+' → '+destination(n))];
  const retained=plan.flatMap(n=>{
    const sources=n.parents.filter(id=>working.get(id)?.state==='done').map(id=>nodes.find(x=>x.id===id).name);
    return sources.length?[sources.join(', ')+' → '+n.name+' · '+destination(n)]:[];
  });
  if(retained.length)lines.push('',t.retained,...retained);
  const useApp=plan.some(n=>appAccess.isSlot(n.slot));
  const textPlan=plan.filter(n=>n.slot!=='IMG').map(n=>n.slot);
  if(plan.some(studio.agent.tool))lines.push('',studio.agent.notice());
  if(!await appAccess.mixed([...textPlan,...nodes.map(n=>n.slot).filter(appAccess.isSlot)]))return;
  const notice=!textPlan.length?'':(useApp?appAccess.nativeNotice(textPlan.length):tr(t.teamNotice,{n:textPlan.length,limit:max}))+'\n\n';
  if(!await confirmAction(t.teamConfirm,notice+lines.join('\n'),textPlan))return;
  const controller=new AbortController();
  busy={type:'agents',controller};results=working;flowPhase='running';$('resultView').value='all';
  $('editor').querySelector('.node-preview')?.remove();
  const changed=()=>{renderOrg();renderTeamResults();};
  try {
    if(plan.some(studio.agent.tool)){
      changed();
      try{await studio.agent.preflight(plan,controller.signal);}
      catch(e){
        flowPhase=controller.signal.aborted?'stopped':'partial';
        if(e.role&&!controller.signal.aborted){
          results.set(e.role,{state:'failed',error:e.code});
          selectedRole=e.role;editRole();
        }
        toast(message(e));return;
      }
    }
    flowPhase=await Flow.execute({
      nodes,task,results,signal:controller.signal,pause:$('pause').checked,changed,concurrency,
      manual:n=>slots[n.slot]?.provider==='claudeDesktop',
      mediaCall:studio.agent.run,
      call:(n,messages,signal)=>monitor.generate(n.slot,nodes.findIndex(x=>x.id===n.id)+1,
        {config:config(slots[n.slot]),messages,max_tokens:max,stream:false},signal)
    });
  }catch{flowPhase='partial';}
  finally{busy=null;changed();if(current==='agents'&&team.find(n=>n.id===selectedRole)?.slot==='IMG')editRole();lock();}
}
$('runTeam').onclick=()=>runTeam();
$('resetTeam').onclick=clearTeam;
$('task').oninput=()=>{if(results.size)clearTeam();};
$('agentMax').oninput=()=>{clearTeam();};
$('templates').onchange=async e=>{
  const n=e.target.value;e.target.value='';
  if(n===''||!await confirmAction(t.template,t.templateReplace))return;
  const media=n.startsWith('comfy-');
  team=media?studio.agent.preset(n):fromTemplate(Number(n));
  if(n==='3')team.push(studio.agent.make('n4',[team.at(-1).id],'palette'));
  selectedRole=media?team.at(-1).id:'n1';results.clear();flowPhase='';resetResize();refreshTeam();
  if(media){$('teamConnections').open=team.some(n=>n.slot!=='IMG');$('editor').scrollIntoView({block:'center'});}
};
function appendTool(parent,kind='cards'){
  if(team.length>=Flow.maxRoles||busy||pending)return;
  const id=Array.from({length:Flow.maxRoles},(_,i)=>'n'+(i+1)).find(key=>!team.some(n=>n.id===key));
  const next=studio.agent.make(id,[parent.id],kind);
  if(kind==='i2v'){
    next.media.port=parent.media.port;
    const {width,height}=studio.agent.frameSize(parent)||parent.media;
    if(width&&height){
      const [w,h]=ImageFlow.bestSize(width,height);
      Object.assign(next.media,{width:w,height:h});
    }
  }
  team.push(next);
  selectedRole=id;flowPhase='';refreshTeam();
  $('mediaKind').focus({preventScroll:true});$('editor').scrollIntoView({block:'center'});
}
$('addComfy').onclick=()=>appendTool(team.find(x=>x.id===selectedRole)||team.at(-1));
$('addRole').onclick=()=>{
  if(team.length>=Flow.maxRoles)return;
  const last=team.at(-1);
  const id=Array.from({length:Flow.maxRoles},(_,i)=>'n'+(i+1)).find(key=>!team.some(n=>n.id===key));
  team.push({id,name:t.newRole+' '+(team.length+1),duty:'',slot:'A',parents:[last.id]});
  selectedRole=id;flowPhase='';refreshTeam();$('roleName').select();
};
$('addSlot').onclick=()=>{
  const first=freeSlot();
  if(!first)return;
  slots[first]=blank('ollama');refreshTeam();$('provider-'+first).focus();
};
$('saveFlow').onclick=async()=>{
  if(!requireApplied())return;
  try{
    const text=Flow.save(team,slots,{max_tokens:Number($('agentMax').value),pause:$('pause').checked,concurrency:parallelLimit()});
    Flow.load(text,providers,{interactive:true});
    const extra=team.some(studio.agent.tool)?(lang==='zh'?'\n\n也會存入本機連接埠、模型檔名及匯入圖片流程裡的提示詞。分享前請確認內容。':'\n\nIncludes local ports, model filenames and prompts in imported image graphs. Inspect before sharing.'):'';
    if(await confirmAction(t.saveFlow,t.flowSafe+extra))save('modelbridge-flow.json',text,'application/json');
  }catch(e){toast(e.message==='private'?t.flowPrivate:t.invalidFlow);}
};
async function replaceConnections(restored){
  if(bridge.enabled){await api('disable');adoptBridge({enabled:false});}
  slots={A:blank('ollama'),B:blank('lmstudio')};
  for(const [id,s] of Object.entries(restored.slots))slots[id]={...blank(s.provider),...s};
  for(const id of ids().filter(appAccess.isSlot))appAccess.sync(id);
  for(const node of restored.nodes||team)if(node.slot!=='IMG'&&!slots[node.slot])slots[node.slot]=blank('ollama');
  results.clear();responses={};flowPhase='';
  $('task').value='';$('system').value='';$('prompt').value='';
  $('detected').replaceChildren();$('detected').hidden=true;
  $('answers').replaceChildren();$('teamResults').replaceChildren();
  $('snippet').textContent='';kitData=null;resetKit++;
}
function guardView(){
  $('guardBanner').hidden=!blockCloud||offline;
  $('guardSettings').hidden=offline;
  $('guardSettings').classList.toggle('enabled',blockCloud);
  $('guardStatus').textContent=blockCloud?t.guardOn:t.guardOff;
  $('guardToggle').textContent=blockCloud?t.guardAllow:t.guardBlock;
}
function clearCloud(){
  for(const id of ids()){
    const s=slots[id];if(scope(s)!=='cloud')continue;
    s.key='';s.models=[];s.when=s.lost=s.added=s.attempt=0;
    s.note='';s.authorized=s.more=s.verified=false;
    monitor.changed(id);
    if($('key-'+id))$('key-'+id).value='';
    $('models-'+id)?.replaceChildren();
  }
}
async function changeGuard(){
  if(offline||pending||busy||ended())return;
  const block=!blockCloud;
  const fromProfile=$('profileModal').open;
  if(fromProfile)$('profileModal').close();
  const ok=await confirmAction(block?t.guardBlock:t.guardAllow,(block?t.guardNotice:t.guardUnlock)+'\n\n'+t.guardLimit);
  if(!ok){if(fromProfile&&!ended())$('profiles').click();return;}
  pending++;lock();
  try{
    const state=await api('guard',{blocked:block,confirm:true});
    blockCloud=state.blocked;
    if(state.stopped)adoptBridge({enabled:false});
    if(blockCloud)clearCloud();
    try{
      if(blockCloud)sessionStorage.setItem(guardPref,'1');
      else sessionStorage.removeItem(guardPref);
    }catch{toast(t.guardStorage);}
    guardView();
  }catch(e){toast(message(e));}
  finally{
    pending--;
    if(!ended()){
      lock();monitor.paint();
      if(current==='lab'||current==='agents')redrawConnections();
      else if(current==='applications')appAccess.show();
      else if(current==='versions')showVersions();
      else if(current==='relay')renderBridge();
      else if(current==='code')renderKitSources();
      if(fromProfile)$('profiles').click();
    }
  }
}
$('guardToggle').onclick=changeGuard;
$('guardManage').onclick=()=>$('profiles').click();
$('profiles').onclick=()=>{
  if(busy||pending)return;
  $('profileList').replaceChildren(...ids().map(id=>group('profileItem',html('strong',slotName(id)),html('small',verName(slots[id].version)))));
  $('profileModal').showModal();$('closeProfile').focus();
};
$('closeProfile').onclick=()=>$('profileModal').close();
$('saveProfile').onclick=()=>{
  try{
    const text=Flow.saveProfile(slots,{compare:$('compare').checked,stream:$('stream').checked,max_tokens:maxTokens()});
    Flow.loadProfile(text,providers);
    $('profileModal').close();
    save('modelbridge-connections.json',text,'application/json');
  }catch(e){$('profileModal').close();toast(e.message==='private'?t.flowPrivate:t.badProfile);}
};
$('loadProfile').onclick=()=>$('profileFile').click();
$('profileFile').onchange=async()=>{
  const file=$('profileFile').files[0];$('profileFile').value='';
  if(!file)return;
  $('profileModal').close();
  try{
    if(file.size>32768)throw error('large');
    const r=Flow.loadProfile(await file.text(),providers);
    const list=Object.entries(r.slots).map(([id,s])=>slotName(id,s)+' · '+verName(s.version)+(s.port?' · '+s.port:''));
    if(busy||pending||!await confirmAction(t.loadProfile,t.replaceProfile+'\n\n'+list.join('\n')))return;
    await replaceConnections(r);
    $('compare').checked=r.settings.compare;$('stream').checked=r.settings.stream;
    $('tokens').value=String(r.settings.max_tokens);
    showPage('lab');toast(t.checkProfile);
  }catch{toast(t.badProfile);}
};
$('importFlow').onclick=()=>$('flowFile').click();
$('flowFile').onchange=async()=>{
  const f=$('flowFile').files[0];$('flowFile').value='';
  if(!f)return;
  try{
    if(f.size>Flow.maxFile)throw error('large');
    const restored=Flow.load(await f.text(),providers,{interactive:true});
    if(busy||pending||!await confirmAction(t.openFlow,t.flowReplace+'\n'+t.importClear))return;
    await replaceConnections(restored);team=restored.nodes;
    $('agentMax').value=String(restored.settings.max_tokens);$('pause').checked=restored.settings.pause;
    $('concurrency').value=String(Flow.parallel(restored.settings.concurrency));
    selectedRole=team[0].id;resetResize();
    $('task').value='';$('teamConnections').open=true;refreshTeam();toast(t.checkFlow);
  }catch{toast(t.invalidFlow);}
};

function replaceSelect(box,entries,wanted) {
  box.replaceChildren(...entries.map(([v,label])=>new Option(label,v)));
  if(entries.some(x=>x[0]===wanted))box.value=wanted;
}
function renderBridge(preselect) {
  const active=bridge.enabled;
  const teamGuarded=team.some(n=>n.slot==='IMG'||guarded(slots[n.slot]));
  const choices=ids().filter(id=>!appAccess.isSlot(id)).map(id=>[id,slotName(id)]);
  if(team.length<=Flow.relayLimit&&!team.some(n=>n.slot==='IMG'||appAccess.isSlot(n.slot)))choices.push(['team',t.teamSource+' · qz-team']);
  replaceSelect($('bridgeFrom'),choices,preselect||$('bridgeFrom').value||'A');
  const teamMode=(active?bridge.provider:$('bridgeFrom').value)==='team';
  const selection=slots[$('bridgeFrom').value];
  const locked=!active&&(teamMode?teamGuarded:!!selection&&guarded(selection));
  const count=active?bridge.calls:team.length;
  $('routeAlias').textContent=teamMode?'qz-team':'qz-bridge';
  document.querySelector('[data-t=cap]').textContent=teamMode?tr(t.teamQuota,{n:count,rounds:Math.floor(20/count)}):t.cap;
  $('bridgeFrom').disabled=active;
  $('bridgeFrom').hidden=!!active;
  document.querySelector('[for=bridgeFrom]').hidden=!!active;
  $('enable').hidden=!!active;
  $('enable').disabled=!!bridge.busy||!choices.length||locked;
  $('disable').hidden=!active;
  $('liveRelay').hidden=!active;
  $('relayDot').hidden=!active;
  $('target').textContent=teamMode?tr(t.teamTarget,{n:count}):active?appAccess.name(bridge.provider)+' / '+bridge.model:choices.length?slotName($('bridgeFrom').value):t.errors.app_proxy;
  $('bridgeDescription').textContent=active?t.liveDesc:(teamMode?t.teamRoute:t.relayDesc)+(ids().some(appAccess.isSlot)?' '+appAccess.safeHint():'')+(team.length>Flow.relayLimit?' '+t.relaySize:'');
  if(locked)$('bridgeDescription').textContent=t.guarded+' '+$('bridgeDescription').textContent;
  $('relayState').textContent=active?(bridge.remaining?t.relayOn:t.exhausted):bridge.busy?t.relayBusy:t.relayOff;
  $('relayState').className='badge '+(active&&bridge.remaining?'local':'gray');
  $('secret').type='password';
  $('secret').value=active?(bridge.secret||''):'';
  $('base').value=active?bridge.base:'';
  $('alias').value=active?bridge.alias:'';
  $('testAPI').disabled=!active||!bridge.remaining||!!busy;
  $('remaining').textContent=active?tr(teamMode?t.teamRemaining:t.remaining,{n:bridge.remaining,time:fmtTime(bridge.until),max:bridge.max}):'';
  if(!active){$('testResponse').textContent='';$('testPrompt').value='';}
}
function adoptBridge(state) {
  if(ended())return;
  bridgeVersion++;
  const wasActive=bridge.enabled;
  bridge=state.enabled?{...state,secret:state.secret||bridge.secret}:{enabled:false,busy:state.busy};
  clearTimeout(bridgeTimer);
  if(bridge.enabled)bridgeTimer=setTimeout(()=>{adoptBridge({enabled:false});toast(t.expired);},Math.max(0,bridge.until-Date.now()));
  if(wasActive&&!bridge.enabled){
    if(current==='code'&&$('kitFrom').value==='bridge')renderKitSources();
    if(current==='relay')$('testResponse').textContent='';
  }
  renderBridge();
  monitor.refresh();
}
async function updateBridge() {
  const epoch=bridgeVersion;
  try{
    const state=await api('status');
    if(epoch===bridgeVersion)adoptBridge(state);
  }catch(e){toast(message(e));}
}
$('reloadStatus').onclick=updateBridge;
$('bridgeFrom').onchange=()=>renderBridge();
$('teamBridge').onclick=()=>{
  if(!requireApplied())return;
  if(team.some(studio.agent.tool))return toast(t.errors.media_interactive);
  if(team.length>Flow.relayLimit)return toast(t.relaySize);
  showPage('relay','team');
};
$('enable').onclick=async()=>{
  try{
    const chosen=$('bridgeFrom').value;
    const options={confirm:true};
    let notice;
    if(chosen==='team'){
      if(team.some(studio.agent.tool))throw error('media_interactive');
      let nodes;
      try{nodes=Flow.validate(team);}catch{throw error('invalid_flow');}
      if($('pause').checked)throw error('team_pause');
      if(nodes.filter(n=>!nodes.some(r=>r.parents.includes(n.id))).length!==1)throw error('team_end');
      const configs={};
      for(const node of nodes){
        const s=slots[node.slot];
        try{valid(s);}catch(e){toast(node.name+' · '+message(e));return;}
        configs[node.slot]={...config(s),monitor:monitor.ref(node.slot)};
      }
      options.team={nodes,slots:configs,pause:false,concurrency:parallelLimit()};
      options.max_tokens=Number($('agentMax').value);
      if(!Number.isInteger(options.max_tokens)||options.max_tokens<16||options.max_tokens>4096)throw error('limit');
      notice=t.teamRelayWarn+'\n'+tr(t.teamQuota,{n:nodes.length,rounds:Math.floor(20/nodes.length)})+'\n'+tr(t.parallelHint,{n:options.team.concurrency})+'\n\n'+
        nodes.map(n=>n.name+' → '+target(slots[n.slot])).join('\n');
    } else {
      const s=slots[chosen];valid(s);
      options.config=config(s);options.monitor=monitor.ref(chosen);options.max_tokens=maxTokens();
      notice=t.relayWarn+'\n\n'+target(s);
    }
    if(!await confirmAction(t.confirmRelay,notice+'\n'+t.max+' · '+options.max_tokens,chosen==='team'?Object.keys(options.team.slots):[chosen]))return;
    $('enable').disabled=true;
    const state=await api('enable',options);
    adoptBridge(state);
  }catch(e){toast(message(e));if(!ended())$('enable').disabled=false;}
};
$('disable').onclick=async()=>{
  try{await api('disable');adoptBridge({enabled:false});}catch(e){toast(message(e));}
};
$('reveal').onclick=()=>$('secret').type=$('secret').type==='password'?'text':'password';
all('[data-copy]').forEach(b=>b.onclick=()=>copy($(b.dataset.copy).value));
$('testAPI').onclick=async()=>{
  const question=$('testPrompt').value;
  if(!question.trim())return toast(t.errors.messages);
  if(!bridge.enabled||!bridge.remaining)return toast(t.expired);
  if(bridge.provider==='team'){
    if(!await confirmAction(t.confirmSend,t.teamTest))return;
  }else if(bridge.cloud&&!await confirmAction(t.confirmSend,t.sendWarn+'\n\n'+metaName(bridge.provider)+' / '+bridge.model))return;
  $('testAPI').disabled=true;
  $('testResponse').textContent=t.running;
  const snapshot=bridge.secret;
  try{
    const r=await fetch('/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',
      authorization:'Bearer '+snapshot},credentials:'omit',redirect:'error',signal:lifetime.signal,
      body:JSON.stringify({model:bridge.alias,messages:[{role:'user',content:question}],stream:false})});
    const data=await r.json();
    if(!r.ok)throw data.error;
    if(snapshot===bridge.secret)$('testResponse').textContent='HTTP '+r.status+' · '+data.choices[0].finish_reason+'\n'+data.choices[0].message.content;
  }catch(e){if(snapshot===bridge.secret)$('testResponse').textContent=message(e);}
  finally{await updateBridge();}
};
$('bridgeCode').onclick=()=>showPage('code','bridge');

function command(s) {
  const b=button('','command',()=>copy(s));
  b.append(html('code',s),icon('copy'));b.title=t.copyCommand;return b;
}
function showSource() {
  if(!kitData)return;
  const py=kitFile==='ask.py';
  all('[data-file]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.file===kitFile)));
  $('snippet').textContent=kitData.files[kitFile];$('snippet').scrollTop=0;
  const guide=$('runGuide');
  const isBridge=$('kitFrom').value==='bridge';
  guide.replaceChildren(html('strong',kitData.name+' · '+kitData.model),html('code',kitData.url,'url'),
    html('p',isBridge?t.kitLive:t.kitDirect,'caption'),
    html('h3','1. '+t.kitRuntime),html('p',tr(t.kitRuntimeText,{runtime:py?'Python 3.10+':'Node.js 22+'})),
    html('h3','2. '+t.kitKey));
  if(kitData.env) {
    if(!kitData.required)guide.append(html('p',t.kitEnvOpt));
    guide.append(html('p',t.kitEnv),command("$name = '"+kitData.env+"'\n$secret = Read-Host 'API key' -AsSecureString\n[Environment]::SetEnvironmentVariable($name, [System.Net.NetworkCredential]::new('', $secret).Password, 'Process')"));
  } else guide.append(html('p',t.kitNoKey));
  const prefix=py?'python ask.py':'node ask.mjs';
  guide.append(html('h3','3. '+t.kitRun),html('p',t.kitRunText),command(prefix+' "Hello"'),command(prefix+' --file question.txt'));
}
function renderKitSources(wanted) {
  const choices=ids().filter(id=>!appAccess.isSlot(id)).map(id=>[id,t.direct+' · '+slotName(id)]);
  if(bridge.enabled&&bridge.remaining)choices.push(['bridge',t.bridge+' · '+bridge.model]);
  replaceSelect($('kitFrom'),choices,wanted||$('kitFrom').value);
  buildKit();
}
async function buildKit() {
  const tag=++resetKit;
  kitData=null;
  $('kitPanel').hidden=true;$('noKit').hidden=false;
  $('snippet').textContent='';$('whyKit').textContent=t.kitWait;
  $('downloadZip').disabled=true;
  const id=$('kitFrom').value;
  try{
    if(!id)throw error('app_proxy');
    const mode=id==='bridge';
    if(!mode)valid(slots[id],false,true);
    const result=await api('kit',mode?{bridge:true}:{config:config(slots[id],false),max_tokens:maxTokens()});
    if(tag!==resetKit)return;
    kitData=result;$('kitPanel').hidden=false;$('noKit').hidden=true;
    $('downloadZip').disabled=false;showSource();
  }catch(e){
    if(tag!==resetKit)return;
    $('whyKit').textContent=e.code==='model'?t.codeHelp:message(e);
    $('fixKit').textContent=id==='bridge'?t.chooseAPI:t.chooseLab;
    $('fixKit').onclick=()=>showPage(id==='bridge'?'relay':id==='A'||id==='B'?'lab':'agents');
  }
}
$('kitFrom').onchange=buildKit;
$('downloadZip').onclick=()=>{if(kitData)save('modelbridge-starter.zip',Uint8Array.from(atob(kitData.archive),c=>c.charCodeAt(0)),'application/zip');};
$('copyCode').onclick=()=>copy($('snippet').textContent);
$('saveCode').onclick=()=>save(kitFile,$('snippet').textContent);
all('[data-file]').forEach(b=>b.onclick=()=>{kitFile=b.dataset.file;showSource();});

function readPrefs() {
  try {updates.load(JSON.parse(localStorage.getItem('qz-specs-v2')||'{}'));}
  catch {toast(t.updateStorage);}
}
function writePrefs() {
  try{localStorage.setItem('qz-specs-v2',updates.save());}
  catch{toast(t.updateStorage);}
}
async function refreshSpecs() {
  if(versionBusy)return;
  versionBusy=true;
  if(current==='versions')showVersions();
  try{
    const data=await api('specs',{publicOnly:true});
    updates.apply(data);
    writePrefs();
    for(const id of ids()){
      const node=$('public-'+id),entry=updates.directory[slots[id].provider];
      if(node&&entry)node.replaceChildren(icon('book'),t.publicPick+' ('+entry.models.length+')');
    }
  }catch(e){toast(message(e));}
  finally{versionBusy=false;if(current==='versions')showVersions();}
}
async function onUse() {
  if(ended())return;
  const now=Date.now();
  if(!offline&&updates.due(now))refreshSpecs();
  if(busy||pending||!autoModels||$('confirm').open||$('picker').open||$('profileModal').open)return;
  for(const id of ids()) {
    const s=slots[id];
    if(!guarded(s)&&s.authorized&&s.when&&now-s.when>=Updates.week&&now-(s.attempt||0)>3600000)await list(id,true);
  }
}
function showDirectory(){
  const panel=$('publicDirectory');
  panel.replaceChildren(html('h2',t.publicTitle),html('p',t.publicHint,'caption'));
  for(const [id,d] of Object.entries(updates.directory)){
    const item=html('details',null,'directory');
    const head=html('summary');
    head.append(html('strong',metaName(id)),html('span',tr(t.detectedCount,{n:d.models.length}),'caption'));
    if(d.error)head.append(html('span',t[d.error],'badge warning'));
    else if(d.at)head.append(html('span',t.added+' '+d.added.length+' · '+t.lost+' '+d.lost.length,'badge local'));
    else head.append(html('span',t.bundled+' · '+publicDate,'badge gray'));
    item.append(head);
    if(d.at)item.append(html('p',t.lastCheck+' · '+fmtTime(d.at),'caption'));
    if(d.added.length)item.append(html('p',t.added+' · '+d.added.join(', '),'new-ids'));
    if(d.lost.length)item.append(html('p',t.lost+' · '+d.lost.join(', '),'bad'));
    item.append(learnLink(sources[id]||providers[id].docs,t.source));
    const list=group('id-list');
    item.ontoggle=()=>{
      if(item.open)list.replaceChildren(...d.models.map(v=>button(v,'text',()=>copy(v),'copy')));
      else list.replaceChildren();
    };
    item.append(list);
    panel.append(item);
  }
}
function showVersions() {
  $('weekly').checked=!offline&&updates.weekly;
  $('weekly').disabled=offline;
  const lastCheck=updates.checked;
  $('refreshSpecs').disabled=versionBusy||offline;
  $('updated').textContent=versionBusy?t.reading:lastCheck?t.lastCheck+' · '+fmtTime(lastCheck):t.seed;
  $('protocols').replaceChildren(...Object.keys(seed).map(id=>{
    const r=records[id],bad=failedSpecs[id];
    const badge=html('span',bad?t[bad]:r.at?t.live:t.seed,'badge '+(bad?'warning':r.at?'local':'gray'));
    const card=group('card area version-row',group('row spread',html('strong',providers[id].name),badge),
      html('p',t.revision+' · '+r.revision),html('p',t.protocol+' · '+r.available.map(verName).join(' / ')));
    if(r.at)card.append(html('small',fmtTime(r.at),'caption'));
    card.append(learnLink(providers[id].docs,t.docs));return card;
  }));
  showDirectory();
  $('publicPolicy').replaceChildren(learnLink(providers.openrouter.terms,t.providerTerms+' · OpenRouter'));
  const box=$('accountModels');
  const allow=inp(null,'checkbox');allow.checked=autoModels;allow.onchange=()=>autoModels=allow.checked;
  const label=html('label',null,'check');label.append(allow,t.autoModels);
  box.replaceChildren(html('h2',t.accountModels),html('p',t.accountInfo),label);
  for(const id of ids()){
    const s=slots[id];
    const row=group('row spread account-row');
    const info=group('account-info',html('strong',slotName(id)),
      html('p',s.when?fmtTime(s.when)+' · '+tr(t.detectedCount,{n:s.models.length})+' · '+t.added+' '+s.added+' · '+t.lost+' '+s.lost:t.notChecked,'caption'));
    if(s.note)info.append(html('p',s.note,'bad'));
    if(s.when&&s.model&&!s.models.includes(s.model)&&!s.more)info.append(html('p',t.missing,'bad'));
    const refresh=button(t.checkNow,'secondary',()=>list(id),'refresh');
    if(guarded(s)){refresh.disabled=true;info.append(html('p',t.guarded,'caption'));}
    row.append(info,refresh);box.append(row);
  }
  box.append(button(t.clearKeys,'text red',async()=>{
    if(!await confirmAction(t.clearKeys,t.clearKeysHint))return;
    try {
      await api('disable');adoptBridge({enabled:false});
      for(const id of ids()){slots[id].key='';dirty(id,true);}
      redrawConnections();showVersions();
    } catch(e){toast(message(e));}
  },'lock'));
  lock();
}
$('refreshSpecs').onclick=refreshSpecs;
$('weekly').onchange=()=>{updates.weekly=$('weekly').checked;writePrefs();if(updates.weekly)onUse();};

function learnLink(href,text) {
  const a=html('a',text);
  a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function showHelp() {
  $('guideTabs').replaceChildren(...t.helpTabs.map((name,i)=>{
    const b=button(name,'secondary',()=>{activeGuide=i;showHelp();});
    b.setAttribute('aria-pressed',String(i===activeGuide));return b;
  }));
  const lesson=$('lesson');
  lesson.replaceChildren(...t.lessons[activeGuide].map(([heading,content],i)=>
    group('row guide-step',html('b',String(i+1)),group('instruction',html('h3',heading),html('p',content)))));
  if([1,2].includes(activeGuide)){
    for(const [id,meta] of Object.entries(providers)) {
      if(meta.scope!==(activeGuide===1?'local':'cloud'))continue;
      const row=group('row guide-provider',html('strong',metaName(id)),learnLink(meta.docs,t.docs));
      row.append(button(t.use+' A','secondary',async()=>{
        if((slots.A.model||slots.A.key)&&!await confirmAction(t.use,t.lessonAsk))return;
        swapProvider('A',id);showPage('lab');$('provider-A').focus();
      },'plus'));
      lesson.append(row);
    }
  } else {
    const dest=['lab','local','cloud','lab','agents','relay','versions','applications','comfy','monitor','film'][activeGuide]||'lab';
    lesson.append(button(t[dest],'primary',()=>showPage(dest),'arrow'));
  }
}
function showPage(page,preselect) {
  if(ended())return;
  if(!['film','lab','applications','agents','comfy','monitor','relay','code','versions','help'].includes(page)||pending||
    (busy&&page!=='monitor'&&page!==busy.type))return;
  if(current==='agents')$('editor').replaceChildren();
  if(current==='comfy')studio.leave();
  if(current==='film')film.leave();
  current=page;
  all('.wrap>section').forEach(section=>section.hidden=section.id!==page);
  all('nav button').forEach(b=>b.dataset.page===page?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  $('heading').textContent=t[page];
  $('subtitle').textContent=t.intro[page];
  $('comparison').hidden=page!=='lab';
  $('secret').type='password';
  if(page==='lab'||page==='agents')redrawConnections();
  else {
    $('connections').replaceChildren();$('slotCards').replaceChildren();
    if(page==='applications')appAccess.show();
    if(page==='comfy')studio.show();
    if(page==='film')film.show();
    if(page==='monitor'){monitor.paint();monitor.refresh();}
    if(page==='relay'){renderBridge(preselect);updateBridge();}
    if(page==='code')renderKitSources(preselect);
    if(page==='versions')showVersions();
    if(page==='help')showHelp();
  }
  window.scrollTo({top:0});
  lock();onUse();
}
function purge() {
  if(ended())return;
  current='closed';resetKit++;bridgeVersion++;
  clearTimeout(toastTimer);clearTimeout(bridgeTimer);
  orgObserver?.disconnect();cancelAnimationFrame(layoutFrame);
  lifetime.abort();
  busy?.controller.abort();
  appAccess.dispose();
  film.dispose();
  studio.dispose();
  monitor.close();
  for(const id of ids())slots[id].key='';
  bridge={enabled:false};kitData=null;responses={};results.clear();results=new Map();
  team=[];slots={};
  all('textarea,input').forEach(n=>{if(n.type!=='file')n.value='';});
}
async function quit() {
  if(!await confirmAction(t.confirmExit,t.exitText))return;
  try {
    await api('exit');
    purge();$('confirm').close();
    document.body.replaceChildren(group('closed',html('h1','QZ ModelBridge'),html('p',t.closed)));
  } catch(e) { toast(message(e)); }
}
async function initialize() {
  all('i[data-icon]').forEach(n=>n.replaceWith(icon(n.dataset.icon)));
  const catalog=await api('catalog');
  appAccess.load(catalog.applications||{});
  providers={...catalog.providers,...catalog.applications};seed=catalog.seeded;sources=catalog.sources;offline=catalog.offline===true;
  try{blockCloud=!offline&&sessionStorage.getItem(guardPref)==='1';}catch{}
  if(blockCloud)await api('guard',{blocked:true,confirm:true});
  publicDate=new Date(catalog.bundled.checkedAt).toLocaleDateString('sv-SE',{timeZone:'Asia/Taipei'});
  updates=Updates.create(seed,catalog.bundled);records=updates.records;failedSpecs=updates.errors;readPrefs();
  slots={A:blank('ollama'),B:blank('lmstudio')};
  team=fromTemplate(0);
  useLocale();
  all('nav button').forEach(b=>b.onclick=()=>{
    if(b.dataset.page==='help'&&current==='film')activeGuide=10;
    showPage(b.dataset.page);
  });
  $('tour').onclick=()=>{activeGuide=current==='film'?10:0;showPage('help');};
  $('lang').onclick=()=>{
    lang=lang==='zh'?'en':'zh';
    useLocale();showPage(current);
  };
  $('exit').onclick=$('mobileExit').onclick=quit;
  film.init(catalog.comfyPort||8188);
  showPage('film');
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){if(bridge.enabled)updateBridge();else if(current==='monitor')monitor.refresh();onUse();}
  },{signal:lifetime.signal});
  addEventListener('pagehide',()=>{
    if(ended())return;
    fetch('/ui/close',{method:'POST',headers:{'x-qz-tab':tab,'content-type':'application/json'},body:'{}',keepalive:true,credentials:'omit'}).catch(()=>{});
    purge();
  });
  addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
}
const appAccess=createApplications();
const studio=createStudio();
const film=createFilm();
const monitor=createMonitor();
initialize().catch(e=>{toast(message(e));console.error('Startup failed');});
