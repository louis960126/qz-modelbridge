'use strict';

// UI only. The browser stores an icon index and color per provider/letter, never
// a key, model ID, account list, local path, uploaded picture or usage log.
function createMonitor(){
  const strings={
    zh:{
      disconnected:'需連線',guarded:'計費已鎖',authorized:'原廠已連線',
      queued:'排隊中',uncertain:'待確認',imageJobs:'圖片與影片工作',imageHint:'ComfyUI 工作次數單獨統計，不計入文字模型的請求次數與 token 用量。',
      export:'匯出 CSV',clear:'清除紀錄',links:'連線與圖示',manage:'設定連線',mask:'隱藏名稱',compact:'精簡排列',
      scope:'狀態取自最近的操作，不會主動付費測速。更換模型或金鑰後重新計數，先前的請求仍列入本次總計。',
      activity:'請求明細',traceNote:'保留最近 60 筆完成或中止的請求。每個文字角色各計一次，讀取模型清單不計入。CSV 不含任務、回覆或金鑰。',
      picture:'選擇圖片',pictureHint:'PNG、JPG、WebP，最多 2 MB。只在本次分頁使用。',restore:'恢復預設',apply:'套用圖示',
      remember:'內建圖示、顏色與小窗偏好存於此瀏覽器。自選圖片會在重新整理後消失。',
      defaultLook:'自訂圖示',looks:'選擇圖示',colors:'選擇顏色',invalidPic:'無法讀取圖片。請改用不超過 2 MB、每邊不超過 4096 像素的 PNG、JPG 或 WebP。',
      names:['小機器人','小貓','太空人','小鳥','咖啡','行星','幽靈','花朵','鯨魚','小熊','小火箭','閃電'],
      tones:['藍莓','葡萄','薄荷','莓果','柑橘','海洋','石墨','青蘋果'],
      open:'開啟小窗',close:'關閉小窗',pip:'置頂小窗開啟中',popup:'獨立小窗開啟中',pop:'另開一般視窗',
      pipTip:'可置頂並拖曳。請保留工作台分頁及啟動視窗。',popupTip:'此瀏覽器可使用一般獨立小窗。請保留工作台分頁及啟動視窗。',
      popupFail:'未能開啟小窗。請允許本機彈出視窗後再試。',fallback:'置頂不可用，按「另開一般視窗」即可繼續。',minOne:'請至少保留一個桌面圖示。',pin:'顯示於桌面小窗',hide:'從桌面小窗隱藏',
      ready:'本次分頁',refreshError:'無法更新，顯示上次紀錄',checkOff:'尚未啟動',start:'開始於',inFlight:'進行中',done:'完成',failed:'失敗',stopped:'已停止',truncated:'未完成',idle:'尚未呼叫',listed:'已讀取清單',unconfigured:'未選模型',errors:'需留意',waiting:'等待首次請求',running:'執行中',
      calls:'模型請求',ok:'成功率',latency:'平均耗時',tokens:'已回報 tokens',sent:'輸入',received:'輸出',missing:'部分用量未回報',notKnown:'尚無回報',first:'串流首字',finished:'次已結束',avg:'僅計成功請求',ms:'毫秒',sec:'秒',
      all:'全部連線',filter:'全部結果',problems:'僅看異常',empty:'還沒有模型請求',how:'送出一個問題或執行團隊後，這裡會顯示每次呼叫的狀態與耗時。',try:'前往模型工作台',noMatch:'沒有符合條件的紀錄。',clearFilter:'顯示全部',
      source:{lab:'工作台',team:'團隊',bridge:'轉接','team-api':'團隊 API'},role:'角色',ago:'前',older:'先前設定',clearAsk:'清除本次分頁的統計與明細？模型回答、圖示及本機 API 剩餘次數會保留。',
      bridge:'本機 API',rounds:'輪可用',deskTitle:'連線狀態',back:'回到工作台',local:'此分頁',show:'顯示名稱',full:'展開排列',preview:'預覽',when:'時間',status:'狀態',time:'耗時',code:'診斷',inputOutput:'輸入 ／ 輸出',quick:'桌面小窗',
      attachment:'此分頁圖片',changed:'已更新圖示',storage:'無法記住偏好，本次分頁仍可使用。',opener:'開啟使用監控',range:'顯示最近 12 次的執行區間',sourceTitle:'來源',connection:'連線',count:'次',offline:'本機程式已中斷'
    },
    en:{
      disconnected:'Reconnect',guarded:'API locked',authorized:'Connected',
      queued:'Queued',uncertain:'Check status',imageJobs:'Image jobs',imageHint:'ComfyUI jobs are separate from model calls and tokens.',
      export:'Export CSV',clear:'Clear activity',links:'Connections & icons',manage:'Configure',mask:'Hide names',compact:'Compact',
      scope:'Status reflects recent activity. No paid probes. Switching a model or key starts a new row total. Earlier calls remain in the session total.',
      activity:'Request history',traceNote:'The last 60 finished or stopped calls. Each agent counts once. Listing models does not count. The CSV omits tasks, replies and keys.',
      picture:'Choose image',pictureHint:'PNG, JPG or WebP, up to 2 MB. This tab only.',restore:'Use default',apply:'Apply icon',
      remember:'Built-in icons, colors and widget preferences stay in this browser. Custom images disappear on reload.',
      defaultLook:'Customize icon',looks:'Choose an icon',colors:'Choose a color',invalidPic:'Choose a valid PNG, JPG or WebP up to 2 MB and 4096 pixels per side.',
      names:['Robot','Cat','Astronaut','Bird','Coffee','Planet','Ghost','Flower','Whale','Bear','Rocket','Bolt'],
      tones:['Blueberry','Grape','Mint','Berry','Orange','Ocean','Graphite','Apple'],
      open:'Open widget',close:'Close widget',pip:'Always on top',popup:'Window open',pop:'Open a standard window',
      pipTip:'Drag the floating window to position it. Keep this tab and terminal open.',popupTip:'A separate window is available. Keep this tab and terminal open.',
      popupFail:'Could not open the widget. Allow pop-ups for this local address and try again.',fallback:'Floating mode is unavailable. Choose “Open a standard window” to continue.',minOne:'Keep at least one icon pinned.',pin:'Show on desktop',hide:'Hide from desktop',
      ready:'This tab',refreshError:'Refresh failed. Showing last results',checkOff:'Not active',start:'Since',inFlight:'in progress',done:'Complete',failed:'Failed',stopped:'Stopped',truncated:'Incomplete',idle:'Not run',listed:'List loaded',unconfigured:'No model',errors:'need attention',waiting:'No requests yet',running:'Running',
      calls:'Model calls',ok:'Success rate',latency:'Avg. time',tokens:'Reported tokens',sent:'In',received:'Out',missing:'Partial usage',notKnown:'Not reported',first:'First text',finished:'finished',avg:'Successful calls only',ms:'ms',sec:'s',
      all:'All connections',filter:'All outcomes',problems:'Issues only',empty:'No calls yet',how:'Ask a question or run your team to see each request and its duration.',try:'Open Models',noMatch:'No matching calls.',clearFilter:'Show all',
      source:{lab:'Models',team:'Team',bridge:'API','team-api':'Team API'},role:'Role',ago:'ago',older:'Earlier configuration',clearAsk:'Clear the counters and history in this tab? Answers, icons and the remaining API requests will stay as they are.',
      bridge:'Local API',rounds:'runs left',deskTitle:'Connection status',back:'Back to app',local:'This tab',show:'Show names',full:'Expand',preview:'Preview',when:'Time',status:'Status',time:'Duration',code:'Details',inputOutput:'In / out',quick:'Widget',
      attachment:'In-memory image',changed:'Icon updated',storage:'Preferences work in this tab but cannot be saved.',opener:'Open Usage',range:'Timing of the last 12 calls',sourceTitle:'Source',connection:'Connection',count:'calls',offline:'App disconnected'
    }
  };
  // Original line drawings. Dimensions are shared between the app, editor and floating window.
  const paths=[
    'M16 10V6m-2-2a2 2 0 1 1 4 0 2 2 0 1 1-4 0M5 16q0-6 6-6h10q6 0 6 6v5q0 6-6 6H11q-6 0-6-6zM2 16v5m28-5v5M11 16v2m10-2v2m-8 4q3 2 6 0',
    'M6 14 5 5l8 5a15 15 0 0 1 6 0l8-5-1 9q5 14-10 14T6 14zM11 16v2m10-2v2m-7 2 2 2 2-2M3 20l4 1m-4 4 4-1m18-3 4-1m-4 4 4 1',
    'M10 26v2h12v-2M5 15a11 11 0 0 1 22 0v4q0 7-11 7T5 19zM5 15H2v6h3m22-6h3v6h-3M9 16q0-5 7-5t7 5v1q0 5-7 5t-7-5zM13 15h2',
    'M7 20Q5 7 16 7q6 0 8 6l5 2-5 2q-1 9-11 9-7 0-10-5zM18 12v1m-8 6 6-2q1 5-5 5M15 7l-2-3m5 3 1-3',
    'M5 12h17v7q0 7-8 7h-1q-8 0-8-7zM22 13h3a4 4 0 0 1 0 8h-3M4 28h22M10 8q-3-2 0-5m7 5q-3-2 0-5M10 17v1m7-1v1',
    'M7 18a10 10 0 1 1 4 6M8 16q-8 7-5 9t14-4q16-9 12-12l-4 .3M13 13v1m5-3v1M5 7h4M7 5v4m16 17h4m-2-2v4',
    'M5 27V15a11 11 0 0 1 22 0v12l-5-3-6 4-6-4zM11 14v2m10-2v2m-7 3q2 2 4 0',
    'M11 9q5-12 10 0 14-2 7 9 5 11-8 7-5 9-10-1-12 3-6-8Q0 6 11 9zM11 17a5 5 0 0 1 10 0 5 5 0 1 1-10 0',
    'M3 19Q4 8 13 10q6 0 9 8l3-1q-2-4 0-6l3 3 2-1q0 6-4 7-8 10-19 4zM8 17v1m5-11q1-5 4-3m-7 3q-2-4-4-2M5 21q3 1 6-1',
    'M7 13a5 5 0 1 1 6-6q3-1 6 0a5 5 0 1 1 6 6q6 14-9 14T7 13zM11 14v1m10-1v1m-9 6q4-7 8 0c1 5-9 5-8 0M15 19h2',
    'M10 18Q16 4 28 4q0 13-14 18zM12 13l-7 1-2 5 6 1m10 1-1 6-5 2-1-6M18 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0M8 23l-4 5m6-3-1 3',
    'M18 3 6 18h9l-1 11 12-16h-9zM4 6h5M6.5 3.5v5M25 23h4M27 21v4'
  ];
  const prefsKey='qz-appearance-v1';
  const avatars={ollama:[9,1],lmstudio:[5,0],compatible:[2,5],openai:[0,2],anthropic:[1,4],gemini:[10,0],
    openrouter:[5,1],groq:[11,3],mistral:[3,4],codex:[2,2],
    claudeDesktop:[1,3],antigravity:[10,1],copilot:[6,5],comfy:[7,7]};
  const empty=()=>({totals:{started:0,done:0,failed:0,truncated:0,stopped:0},recent:[],live:[],groups:[],bridge:null});
  const symbolValid=n=>Number.isInteger(n)&&n>=0&&n<paths.length;
  const shadeValid=n=>Number.isInteger(n)&&n>=0&&n<8;
  let words=strings[lang],prefs={mask:false,compact:false,style:{}},snapshot=empty(),stale=false;
  const refs=new WeakMap(),images=new Map();
  let popup=null,kind='',fallback=false,editing=null,draft=null,seq=0,busyWindow=false;
  let timer=0,pendingPull=null,again=false,disposed=false,restoring=false;
  const time=n=>new Date(n).toLocaleTimeString(lang==='zh'?'zh-TW':'en-GB',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const num=n=>Number.isFinite(n)?n.toLocaleString(lang==='zh'?'zh-TW':'en-US'):'—';
  const duration=n=>Number.isFinite(n)?n>=1000?(n/1000).toFixed(n>10000?1:2)+' '+words.sec:Math.round(n)+' '+words.ms:'—';
  const infoFor=id=>id==='IMG'?{provider:'comfy',model:''}:slots[id];
  const slotTitle=id=>id==='IMG'?'ComfyUI':metaName(slots[id].provider);
  const mediaActivity=()=>{
    const a=studio.activity(),b=film.activity();
    return b?.live?b:a?.live?a:(b?.ended||0)>(a?.ended||0)?b:a;
  };
  const widgetIDs=()=>mediaActivity()?[...ids(),'IMG']:ids();
  const styleKey=id=>infoFor(id).provider+'-'+id;
  function initial(id){
    const [symbol,tone]=avatars[infoFor(id).provider]||[0,0];
    return {symbol,tone,pin:true};
  }
  function look(id){
    const key=styleKey(id);
    return {...initial(id),...prefs.style[key],image:images.get(key)};
  }
  function read(){
    try {
      const v=JSON.parse(localStorage.getItem(prefsKey)||'{}');
      prefs.mask=v.mask===true;prefs.compact=v.compact===true;
      for(const id of Object.keys(avatars))for(const k of id==='comfy'?['IMG']:'ABCDEFGH') {
        const key=id+'-'+k,x=v.style?.[key];
        if(x&&symbolValid(x.symbol)&&shadeValid(x.tone))prefs.style[key]={symbol:x.symbol,tone:x.tone,pin:x.pin!==false};
      }
    }catch{}
  }
  function remember(id,choice){
    if(id){
      const key=styleKey(id),{symbol,tone,pin}=choice;
      prefs.style[key]={symbol,tone,pin};
      if(choice.image)images.set(key,choice.image);else images.delete(key);
    }
    try{localStorage.setItem(prefsKey,JSON.stringify(prefs));return true;}
    catch{toast(words.storage);return false;}
  }
  function ref(id){
    const s=slots[id];
    if(!refs.has(s))refs.set(s,Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join(''));
    return {slot:id,stamp:refs.get(s)};
  }
  function changed(id){
    refs.delete(slots[id]);paintDesk();
  }
  function svgNode(tag,attr){
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attr))node.setAttribute(k,String(v));
    return node;
  }
  function portrait(style,cls=''){
    const face=html('span',null,'avatar tone-'+style.tone+' '+cls);
    face.setAttribute('aria-hidden','true');
    if(style.image){
      const canvas=html('canvas');canvas.width=canvas.height=96;
      canvas.getContext('2d').drawImage(style.image,0,0);face.append(canvas);
    }else{
      const art=svgNode('svg',{viewBox:'0 0 32 32','aria-hidden':'true'});
      art.append(svgNode('path',{d:paths[style.symbol]}));face.append(art);
    }
    return face;
  }
  function avatar(id,cls=''){return portrait(look(id),cls);}
  function editButton(id,cls=''){
    const b=button('','edit-icon '+cls,()=>openEditor(id));
    b.dataset.editIcon=id;
    b.title=words.defaultLook+' · '+id;
    b.setAttribute('aria-label',b.title);
    b.append(avatar(id),html('small',id));
    return b;
  }
  function redrawLook(){
    if(!editing)return;
    $('lookSample').replaceChildren(portrait(draft),group('sample-details',html('strong',editing+' · '+slotTitle(editing)),
      html('span',draft.image?words.attachment:words.names[draft.symbol]+' · '+words.tones[draft.tone],'caption')));
    [...$('symbols').children].forEach((b,i)=>{
      b.replaceChildren(portrait({symbol:i,tone:draft.tone}));
      b.setAttribute('aria-pressed',String(!draft.image&&i===draft.symbol));
    });
    [...$('swatches').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===draft.tone)));
  }
  function openEditor(id){
    if(!infoFor(id))return;
    editing=id;draft=look(id);seq++;
    $('lookHeading').textContent=words.defaultLook+' · '+id;
    $('lookMessage').textContent='';$('lookApply').disabled=false;
    for(const [key,label,part] of [['symbols','names','symbol'],['swatches','tones','tone']]){
      const node=$(key);node.setAttribute('aria-label',key==='symbols'?words.looks:words.colors);
      node.replaceChildren(...words[label].map((name,i)=>{
        const b=button('','tone-'+i,()=>{
          if(part==='symbol'){seq++;draft.image=null;$('lookApply').disabled=false;}
          draft[part]=i;$('lookMessage').textContent='';redrawLook();
        });
        b.title=name;b.setAttribute('aria-label',name);b.dataset.choice=i;
        if(part==='tone')b.append(html('span'));
        return b;
      }));
    }
    redrawLook();$('lookDialog').showModal();$('lookCancel').focus();
  }
  $('lookCancel').onclick=()=>$('lookDialog').close();
  $('lookDialog').onclose=()=>{seq++;editing=draft=null;$('symbolFile').value='';$('lookSample').replaceChildren();};
  $('lookDefault').onclick=()=>{
    seq++;draft={...initial(editing),pin:draft.pin};$('lookApply').disabled=false;$('lookMessage').textContent='';redrawLook();
  };
  $('lookApply').onclick=()=>{
    if(!editing||!infoFor(editing))return;
    const saved=remember(editing,draft),id=editing;$('lookDialog').close();
    if(['agents','lab'].includes(current))redrawConnections();
    paint();
    document.querySelector('#'+current+' [data-edit-icon="'+id+'"]')?.focus({preventScroll:true});
    if(saved)toast(words.changed);
  };
  $('choosePhoto').onclick=()=>$('symbolFile').click();
  $('symbolFile').onchange=async e=>{
    const file=e.target.files?.[0];e.target.value='';
    if(!file||!editing)return;
    const epoch=++seq;$('lookApply').disabled=true;
    let bitmap;
    try {
      if(file.size>2*1024*1024||file.size<16)throw Error();
      const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
      const magic=String.fromCharCode(...bytes);
      const ok=(file.type==='image/png'&&magic.startsWith('\x89PNG\r\n\x1a\n'))||
        (file.type==='image/jpeg'&&magic.startsWith('\xff\xd8\xff'))||
        (file.type==='image/webp'&&magic.startsWith('RIFF')&&magic.slice(8)==='WEBP');
      if(!ok)throw Error();
      bitmap=await createImageBitmap(file);
      if(epoch!==seq)return;
      if(!bitmap.width||!bitmap.height||Math.max(bitmap.width,bitmap.height)>4096)throw Error();
      const w=Math.min(bitmap.width,bitmap.height);
      const canvas=html('canvas');canvas.width=canvas.height=96;
      const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
      ctx.drawImage(bitmap,(bitmap.width-w)/2,(bitmap.height-w)/2,w,w,0,0,96,96);
      draft.image=canvas;$('lookMessage').textContent='';redrawLook();
    }catch{if(seq===epoch)$('lookMessage').textContent=words.invalidPic;}
    finally{bitmap?.close();if(epoch===seq)$('lookApply').disabled=false;}
  };
  function same(r,id=r.slot){
    return slots[id]&&r.provider===slots[id].provider&&r.stamp===ref(id).stamp&&r.slot===id;
  }
  function perSlot(id){
    if(id==='IMG'){
      const {state,live,count,done,ms,ended,progress}=mediaActivity();
      return {s:infoFor(id),state,live,g:{started:count,done,progress,last:ended?{ms,ended}:null}};
    }
    const s=slots[id],g=snapshot.groups.find(r=>same(r,id));
    const live=snapshot.live.filter(r=>same(r,id)).length;
    const waiting=snapshot.live.some(r=>same(r,id)&&r.approval==='waiting');
    const native=appAccess.isSlot(id)&&s.provider!=='claudeDesktop';
    const unavailable=native&&!appAccess.connected(s.provider);
    const state=waiting?'waitingApproval':live?'running':guarded(s)?'guarded':unavailable?'disconnected':
      g?.last?.state||(s.note?'failed':native?'authorized':s.when?'listed':s.model?'idle':'unconfigured');
    return {s,g,live,state};
  }
  function marker(state,n=0){
    return group('state-badge is-'+state,html('i'),html('span',(state==='waitingApproval'?appAccess.reviewLabel('waiting'):words[state])+(n>1?' ×'+n:'')));
  }
  function visible(){
    const on=widgetIDs().filter(id=>look(id).pin);
    if(!on.length&&ids().length){
      const id=ids()[0];remember(id,{...look(id),pin:true});on.push(id);
    }
    return on;
  }
  function mini(el,interactive=false){
    if(!el)return;
    const head=group('widget-head row spread',group('widget-title',icon('pulse'),html('strong','ModelBridge')));
    if(interactive){
      const controls=group('widget-buttons row');
      for(const [name,act,title] of [['eye',()=>swap('mask'),prefs.mask?words.show:words.mask],
        ['panel',()=>swap('compact'),prefs.compact?words.full:words.compact],
        ['arrow',()=>{window.focus();showPage('monitor');},words.opener]]){
        const b=button('','widget-action',act,name);b.setAttribute('aria-label',title);b.title=title;
        controls.append(b);
      }
      head.append(controls);
    }else head.append(html('span',words.preview));
    const box=group('widget-icons');
    for(const id of visible()){
      const {state,g,s,live}=perSlot(id);
      const provider=id==='IMG'?'ComfyUI':appAccess.name(s.provider);
      const name=prefs.mask?id:id+' · '+(s.model||provider);
      const label=stale?words.offline:(state==='waitingApproval'?appAccess.reviewLabel('waiting'):words[state])+(live>1?' ×'+live:'');
      const hint=!prefs.mask&&!prefs.compact&&s.model&&!stale?label+' · '+provider:label;
      const durationText=!stale&&g?.progress?g.progress:g?.last&&!live&&!stale?duration(g.last.ms):'';
      const tile=group('widget-tile is-'+(stale?'stale':state),avatar(id),
        group('tile-label',html('strong',name),html('small',hint)),
        html('span',durationText,'tile-time'),html('i',null,'widget-light'));
      tile.dataset.widgetSlot=id;tile.title=name+' · '+label+(durationText?' · '+durationText:'');
      if(!prefs.mask&&s.model)tile.title+=' · '+provider;
      if(g?.last?.ended&&!stale)tile.title+=' · '+time(g.last.ended);
      tile.setAttribute('aria-label',tile.title);
      box.append(tile);
    }
    const total=snapshot.totals;
    const terminal=total.done+total.failed+total.stopped+total.truncated;
    const partial=total.inputReports!==terminal||total.outputReports!==terminal;
    const footer=group('widget-footer',
      html('span',stale?words.offline:num(total.started)+' '+words.count),
      html('span',snapshot.bridge?num(snapshot.bridge.remaining)+' '+words.rounds:
        total.inputReports||total.outputReports?
        num(total.inputReports?total.input:null)+' ↑  '+num(total.outputReports?total.output:null)+' ↓'+(partial?' *':''):words.local));
    if(!snapshot.bridge&&(total.inputReports||total.outputReports)){
      footer.lastElementChild.title=words.sent+' ↑  '+words.received+' ↓'+(partial?' · * '+words.missing:'');
    }
    el.classList.toggle('compact-widget',prefs.compact);
    if(interactive&&el.firstElementChild?.classList.contains('widget-head')&&el.firstElementChild.contains(el.ownerDocument.activeElement)){
      const currentHead=el.firstElementChild;
      [...currentHead.querySelectorAll('button')].forEach((b,i)=>{
        const title=head.querySelectorAll('button')[i].title;b.title=title;b.setAttribute('aria-label',title);
      });
      // Keep keyboard focus in the widget when another call updates the rows.
      el.children[1].replaceWith(box);el.children[2].replaceWith(footer);
    }else el.replaceChildren(head,box,footer);
  }
  function swap(key){prefs[key]=!prefs[key];remember();paintDesk();}
  function windowOpen(){
    if(!popup||popup.closed){popup=null;kind='';return false;}
    try{return !!popup.document.getElementById('floatingDesk');}
    catch{popup=null;kind='';return false;}
  }
  function paintDesk(){
    if(disposed)return;
    const open=windowOpen();
    $('widgetOpen').textContent=open?words.close:fallback?words.pop:words.open;
    $('deskTop').title=open?words.close:t.desk;
    $('deskTop').setAttribute('aria-label',$('deskTop').title);
    $('deskTop').setAttribute('aria-pressed',String(open));
    $('maskDesk').checked=prefs.mask;$('compactDesk').checked=prefs.compact;
    $('deskTip').textContent=open?(kind==='pip'?words.pip:words.popup):fallback?words.fallback:
      'documentPictureInPicture' in window?words.pipTip:words.popupTip;
    if(current==='monitor')mini($('deskPreview'));
    if(open){
      popup.document.title='ModelBridge · '+words.deskTitle;
      popup.document.documentElement.lang=document.documentElement.lang;
      mini(popup.document.getElementById('floatingDesk'),true);
    }
  }
  function closeWindow(){
    const w=popup;popup=null;kind='';
    try{if(w&&!w.closed)w.close();}catch{}
    paintDesk();
  }
  async function toggleWindow(){
    if(busyWindow||disposed)return;
    if(windowOpen())return closeWindow();
    busyWindow=true;
    const height=Math.min(640,106+(prefs.compact?Math.ceil(visible().length/3)*100:visible().length*64));
    try {
      const canFloat=!fallback&&typeof window.documentPictureInPicture?.requestWindow==='function';
      let w;
      if(canFloat){
        try{w=await window.documentPictureInPicture.requestWindow({width:355,height,preferInitialWindowPlacement:true});}
        catch{
          fallback=true;
          if(!navigator.userActivation?.isActive){toast(words.fallback);return;}
        }
      }
      kind=w?'pip':'popup';
      if(!w)w=window.open('','_blank','popup=yes,width=355,height='+height+',resizable=yes,scrollbars=yes');
      if(!w)throw Error('no_window');
      if(disposed){w.close();return;}
      popup=w;
      const d=w.document;
      if(kind==='popup')w.opener=null;
      // A blank PiP document can reject a second stylesheet request. Adopt the
      // already loaded local rules in the new document's own CSS realm.
      const url=location.origin+'/monitor.css';
      try{
        const source=[...document.styleSheets].find(sheet=>sheet.href===url);
        const css=new w.CSSStyleSheet();
        css.replaceSync([...source.cssRules].map(rule=>rule.cssText).join('\n'));
        d.adoptedStyleSheets=[css];
      }catch{
        const link=d.createElement('link');link.rel='stylesheet';link.href=url;
        d.head.append(link);
      }
      d.body.className='floating-body';
      const el=d.createElement('div');el.id='floatingDesk';el.className='monitor-widget';d.body.replaceChildren(el);
      w.addEventListener('pagehide',()=>{if(w===popup){popup=null;kind='';paintDesk();}},{once:true});
      refresh();
    }catch{closeWindow();toast(words.popupFail);}
    finally{busyWindow=false;paintDesk();}
  }
  $('maskDesk').onchange=()=>swap('mask');
  $('compactDesk').onchange=()=>swap('compact');
  $('deskTop').onclick=$('widgetOpen').onclick=toggleWindow;
  $('viewConnections').onclick=()=>{
    if(busy||pending)return;
    showPage('agents');$('teamConnections').open=true;$('teamConnections').scrollIntoView({block:'start'});
  };
  function summary(){
    const x=snapshot.totals;
    const issues=x.failed+x.stopped+x.truncated,terminal=x.done+issues;
    const known=x.inputReports||x.outputReports;
    const partial=x.inputReports!==terminal||x.outputReports!==terminal;
    const tiles=[
      ['pulse',words.calls,num(x.started),snapshot.live.length+' '+words.inFlight],
      ['check',words.ok,terminal?(issues&&x.done/terminal>=.9995?'<100':(100*x.done/terminal).toFixed(terminal>100?1:0))+'%':'—',
        terminal?x.done+' / '+terminal+' '+words.done+' · '+issues+' '+words.errors:words.waiting],
      ['clock',words.latency,x.done?duration(x.ms/x.done):'—',x.firstReports?words.first+' '+duration(x.firstMs/x.firstReports):words.avg],
      ['coin',words.tokens,known?num(x.input+x.output)+(partial?' *':''):'—',
        known?words.sent+' '+num(x.inputReports?x.input:null)+' · '+words.received+' '+num(x.outputReports?x.output:null)+(partial?' *':''):words.notKnown]
    ];
    $('usageTotals').replaceChildren(...tiles.map(([ic,label,value,hint])=>group('card usage-tile metric-'+ic,
      group('row',icon(ic),html('span',label)),html('strong',value),html('small',hint))));
    const notice=known&&partial?' · * '+words.missing:'';
    $('meterStatus').textContent=stale?words.refreshError:words.ready;
    $('meterStatus').classList.toggle('bad',stale);
    $('meterSince').textContent=(snapshot.since?words.start+' '+time(snapshot.since):'')+notice;
    $('meterReset').disabled=!!(busy||snapshot.live.length||!x.started);
    $('meterDownload').disabled=!snapshot.recent.length;
  }
  function connections(){
    const panel=$('monitorLinks');
    const focused=panel.contains(document.activeElement)?document.activeElement.dataset.focusKey:null;
    const children=widgetIDs().map(id=>{
      const {s,state,live,g}=perSlot(id);
      const edit=editButton(id);edit.dataset.focusKey='edit'+id;
      const title=html('strong',slotTitle(id));
      const details=html('span',id==='IMG'?words.imageJobs+' · '+num(g.done)+' / '+num(g.started):s.model||words.unconfigured,'caption');
      details.title=details.textContent;
      const info=group('link-label',title,details,html('small',id==='IMG'?words.imageHint:appAccess.billing(s.provider),'usage-origin'));
      if(id!=='IMG'&&appAccess.isSlot(id)){
        const remaining=appAccess.quotaFor(s);
        if(remaining)info.append(html('small',remaining,'meter-quota'));
      }
      if(g?.inputReports||g?.outputReports){
        const counts=words.sent+' '+num(g.inputReports?g.input:null)+' · '+words.received+' '+num(g.outputReports?g.output:null);
        const partial=g.inputReports<g.started-live||g.outputReports<g.started-live;
        info.append(html('small',counts+(partial?' *':''),'group-tokens'));
      }
      const desc=marker(state,live);
      const label=group('link-current',desc,html('small',g?.progress?g.progress:g?.last&&!live?
        duration(g.last.ms)+' · '+num(g.started)+' '+words.count:id==='IMG'?appAccess.billing(s.provider,'local'):verName(s.version),'caption'));
      if(g?.last?.code)desc.title=t.errors[g.last.code]||g.last.code;
      const active=look(id).pin;
      const pin=button('','pin-link',()=>{
        if(active&&visible().length===1)return toast(words.minOne);
        remember(id,{...look(id),pin:!active});paint();
      },'pin');
      pin.dataset.focusKey='pin'+id;pin.dataset.pin=id;
      pin.title=(active?words.hide:words.pin)+' · '+id;
      pin.setAttribute('aria-pressed',String(active));pin.setAttribute('aria-label',pin.title);
      const row=group('link-row',edit,info,label,pin);row.dataset.slot=id;
      return row;
    });
    panel.replaceChildren(...children);
    if(focused)panel.querySelector('[data-focus-key="'+focused+'"]')?.focus({preventScroll:true});
  }
  function sourceText(r){return words.source[r.channel]+(r.role?' · '+words.role+' '+r.role:'');}
  function trace(){
    const who=$('traceSlot').value,which=$('traceKind').value;
    const rows=[...snapshot.live,...snapshot.recent].filter(r=>
      (!who||r.slot===who)&&(!which||(which==='problems'?!['done','running'].includes(r.state):which===r.state)));
    const target=$('eventList');
    if(!rows.length){
      const any=snapshot.totals.started>0;
      const empty=group('empty-activity',icon('trace'),html('strong',any?words.noMatch:words.empty));
      if(!any)empty.append(html('p',words.how,'caption'));
      if(!busy)empty.append(button(any?words.clearFilter:words.try,'text',()=>{
        if(!any)return showPage('lab');
        $('traceSlot').value=$('traceKind').value='';trace();
      }));
      target.replaceChildren(empty);return;
    }
    const last=rows.slice(0,12),start=Math.min(...last.map(r=>r.at)),end=Math.max(...last.map(r=>r.ended||Date.now()));
    const scale=t=>Math.max(0,Math.min(199,Math.round((t-start)/Math.max(1,end-start)*200)));
    const parts=rows.map((r,i)=>{
      const badge=marker(r.approval==='waiting'?'waitingApproval':r.state);
      const host=html('b',r.slot+' · '+metaName(r.provider));
      const past=same(r)?'':' · '+words.older;
      const note=[appAccess.billing(r.provider,r.billing),appAccess.reviewLabel(r.approval)].filter(Boolean).join(' · ');
      const detail=group('trace-source',host,html('small',sourceText(r)+past,'caption'),html('span',note,'usage-origin'));
      const elapsed=duration(r.ms??Math.max(0,Date.now()-r.at));
      const latency=group('trace-time',html('span',elapsed));
      if(r.firstMs!==null)latency.title=words.first+' '+duration(r.firstMs);
      if(i<12){
        const line=svgNode('svg',{viewBox:'0 0 200 8',preserveAspectRatio:'none','aria-hidden':'true'});
        const x=scale(r.at),width=Math.min(200-x,Math.max(2,scale(r.ended||Date.now())-x));
        line.append(svgNode('rect',{x:0,y:1,width:200,height:6,rx:3,class:'track'}),
          svgNode('rect',{x,y:1,width,height:6,rx:3,class:'bar'}));
        latency.append(line);latency.title=(latency.title?latency.title+' · ':'')+words.range;
      }
      const usage=html('span',num(r.input)+' / '+num(r.output),'trace-usage');
      const row=group('trace-row is-'+r.state,html('time',time(r.at)),detail,badge,latency,usage);
      if(r.code)row.append(html('p',t.errors[r.code]||r.code,'caption event-error'));
      return row;
    });
    target.replaceChildren(group('trace-row trace-head',...[words.when,words.connection,words.status,words.time,words.inputOutput].map(l=>html('span',l))),...parts);
  }
  $('traceSlot').onchange=$('traceKind').onchange=trace;
  function populateFilters(){
    const choices=[...new Set([...ids(),...snapshot.live.map(x=>x.slot),...snapshot.recent.map(x=>x.slot)])].sort();
    const slot=$('traceSlot');
    const previous=slot.value;
    const list=[['',words.all],...choices.map(k=>[k,words.connection+' '+k])];
    if(slot.dataset.keys!==lang+choices.join('')){
      replaceSelect(slot,list,choices.includes(previous)?previous:'');
      slot.dataset.keys=lang+choices.join('');
    }
    slot.setAttribute('aria-label',words.connection);
  }
  function localize(){
    words=strings[lang];
    all('[data-m]').forEach(node=>node.textContent=words[node.dataset.m]);
    const kind=$('traceKind');
    replaceSelect(kind,[['',words.filter],...['problems','running','done','failed','truncated','stopped'].map(k=>[k,words[k]])],kind.value);
    kind.setAttribute('aria-label',words.status);
    paintDesk();
  }
  function paint(){
    if(disposed)return;
    $('pulseDot').hidden=!(snapshot.live.length||mediaActivity()?.live);
    if(current==='monitor'){
      visible();summary();connections();populateFilters();trace();
    }
    paintDesk();
  }
  function workState(){
    if(disposed)return;
    $('monitorStop').hidden=!busy;$('monitorStop').textContent=t.stop;
    $('viewConnections').disabled=!!busy||pending>0;
    if(current==='monitor')summary();
  }
  $('monitorStop').onclick=()=>busy?.controller.abort();
  function schedule(){
    clearTimeout(timer);
    if(disposed)return;
    if(busy||snapshot.live.length)timer=setTimeout(refresh,650);
    else if(bridge.enabled&&(current==='monitor'||windowOpen()))timer=setTimeout(refresh,1500);
    else if(windowOpen())timer=setTimeout(refresh,10000);
  }
  function refresh(){
    if(disposed||restoring)return;
    if(pendingPull){again=true;return pendingPull;}
    clearTimeout(timer);
    pendingPull=api('metrics').then(latest=>{
      if(disposed||restoring)return;
      const update=stale||snapshot.revision!==latest.revision||snapshot.live.length||
        JSON.stringify(latest.bridge)!==JSON.stringify(snapshot.bridge);
      snapshot=latest;stale=false;
      if(update)paint();
    }).catch(()=>{stale=true;paint();}).finally(()=>{
      pendingPull=null;
      if(again&&!disposed){again=false;refresh();}else schedule();
    });
    return pendingPull;
  }
  // A single shared read avoids exhausting the browser's per-origin sockets.
  // The server forgets each result as it is collected. Starts are never retried.
  const waiting=new Map();
  let collecting=false;
  async function collect(){
    if(collecting)return;
    collecting=true;
    try{
      while(waiting.size&&!disposed){
        const tickets=[...waiting.keys()];
        let batch;
        try{batch=await api('checkout',{action:'read',tickets});}
        catch(e){
          for(const ticket of tickets)waiting.get(ticket)?.finish(null,e,true);
          continue;
        }
        for(const frame of batch.frames){
          const job=waiting.get(frame.ticket);
          if(!job)continue;
          if(frame.review){
            job.release?.();
            job.release=appAccess.enqueue(frame.review,job.data.monitor,job.data.config,job.signal);
          }else job.finish(frame.done,frame.error);
        }
      }
    }finally{collecting=false;}
  }
  async function tracked(data,signal){
    const ticket=crypto.randomUUID();
    const cancel=()=>api('checkout',{action:'cancel',ticket}).catch(()=>{});
    let started;
    try{started=await api('run',{...data,ticket},signal);}
    catch(e){if(signal.aborted||e.code==='connect')cancel();throw e;}
    if(!started.accepted)throw error('incomplete');
    if(signal.aborted||disposed){cancel();throw error('cancelled');}
    return new Promise((resolve,reject)=>{
      const abort=()=>job.finish(null,error('cancelled'),true);
      const job={data,signal,finish(result,issue,stop=false){
        if(!waiting.delete(ticket))return;
        signal.removeEventListener('abort',abort);job.release?.();
        if(stop){cancel().finally(()=>reject(issue));return;}
        if(issue)reject(issue);else resolve(result);
      }};
      waiting.set(ticket,job);signal.addEventListener('abort',abort,{once:true});
      collect();
    });
  }
  async function generate(id,role,body,signal,delta){
    const info={...ref(id),channel:role?'team':'lab',role:role||null};
    const data={...body,monitor:info};
    const job=role&&(parallelLimit()>4||appAccess.isSlot(id))?tracked(data,signal):api('run',data,signal,delta);
    clearTimeout(timer);timer=setTimeout(refresh,85);
    try{
      const result=await job;
      if(appAccess.isSlot(id))appAccess.touched(body.config,result.until,result.availability);
      return result;
    }catch(e){if(appAccess.isSlot(id))appAccess.changed(slots[id].provider,e.code);throw e;}finally{refresh();}
  }
  $('meterReset').onclick=async()=>{
    if(busy||snapshot.live.length||restoring)return;
    if(!await confirmAction(words.clear,words.clearAsk))return;
    restoring=true;clearTimeout(timer);
    try{
      if(pendingPull)await pendingPull;
      snapshot=await api('metrics',{reset:true});stale=false;
      $('traceSlot').value=$('traceKind').value='';
      paint();
    }catch(e){toast(message(e));}finally{restoring=false;schedule();}
  };
  $('meterDownload').onclick=()=>{
    // Only allow-listed identifiers, fixed enum labels and numeric fields.
    const cols=['utc','slot','provider','api','channel','role','status','issue','ms','first_text_ms','input_tokens','output_tokens','billing','approval'];
    const csv=[cols.join(','),...snapshot.recent.slice().reverse().map(r=>[
      new Date(r.at).toISOString(),r.slot==='-'?'':r.slot,r.provider,r.version,r.channel,r.role,r.state,r.code,r.ms,r.firstMs,r.input,r.output,r.billing,r.approval
    ].join(','))].join('\r\n')+'\r\n';
    save('modelbridge-usage.csv',csv,'text/csv;charset=utf-8');
  };
  function close(){
    disposed=true;seq++;draft=editing=null;clearTimeout(timer);closeWindow();
    for(const job of waiting.values())job.finish(null,error('cancelled'),true);
    images.clear();snapshot=empty();
    for(const id of ['monitorLinks','deskPreview','usageTotals','eventList','lookSample'])$(id).replaceChildren();
  }
  read();
  return {ref,changed,localize,avatar,editButton,workState,paint,refresh,generate,close};
}
