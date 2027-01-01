'use strict';
function createFilmModels({engine,refresh,onSuggest,onStart,notice}){
  const el=s=>$('film'+s),say=(z,e)=>lang==='zh'?z:e;
  const bytes=n=>n==null?'—':n===0?'0 B':n<1e6?(n/1024).toFixed(1)+' KiB':n<1e9?(n/1e6).toFixed(1)+' MB':(n/1e9).toFixed(2)+' GB';
  const gib=n=>n!=null?(n/1024**3).toFixed(1)+' GiB':'—';
  const packs=['studio','wan22','lite'];
  const labels=()=>({studio:say('精緻','Studio'),wan22:say('直出','Direct'),lite:say('輕量','Lite')});
  const apiModel=(action,data={},signal,progress)=>api('weights',{action,...data},signal,progress);
  const inspect=(pack,online=false,signal)=>apiModel('inspect',{directory,pack,online,confirm:online},signal);
  const pref='qz-verified-weights-v1';
  let device={},service=null,serviceError='',suggestion=null,availability={},info=null,directory='',port=8188;
  let localOnly=false,key='',automatic=false,working=false,first=true,dirty=false,stamp=0;
  let queued=null,draining=false,stopped=false;
  const pack=()=>el('Pack').value;
  const permitted=()=>!offline&&!!info?.root&&!localOnly;
  const canUse=()=>!!info&&(!!info.root||localOnly)&&!!service&&!dirty&&!working&&
    (localOnly||info.free>=info.remaining+info.reserve)&&(!offline||!info.remaining);
  function init(defaultPort){
    port=defaultPort;el('Port').value=String(port);
    for(const k of ['Root','Port'])el(k).oninput=()=>{dirty=true;refresh();};
    el('Connect').onclick=()=>detect({apply:true});
    el('Detect').onclick=()=>detect({apply:dirty,all:true});
    el('Manage').onclick=()=>open();
    el('Auto').onchange=()=>optIn(el('Auto').checked);
    el('Forget').onclick=()=>{
      if(working||busy)return;
      try{
        setPref(null);automatic=false;draw();refresh();
        sayResult(say('此瀏覽器的自動更新已關閉。','Auto-update for this browser is off.'));
      }catch(e){notice(e);}
    };
    el('Update').onclick=()=>onStart('latest');
    el('Prepare').onclick=()=>onStart('prepare');
    el('Reset').onclick=()=>{if(suggestion){onSuggest(suggestion);detect();}};
    el('Manual').onclick=()=>showPage('comfy');
  }
  function open(){
    el('Settings').open=true;
    el('Settings').scrollIntoView({block:'start',behavior:'instant'});
    el('Settings').querySelector('summary').focus({preventScroll:true});
  }
  function prefs(){
    try{
      const data=JSON.parse(localStorage.getItem(pref)||'{}');
      return data&&typeof data==='object'&&typeof data.key==='string'&&
        /^[a-f0-9]{64}$/.test(data.key)&&packs.includes(data.pack)?data:null;
    }catch{return null;}
  }
  async function identity(root){
    const sum=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('film-models-v1\n'+root));
    return Array.from(new Uint8Array(sum),x=>x.toString(16).padStart(2,'0')).join('');
  }
  function setPref(data){
    try{
      if(data)localStorage.setItem(pref,JSON.stringify(data));
      else localStorage.removeItem(pref);
    }catch{throw error('film_storage');}
  }
  async function optIn(want){
    el('Auto').checked=automatic;
    if(!permitted()||working||busy)return;
    try{
      if(want){
        const chosen=pack(),item=info;
        const terms=say('只授權這個資料夾與這組模型。現在和下次開啟工作台時，會向 Hugging Face 查詢相容版本，自動下載缺檔或有變更的權重。重新選擇會取代先前的自動更新設定。請先閱讀下方授權條款，留意網路流量。關閉程式後不會執行。','Only this folder and model set. Check Hugging Face now and at app startup. Automatically download missing or changed compatible weights. This replaces the previous automatic set. Review the terms and data costs. Nothing runs after exit.');
        if(!await confirmAction(say('啟用模型自動更新','Enable automatic updates'),terms+'\n\n'+item.root+'\n'+labels()[chosen]+' · '+say('每次最多 ','Per check up to ')+bytes(item.capacity)+'\n'+item.files.map(x=>x.name+' · '+x.license).join('\n')))return;
        if(item!==info||working||busy||dirty)return;
        setPref({key,pack:chosen});
      }else setPref(null);
      automatic=want;draw();refresh();
      if(want)onStart('auto');
      else sayResult(say('自動更新已關閉。已下載的版本保留。','Automatic updates are off. Downloaded versions are kept.'));
    }catch(e){notice(e);}
  }
  function sayResult(text){el('UpdateResult').textContent=text;}
  async function connected(signal){
    try{
      service=await api('comfy',{action:'check',hardware:true,port},signal);serviceError='';
    }catch(e){service=null;serviceError=e.code;}
  }
  // Coalesce fast setting changes. Only the last plan ticket belongs to the
  // current selection and may be used by the download endpoint.
  async function detect(options={}){
    if(stopped||busy)return;
    queued=options;
    if(draining)return;
    draining=true;working=true;
    refresh();
    try{
      do{
        const {apply=false,all=false}=queued;
        queued=null;
        try{
          notice(null);sayResult('');stamp=0;
          if(apply){
            const n=Number(el('Port').value);
            if(!Number.isInteger(n)||n<1024||n>65535||n===Number(location.port))throw error('port');
            port=n;directory=el('Root').value.trim();dirty=false;
          }
          if(!dirty)el('Port').value=String(port);
          const full=first||apply||all||!suggestion;
          if(full){
            device=await apiModel('machine');
            await connected();
            availability={};
            for(const id of packs)availability[id]=await inspect(id);
            suggestion=FilmFlow.recommend(device,service?.device,availability);
            const choice=prefs();
            if(first&&choice&&availability[choice.pack].root&&!offline&&
              choice.key===await identity(availability[choice.pack].root)){
              onSuggest({...suggestion,pack:choice.pack,length:choice.pack==='lite'?33:49});
            }else if(first)onSuggest(suggestion);
          }else await connected();
          const item=await inspect(pack());
          await take(item);
          const isFirst=first;first=false;
          if(stopped)return;
          if(isFirst&&automatic&&!queued&&!busy&&!dirty&&current==='film'){
            queueMicrotask(()=>{if(!stopped&&!busy&&!dirty&&automatic)onStart('auto');});
          }
        }catch(e){info=null;localOnly=false;automatic=false;notice(e);}
      }while(queued&&!stopped);
    }finally{
      working=false;draining=false;
      if(!stopped){draw();refresh();}
    }
  }
  async function take(item){
    info=item;availability[item.pack]=info;
    key=info.root?await identity(info.root):'';
    const choice=prefs();
    automatic=!!(key&&choice?.key===key&&choice.pack===pack()&&!offline);
    localOnly=false;
    if(!item.root&&service){
      try{
        const names=await engine.list(item.pack,port);
        const files=Object.fromEntries(item.files.map(x=>[x.id,x.name]));
        FilmFlow.bind(item.pack,files,names);localOnly=true;
      }catch{}
    }
    if(!dirty)el('Root').value=info.root||directory;
    if(item.online)stamp=Date.now();
  }
  async function query(signal){
    if(offline)throw error('offline');
    const latest=await inspect(pack(),true,signal);
    await take(latest);
    draw();
    const headline=latest.changed?say('偵測到相容權重變更','Compatible weight changes found'):say('官方檔案指紋與本機清單相符','The official hashes match the local catalog');
    sayResult(headline+' · '+new Date(latest.at).toLocaleString(lang==='zh'?'zh-TW':'en-US'));
    return latest;
  }
  async function ready(signal,step,mode){
    if(!info||dirty)throw error('model_path');
    if(mode==='latest'){await query(signal);return;}
    const render=mode==='render';
    if(render){
      await connected(signal);
      if(!service)throw error(serviceError||'image_network');
    }
    let files=null;
    if(localOnly&&render)files=Object.fromEntries(info.files.map(v=>[v.id,v.name]));
    else{
      if(!info.root)throw error('model_path');
      const auto=automatic&&!offline;
      const accepted=info;
      if(mode==='auto'||auto&&Date.now()-stamp>=24*3600000){
        try{await query(signal);}
        catch(e){
          // An outage must not discard a verified local set. Never install
          // anything when the user asked for the latest and it is unknown.
          if(!render||signal.aborted||accepted.toCheck||e.code!=='model_network')throw e;
          await take(await inspect(pack(),false,signal));
          if(info.toCheck)throw e;
          sayResult(say('暫時無法連上官方來源，本次沿用已安裝版本。','Upstream unavailable. Using the installed set for this render.'));
          notice(error('film_local'));
        }
      }else if(Date.now()-info.at>20*60*1000){
        await take(await inspect(pack(),info.online,signal));
        if(!auto&&(info.remaining>accepted.remaining||info.files.some((f,i)=>f.sha256!==accepted.files[i].sha256)))throw error('model_changed');
      }
      if(auto&&info.remaining>info.capacity)throw error('model_metadata');
      const chosen=info;
      step({phase:'check'});
      const outcome=await apiModel('prepare',{ticket:chosen.ticket,confirm:true,acceptTerms:true,limit:chosen.remaining,stream:true},signal,
        progress=>{if(!signal.aborted&&!stopped)step(progress);});
      files=outcome.files;
      const fresh=await inspect(pack(),false,signal);
      await take(fresh);
      if(chosen.online)stamp=Date.now();
      draw();
      sayResult(say('整組已驗證','Verified the entire set')+' · '+say('本次下載 ','Downloaded ')+bytes(outcome.bytes)+' · SHA-256');
    }
    if(render){
      const listed=await engine.list(pack(),port,signal);
      return FilmFlow.bind(pack(),files,listed);
    }
  }
  function links(box){
    const repos=[...new Set(info.files.map(f=>f.repo))];
    for(const repo of repos){
      const item=info.files.find(f=>f.repo===repo);
      const href='https://huggingface.co/'+repo+(repo.startsWith('stabilityai/')?'/blob/main/LICENSE.md':'');
      box.append(' ',learnLink(href,(repo.startsWith('stabilityai/')?'SDXL':repo.split('/').at(-1))+' · '+item.license));
    }
  }
  function draw(){
    if(stopped)return;
    const gpu=service?.device||device.gpus?.[0];
    const recommendation=suggestion?say('建議使用','Recommended')+' · '+labels()[suggestion.pack]:'';
    el('GPU').textContent=gpu?.name?.replace(/^NVIDIA GeForce /,'')||say('未偵測到可用顯示卡','GPU not detected');
    el('Memory').textContent=[gpu&&('VRAM '+gib(gpu.total)),device.ram&&('RAM '+gib(device.ram)),
      info?.free!=null?say('磁碟可用 ','Disk free ')+bytes(info.free):''].filter(Boolean).join('  ·  ');
    el('Advice').textContent=recommendation;
    el('Specs').replaceChildren();
    for(const [k,v] of [[say('處理器','Processor'),[device.cpu,device.threads?device.threads+say(' 執行緒',' threads'):''].filter(Boolean).join(' · ')],
      [say('作業系統與記憶體','OS & memory'),[(device.platform==='win32'?'Windows':device.platform),device.arch,device.available?say('可用 ','Free ')+gib(device.available):''].filter(Boolean).join(' · ')],
      [say('使用中的顯示卡','Graphics device'),gpu?[gpu.name,say('可用 ','Free ')+gib(gpu.free)+' / '+gib(gpu.total)].join(' · '):'—'],
      [say('建議依據','Recommendation'),!suggestion?'—':suggestion.limited?say('裝置或記憶體不足，先確認 ComfyUI 能執行影片節點。','Limited resources. Check video node support first.'):
        suggestion.reused?say('已有相容的整組檔案，優先使用以節省下載。','An installed set can avoid an extra download.'):
        suggestion.pack!==suggestion.ideal?say('考量下載空間，改建議較小的模型。','A smaller set fits this drive.'):
        say('依顯示卡記憶體、系統記憶體與模型空間估算，實際負載依場景而定。','Based on VRAM, system RAM and storage. Load varies by scene.')]]){
      el('Specs').append(group('',html('small',k),html('strong',v||'—')));
    }
    el('Service').textContent=service?'ComfyUI '+service.version+' · '+port:'ComfyUI · '+port;
    el('Dot').classList.toggle('ready',!!service);
    el('PathHint').textContent=say('只連接 127.0.0.1。請使用已安裝的 ComfyUI，指定含 checkpoints、vae 等子資料夾的 models。只讀取配備摘要，這些資料不會傳給下載網站。','Connects only to 127.0.0.1. Use your existing ComfyUI models folder with checkpoints and vae. The hardware summary stays on this computer.');
    el('Ready').textContent=dirty?say('有尚未套用的路徑或連接埠。','Apply the changed folder or port first.'):
      !service?say('請先啟動本機 ComfyUI，再按「重新偵測」。可先在下方準備模型。','Start local ComfyUI, then detect again. You can still prepare the models below.'):
      !info?say('請檢查資料夾設定。','Check the models folder.'):
      localOnly?say('使用 ComfyUI 現有模型。請指定模型資料夾以啟用檔案驗證與更新。','Using the connected server’s weights. Choose its folder for verification and updates.'):
      !info.root?say('找不到整組模型。請在下方指定模型資料夾。','Set your models folder below to complete this set.'):
      info.free<info.remaining+info.reserve?say('空間不足，請預留 2 GiB，或選擇輕量方案。','Not enough disk space. Leave 2 GiB free or use Lite.'):
      service.queued>0?say('目前排隊或執行中 ','Jobs ahead or running ')+service.queued:
      info.toCheck?say('缺少部分模型，首次製片會先準備檔案。','Some weights are missing. The first run prepares them.'):
      suggestion?.busy?say('顯示卡可用記憶體偏低，建議先關閉其他繪圖工作。','Low free VRAM. Consider closing other GPU jobs first.'):
      say('已連線，製片前會核對模型與編碼支援。','Connected. Models and codec support are checked before rendering.');
    if(!service)el('Ready').append(' ',learnLink('https://docs.comfy.org/installation/desktop/install',say('ComfyUI 官方安裝教學','ComfyUI installation')));
    el('Root').readOnly=!!info?.locked;
    el('List').replaceChildren();el('Terms').replaceChildren();el('Policy').replaceChildren();
    el('Terms').hidden=true;
    el('Bytes').textContent='';
    el('AutoState').textContent=automatic?say('自動更新已開啟','Auto-update on'):offline?say('離線模式','Offline'):say('手動檢查','Manual checks');
    el('Auto').checked=automatic;
    const prior=prefs();
    el('SavedAuto').hidden=!prior||automatic;
    if(prior&&!automatic)textSaved(prior);
    function textSaved(prior){
      el('SavedLabel').textContent=say('已記住其他自動更新設定，僅在原資料夾及連線模式生效。方案為 ','An auto-update is saved for its original folder when online. Set ')+labels()[prior.pack];
    }
    if(info){
      const found=info.files.filter(f=>f.found).length;
      el('Bytes').textContent=localOnly?say('由 ComfyUI 管理','Managed by ComfyUI'):(found+'/'+info.files.length)+say(' 個檔案 · 需下載 ',' files · to download ')+bytes(info.remaining);
      for(const f of info.files){
        const link=learnLink('https://huggingface.co/'+f.repo+'/tree/'+f.rev,f.name);
        const state=localOnly?say('未驗證','Not verified'):f.verified?say('已驗證','Verified'):f.found?say('已找到，待驗證','Verify on use'):
          f.resume?say('可續傳，已存 ','Resume at ')+bytes(f.resume):f.conflict?say('保留原檔，另存新檔','Keep existing file'):f.changed?say('有更新','Update available'):say('待下載','Missing');
        const pin=html('code','SHA-256 '+f.sha256.slice(0,10)+'…');pin.title=f.sha256;
        link.title=f.folder+'/'+f.path+' · '+f.rev;
        el('List').append(group('',link,pin,html('strong',bytes(f.length)),html('span',state)));
      }
      if(info.toCheck&&!localOnly&&info.root){
        el('Terms').hidden=false;
        el('Terms').append(offline?say('離線模式無法下載缺少的模型。','Offline mode cannot fetch missing files.'):
          say('按下下載表示同意以下模型條款。使用 Hugging Face，預計下載 ','Downloading accepts the model terms below. Hugging Face transfer ')+bytes(info.remaining)+'。');
        links(el('Terms'));
      }
      const details=el('Policy');
      details.append(say('整組 ','Set size ')+bytes(info.total)+' · '+say('保留至少 2 GiB。更新只查 Hugging Face 指定模型的同名相容檔，會保留原檔。開啟自動更新後，每次啟動及間隔一天再製片時檢查，單次上限 ','Keep 2 GiB free. Only same-name compatible updates from these Hugging Face repositories are eligible. Previous versions are kept. Auto-update checks on launch and again after a day on use. Per check limit ')+bytes(info.capacity)+'。');
      links(details);
    }
    el('Prepare').replaceChildren(icon(info?.toCheck?'download':'check'),info?.toCheck?say('同意並下載模型','Accept & download'):say('核對模型檔案','Verify files'));
  }
  function controls(locked){
    const wait=locked||working;
    el('Root').disabled=el('Port').disabled=wait;
    el('Detect').disabled=el('Connect').disabled=wait;
    el('Update').disabled=wait||dirty||!info||offline;
    el('Prepare').disabled=wait||dirty||!info?.root||offline&&!!info?.remaining||
      !!info&&info.free<info.remaining+info.reserve;
    el('Auto').disabled=wait||dirty||!permitted();
    el('Reset').disabled=wait||!suggestion;
    el('Manual').disabled=wait;el('Forget').disabled=wait;el('Keep').disabled=wait;
    if(!wait&&dirty)el('Ready').textContent=say('請按「套用並檢查」確認新設定。','Apply the new settings to continue.');
  }
  return {init,query,ready,detect,draw,controls,open,bytes,canUse,
    get checking(){return working;},get selected(){return info;},get port(){return port;},
    get managed(){return !localOnly;},get system(){return device;},get suggested(){return suggestion;},
    dispose(){stopped=true;queued=null;}};
}
