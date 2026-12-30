'use strict';
function createMediaAgent({shelf,privateCheck,remember,jobs,selectJob,renderJobs,schedule,result,labels,portOf,openStudio}){
  const say=(z,e)=>lang==='zh'?z:e;
  const words={
    media_frame:['請只勾選一個同連接埠、只產生一張圖的前置節點。可另勾選文字角色提供動作提示。','Select exactly one earlier single-image node on the same port. Text roles may supply the motion prompt.'],
    image_frame:['首幀已失效或和預覽不同，已停止送出。請回到來源節點重新取圖。','The first frame expired or no longer matches its preview. Reopen the source and select it again.'],
    image_i2v_model:['需要 Wan 2.2 TI2V 5B、UMT5 XXL 和 Wan 2.2 VAE。請檢查模型與連接埠。','Check the port and install Wan 2.2 TI2V 5B, UMT5 XXL and the Wan 2.2 VAE.'],
    media_photos:['請勾選前面至少一個出圖節點。可使用配色預覽圖、文字產生圖片或匯入的圖片工作流程。','Select at least one earlier image node. Use a palette, text to image or an imported image workflow.'],
    media_captions:['每張圖片對應一行字幕，每行最多 120 個字。行數不可超過圖片數量，不要字幕可留白。','Use at most one caption per image, up to 120 characters per line. Leave blank for no caption.'],
    media_declined:['這次未核准，內容尚未送到 ComfyUI。可單獨重試這個節點。','You declined this step. Nothing was queued. Retry this node when ready.'],
    media_interactive:['含 ComfyUI 節點的團隊需要逐次核准。請從「代理人」頁面執行。','Teams with ComfyUI nodes require interactive approval. Run this team in Agents.'],
    media_pending:['請先查看本次工作。停止追蹤不會中斷 ComfyUI，請確認後再重試。','Check the existing job first. Stopping tracking does not interrupt ComfyUI.'],
    media_failed:['ComfyUI 執行失敗，請在原廠程式檢查模型、記憶體及工作紀錄。','ComfyUI failed. Check its model files, memory and job history.'],
    media_expired:['本分頁已無這項暫存結果，請重新執行。','This temporary result has expired. Run the node again.'],
    media_template:['請選擇含有文字輸入節點的 ComfyUI API 圖片工作流程，並指定要替換的提示詞。','Choose an image API workflow with an editable text input and select a prompt to replace.']
  };
  const names={
    montage:['圖片剪成影片','Image sequence'],cards:['文字卡影片','Title card video'],palette:['配色預覽圖','Color preview'],classic:['文字產生圖片','Text to image'],
    workflow:['匯入圖片工作流程','Image API workflow'],i2v:['圖片轉影片 · Wan 2.2','Image to video · Wan 2.2'],wan:['文字生成影片 · Wan 2.1','Text to video · Wan 2.1']
  };
  const hints={
    i2v:['把一張圖交給 Wan 2.2 TI2V 5B 當首幀。描述你想讓什麼動起來，比例不同時會置中裁切。','Use a single first frame with Wan 2.2 TI2V 5B. Describe the motion. Different aspect ratios are center-cropped.'],
    montage:['依勾選順序使用前面節點的圖片，每張對應一行字幕，可留白。由瀏覽器剪輯，最多 20 張、60 秒，不會再送出繪圖工作。','Uses images from the checked nodes in selection order. One optional caption per image. This browser edits up to 20 images and 60 seconds without resubmitting image jobs.'],
    cards:['每行一張卡，最多 4 行。可在行首加色碼，例如「#175CA7 海邊的早晨」。ComfyUI 製作背景，這個分頁加上文字與轉場，不需下載模型。','One card per line, up to 4. Optional color prefix, e.g. “#175CA7 Morning light”. ComfyUI renders the backgrounds. This tab adds text and transitions. No model files needed.'],
    palette:['從文字擷取前 8 個不重複的色碼，例如 #315BE5。ComfyUI 將它們排成一張圖，不需要模型。','Turn up to 8 unique colors such as #315BE5 into an image. No model files needed.'],
    classic:['請先在 ComfyUI 安裝相容的單檔圖片模型，再讀取清單並選取模型。','Install a compatible single-file checkpoint in ComfyUI, then load the list and select it.'],
    workflow:['選擇匯出的 API 格式 JSON。只有指定的提示詞會被替換，其他提示詞也會列在核准畫面。','Import API-format JSON. Only the chosen prompt is replaced. Other prompts also appear for review.'],
    wan:['固定使用 Wan 2.1 文字生成影片流程。需另備相容的影片模型、文字編碼器和 VAE，會使用較多顯示記憶體。','Uses the Wan 2.1 text-to-video recipe. Supply compatible diffusion, text encoder and VAE weights. Video can require substantial GPU memory.']
  };
  const active=new Map(),recent=new Map(),verified=new Map(),controllers=new Set(),alternatives=new WeakMap();
  let disposed=false;
  const localize=()=>{for(const [k,pair] of Object.entries(words))t.errors[k]=say(...pair);};
  const label=kind=>say(...names[kind]);
  const tag=n=>n.media.kind==='montage'?say('本機剪輯 · ','Local editing · ')+label('montage'):'ComfyUI · '+label(n.media.kind)+' · 127.0.0.1:'+n.media.port;
  const live=n=>active.get(n.id)||'';
  const tool=n=>n.slot==='IMG';
  const isWan=m=>m.kind==='wan'||m.kind==='i2v';
  const notice=()=>say('每個 ComfyUI 節點都要單獨核准。圖片轉影片會將選定的首幀交給同一台本機 ComfyUI。本機剪輯只在分頁取圖。文字角色只會收到成果摘要。停止追蹤不會中斷已送出的工作。','Approve each ComfyUI node separately. Image to video passes the approved frame to the same local ComfyUI. Local edits use images in this tab. Text roles receive summaries only. Stopping tracking does not interrupt a submitted job.');
  function settings(kind='cards',port=portOf()){
    if(kind==='montage')return {kind,shape:'wide',format:'mp4',seconds:3,fit:'contain',transition:'fade'};
    if(!Number.isInteger(port)||port<1024||port>65535)port=8188;
    const base={kind,port};
    const seed=crypto.getRandomValues(new Uint32Array(1))[0];
    if(kind==='cards')return {...base,shape:'wide',format:'mp4',seconds:3};
    if(kind==='classic')return {...base,model:'',width:512,height:512,steps:20,seed};
    if(kind==='i2v'){
      const files=Object.fromEntries(Object.entries(ImageFlow.i2vFiles).map(([k,list])=>[k,list[0]]));
      return {...base,...files,width:832,height:480,steps:25,seed,length:49,format:'mp4',
        negative:'freeze frame, stuttering, camera shake, flicker, distorted shapes, overexposed, blurry, captions, watermark'};
    }
    if(kind==='wan')return {...base,unet:'',clip:'',vae:'',width:832,height:480,steps:30,seed,length:33,format:'mp4'};
    if(kind==='workflow')return {...base,template:'',promptId:''};
    return base;
  }
  function make(id,parents=[],kind='cards'){
    return {id,parents,name:kind==='montage'?label(kind):'ComfyUI · '+label(kind),duty:say('核准後製作並交付。','Render after approval.'),slot:'IMG',media:settings(kind)};
  }
  function templates(){
    return [['comfy-i2v',say('SDXL 產圖 → Wan 2.2 圖片轉影片','SDXL image → Wan 2.2 video')],
      ['comfy-cards',say('文案 → ComfyUI 文字卡影片','Writer → ComfyUI title video')],
      ['comfy-palette',say('配色提案 → ComfyUI 預覽圖','Colors → ComfyUI preview')],
      ['comfy-sequence',say('兩張圖 → 本機剪輯','Two images → Local video')],
      ['comfy-only',say('只用 ComfyUI，不接文字模型','ComfyUI only · no text model')]];
  }
  function preset(id){
    if(id==='comfy-i2v'){
      const still=make('n1',[],'classic');
      Object.assign(still.media,{width:1216,height:704,steps:30,cfg:5.6,model:'sd_xl_base_1.0.safetensors'});
      still.name=say('SDXL 首幀','SDXL first frame');
      return [still,make('n2',['n1'],'i2v')];
    }
    if(id==='comfy-only')return [make('n1')];
    if(id==='comfy-sequence')return [
      {...make('n1',[],'classic'),name:say('第一張圖','First image')},
      {...make('n2',[],'classic'),name:say('第二張圖','Second image')},
      make('n3',['n1','n2'],'montage')];
    const cards=id==='comfy-cards';
    const name=cards?say('短片文案','Video writer'):say('配色設計','Color designer');
    const duty=cards?say('依任務寫 3 行繁體中文短片文案。每行格式為 #RRGGBB、一個空格、一句 16 字以內的字幕。用真實的六位色碼，每行一個畫面。不要標號、程式碼圍欄或解釋。','Write exactly 3 short lines for the requested video. Each starts with a real #RRGGBB color, one space and a caption up to 50 characters. No numbering, fences or commentary.'):
      say('依任務提供 3 到 6 個適合搭配的六位色碼，格式為 #RRGGBB，用空格分隔。','Choose 3–6 matching six-digit #RRGGBB colors for the task, separated by spaces.');
    return [{id:'n1',name,duty,slot:'A',parents:[]},make('n2',['n1'],cards?'cards':'palette')];
  }
  function watchProgress(n,text){
    if(disposed)return;
    active.set(n.id,text);
    for(const e of all('[data-media-progress="'+n.id+'"]'))e.textContent=text;
  }
  function statusText(job){
    if(job.producing)return say('輸出影片 ','Encoding ')+(job.pct||0)+'%';
    if(job.state!=='running')return say(...labels[job.state])+(job.position?' · '+job.position:'');
    const elapsed=Math.max(0,Math.floor((Date.now()-job.started)/1000));
    const time=Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0');
    const steps=job.sampling;
    const status=!steps?say('繪製中','Rendering'):steps.step===steps.total?
      say('處理輸出','Processing output'):say('取樣 ','Sampling ')+steps.step+' / '+steps.total;
    return status+' · '+time;
  }
  function progress(n){
    const p=html('span',live(n),'media-progress caption');p.dataset.mediaProgress=n.id;p.setAttribute('role','status');return p;
  }
  function choice(box,id,title,items,model,key,update){
    const s=select(items,String(model[key]),title);s.id=id;
    s.onchange=()=>{model[key]=typeof model[key]==='number'?Number(s.value):s.value;update();};
    box.append(field(title,s));return s;
  }
  function numeric(box,id,title,model,key,min,max,update){
    const control=inp(model[key],'number');control.id=id;control.min=min;control.max=max;control.step=1;
    control.onchange=()=>{
      const v=Number(control.value);
      if(!Number.isSafeInteger(v)||!control.value||v<min||v>max){
        control.value=model[key];toast(title+' · '+min+' – '+max);return;
      }
      model[key]=v;update();
    };
    box.append(field(title,control));return control;
  }
  const wanMatch={unet:/wan.*(?:t2v|1[._]3b)/i,clip:/umt5/i,vae:/wan.*vae|vae.*wan/i};
  function wanFields(box,m,lists,update,prefix){
    const first=m.kind==='i2v',fps=first?24:16;
    const intro=html('p',say(...hints[m.kind]),'caption');
    const guide=learnLink('https://docs.comfy.org/tutorials/video/wan/'+(first?'wan2_2':'wan-video'),say('查看原廠模型與安裝說明','Model and setup guide'));
    box.append(intro,guide);
    if(first&&lists){
      const missing=Object.keys(ImageFlow.i2vFiles).filter(k=>!lists[k].length);
      if(missing.length)box.append(html('p',say('找不到以下模型，請安裝後重新檢查連線。','Install these missing files, then check the connection again.')+' '+missing.map(k=>ImageFlow.i2vFiles[k][0]).join(' · '),'warning-message'));
    }
    for(const [k,title] of [['unet',say('影片模型','Video model')],['clip',say('文字編碼器','Text encoder')],['vae','VAE']]){
      const names=lists?.[k]||[];
      const menu=[['',lists&&!names.length?say('找不到模型，請先安裝','No model found. Install first'):say('選擇相容模型','Select compatible file')]];
      for(const item of names)menu.push([item,item]);
      if(m[k]&&!names.includes(m[k]))menu.push([m[k],m[k]+say('（待確認）',' (unverified)')]);
      choice(box,prefix+k,title,menu,m,k,update);
    }
    const sizes=group('draw-numbers');
    const wh=select((first?ImageFlow.frameSizes:ImageFlow.videoSizes).map(([w,h])=>[w+'x'+h,w+' × '+h]),m.width+'x'+m.height,say('影片尺寸','Video size'));
    wh.id=prefix+'Size';wh.onchange=()=>{[m.width,m.height]=wh.value.split('x').map(Number);update();};
    sizes.append(field(say('影片尺寸','Video size'),wh));
    choice(sizes,prefix+'Length',say('片長','Length')+' · '+fps+' fps',(first?ImageFlow.frameLengths:ImageFlow.lengths).map(v=>[v,(v/fps).toFixed(2)+say(' 秒',' s')+' · '+v+say(' 格',' frames')]),m,'length',update);
    numeric(sizes,prefix+'Steps',say('取樣步數','Steps'),m,'steps',1,50,update);
    numeric(sizes,prefix+'Seed',say('種子值','Seed'),m,'seed',0,Number.MAX_SAFE_INTEGER,update);
    choice(sizes,prefix+'Format',say('影片格式','Format'),shelf.formats,m,'format',update);
    box.append(sizes,html('p',say('取回暫存影格後，在瀏覽器組成無聲影片。模型名稱只供選擇，請確認版本相容。','This browser assembles temporary frames into a silent clip. Verify that the selected model versions are compatible.'),'caption'));
  }
  function match(m,lists){
    for(const k of ['unet','clip','vae']){
      if(m[k]&&!lists[k].includes(m[k]))m[k]='';
      const likely=lists[k].filter(x=>m.kind==='i2v'?ImageFlow.videoFile('i2v',k,x):wanMatch[k].test(x));
      if(!m[k]&&likely.length===1)m[k]=likely[0];
    }
  }
  function thumbnail(image,forFrame=false){
    const canvas=html('canvas');
    const ratio=forFrame?Math.min(920/image.width,620/image.height,1):Math.min(240/image.width,180/image.height,1);
    canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    return canvas;
  }
  function gallery(list){
    const strip=group('media-strip');
    for(const [i,x] of list.entries()){
      if(!x.image)continue;
      const canvas=thumbnail(x.image);canvas.setAttribute('role','img');canvas.setAttribute('aria-label',x.name+' · '+(i+1));
      const figure=html('figure');figure.append(canvas,html('figcaption',(i+1)+' · '+x.name));strip.append(figure);
    }
    return strip;
  }
  function previewNode(panel,n){
    const r=results.get(n.id),job=r?.mediaJob&&jobs.find(j=>j.job===r.mediaJob);
    if(!job||r.state!=='done'||busy)return;
    const item=group('node-preview');
    if(job.clip){
      const v=html('video');v.src=job.url;v.controls=true;v.playsInline=true;v.preload='metadata';
      v.setAttribute('aria-label',n.name);item.append(v);
    }else if(job.thumbs?.length)item.append(gallery(job.thumbs.map(image=>({name:n.name,image}))));
    const bar=group('row node-preview-bar');
    actions(n,r,bar);
    for(const b of bar.querySelectorAll('button'))b.classList.remove('media-open','media-download','media-to-movie');
    item.append(html('span',r.text,'caption'),bar);panel.append(item);
  }
  function editor(box,n,modified){
    const m=n.media;
    const panel=group('media-settings');panel.id='agentMedia';
    const refresh=()=>{modified();editRole();};
    const menu=group('media-row');
    const kind=select(Object.keys(names).map(k=>[k,label(k)]),m.kind,say('ComfyUI 工作','ComfyUI task'));kind.id='mediaKind';
    kind.onchange=()=>{
      const old=n.media.kind;const next=kind.value;
      if(n.name==='ComfyUI · '+label(old)||n.name===label(old))n.name=next==='montage'?label(next):'ComfyUI · '+label(next);
      const previous=alternatives.get(n)||{saved:new Map(),port:portOf()};
      if(m.port)previous.port=m.port;
      previous.saved.set(old,m);alternatives.set(n,previous);
      const draft=previous.saved.get(next);
      n.media=draft?{...draft,...(next==='montage'?{}:{port:previous.port})}:settings(next,previous.port);refresh();
    };
    menu.append(field(say('要製作什麼','Output'),kind));
    if(m.kind!=='montage'){
      numeric(menu,'mediaPort',say('本機連接埠','Local port'),m,'port',1024,65535,()=>{
        panel.querySelector('.badge')?.remove();modified();if(m.kind==='i2v')editRole();
      });
    }
    const key=m.port+'-'+m.kind;
    const scan=button(say('檢查連線與模型','Check connection & models'),'secondary',async()=>{
      const oldKind=m.kind,oldPort=m.port;
      scan.disabled=true;
      try{
        const state=await inspect(m);
        if(busy||disposed||!scan.isConnected||m.kind!==oldKind||oldPort!==m.port)return;
        verified.set(oldPort+'-'+oldKind,state);
        const before=JSON.stringify(m);
        if(isWan(m))match(m,state);
        if(m.kind==='classic'&&!state.models.includes(m.model))m.model=state.models.length===1?state.models[0]:'';
        if(before!==JSON.stringify(m))modified();
        editRole();
      }catch(e){if(scan.isConnected&&!busy&&m.port===oldPort){verified.delete(oldPort+'-'+oldKind);editRole();toast(message(e));}}
      finally{scan.disabled=false;}
    },'refresh');scan.id='mediaCheck';if(m.kind!=='montage')menu.append(scan);panel.append(menu);
    const found=verified.get(key);
    if(found)panel.append(html('span','ComfyUI '+found.version+' · '+say('已連線','Connected')+' · '+say('排隊中 ','Queue ')+(found.queued??'—'),'badge local'));
    if(!isWan(m))panel.append(html('p',say(...hints[m.kind]),'caption'));
    const extra=group('media-options');
    if(m.kind==='cards'||m.kind==='montage'){
      choice(extra,'mediaShape',say('畫面比例','Shape'),shelf.choices(),m,'shape',modified);
      choice(extra,'mediaSeconds',say('每張停留時間','Per card'),Array.from({length:10},(_,i)=>[i+1,(i+1)+say(' 秒',' s')]),m,'seconds',modified);
      choice(extra,'mediaFormat',say('影片格式','Format'),shelf.formats,m,'format',modified);
      if(m.kind==='montage'){
        choice(extra,'mediaFit',say('照片顯示方式','Photo fit'),[['contain',say('保留全圖','Fit whole image')],['cover',say('滿版裁切','Crop to fill')]],m,'fit',modified);
        choice(extra,'mediaTransition',say('轉場','Transition'),[['fade',say('淡入淡出','Dissolve')],['cut',say('直接切換','Cut')]],m,'transition',modified);
      }
    }else if(m.kind==='classic'){
      const files=found?.models||[];
      const choices=[['',found&&!files.length?say('找不到已安裝的模型','No checkpoints installed'):say('請先檢查連線及選擇模型','Check connection and select a model')],...files.map(x=>[x,x])];
      if(m.model&&!files.includes(m.model))choices.push([m.model,m.model+say('（待確認）',' (unverified)')]);
      choice(panel,'mediaModel',say('圖片模型','Checkpoint'),choices,m,'model',modified);
      const sizes=[[512,512],[768,512],[512,768],[1024,1024],[1216,704],[1280,720],[720,1280],...ImageFlow.frameSizes];
      if(!sizes.some(([w,h])=>w===m.width&&h===m.height))sizes.push([m.width,m.height]);
      const dims=select(sizes.map(([w,h])=>[w+'x'+h,w+' × '+h]),m.width+'x'+m.height,say('圖片尺寸','Image size'));dims.id='mediaSize';
      dims.onchange=()=>{[m.width,m.height]=dims.value.split('x').map(Number);modified();};
      extra.append(field(say('圖片尺寸','Image size'),dims));
      numeric(extra,'mediaSteps',say('取樣步數','Steps'),m,'steps',1,80,modified);
      numeric(extra,'mediaSeed',say('種子值','Seed'),m,'seed',0,Number.MAX_SAFE_INTEGER,modified);
      const cfg=inp(m.cfg??7,'number');cfg.id='mediaCfg';cfg.min=0;cfg.max=40;cfg.step=0.1;
      cfg.onchange=()=>{
        if(!cfg.value||!cfg.validity.valid){cfg.value=m.cfg??7;toast('CFG · 0 – 40');return;}
        m.cfg=Number(cfg.value);modified();
      };
      extra.append(field(say('提示詞引導強度（CFG）','Guidance (CFG)'),cfg));
    }else if(isWan(m)){
      wanFields(panel,m,found,modified,'mediaWan');
    }else if(m.kind==='workflow'){
      const file=inp('','file');file.id='mediaWorkflow';file.accept='.json,application/json';
      file.onchange=async()=>{
        const f=file.files[0];if(!f)return;
        try{
          if(f.size>256*1024)throw error('image_size');
          const parsed=ImageFlow.normalize(await f.text());
          if(!file.isConnected||busy)return;
          if(!parsed.prompts.length)throw error('media_template');
          privateCheck(parsed.graph);
          m.template=JSON.stringify(parsed.graph);m.promptId=(parsed.prompts.find(p=>p.polarity==='positive')||parsed.prompts[0]).node;refresh();
        }catch(e){toast(message(e));}finally{file.value='';}
      };
      panel.append(field(say('選擇 API 格式 JSON','Select API JSON'),file));
      if(m.template){
        const parsed=ImageFlow.normalize(m.template);
        choice(panel,'mediaPromptId',say('將文字帶入哪個節點','Prompt destination'),
          parsed.prompts.map(p=>[p.node,'#'+p.node+' · '+p.text.slice(0,55)]),m,'promptId',modified);
      }
    }
    if(extra.children.length)panel.append(extra);
    if(m.kind==='i2v'||m.kind==='classic'){
      const negative=html('textarea');negative.id=m.kind==='i2v'?'mediaWanNegative':'mediaNegative';negative.rows=2;negative.maxLength=12000;
      negative.value=m.negative||'';negative.onchange=()=>{
        try{privateCheck(negative.value);}catch(e){negative.value=m.negative||'';toast(message(e));return;}
        m.negative=negative.value;modified();
      };
      panel.append(field(say('不想出現的內容（選填）','Negative prompt (optional)'),negative));
    }
    if(m.kind==='montage')panel.append(html('p',say('勾選圖片節點作為畫面。若再勾選文字角色，會將他們的成果帶入字幕欄。','Check image nodes for the visuals. Optionally check text roles to prefill captions.'),'caption'));
    else if(m.kind==='i2v')panel.append(html('p',say('勾選一個前面的圖片節點作為首幀，可再勾選文字角色提供動作提示。未選文字角色時會帶入任務內容，核准前可修改。','Select one earlier image node as the first frame. Selected text roles provide motion instructions, otherwise the task is used. Edit before approval.'),'caption'));
    else panel.append(html('p',say('勾選前面角色，就會使用他們的文字。都不勾選則使用任務內容。送出前可以修改，後續角色只收到成果摘要。','Use the checked roles’ text, or the task when none are selected. Edit before sending. Later roles receive only a summary.'),'caption'));
    previewNode(panel,n);box.append(panel);
  }
  async function inspect(m,signal){
    const info=await api('comfy',{action:'check',port:m.port},signal);
    if(isWan(m))Object.assign(info,await api('comfy',{action:'videoModels',kind:m.kind,port:m.port},signal));
    return info;
  }
  function sourcesFor(n,nodes){
    const photos=[];
    for(const id of n.parents){
      const parent=nodes.find(v=>v.id===id);
      if(!parent||parent.slot!=='IMG')continue;
      if(!['palette','classic','workflow'].includes(parent.media.kind))throw error('media_photos');
      const count=parent.media.kind==='workflow'&&parent.media.template?ImageFlow.normalize(parent.media.template).outputs.length:1;
      for(let index=0;index<count;index++)photos.push({id,name:parent.name,index});
    }
    if(!photos.length)throw error('media_photos');
    MotionClips.sequence(photos.map(()=>({seconds:n.media.seconds})),24);
    return photos;
  }
  function prepareMontage(n,caption){
    const {shape,seconds,format}=n.media;
    const sources=sourcesFor(n,team);
    const inputs=sources.map(({id,index})=>{
      const ref=results.get(id)?.mediaJob;
      const parent=jobs.find(x=>x.job===ref);
      if(!parent||parent.state!=='completed'||index>=parent.count||movie(parent))throw error('media_expired');
      return {job:parent.job,index};
    });
    privateCheck(caption);
    const lines=caption.replaceAll('\r','').split('\n');
    if(lines.length>inputs.length||lines.some(v=>v.length>120))throw error('media_captions');
    const scenes=inputs.map((_,i)=>({seconds,title:(lines[i]||'').trim()}));
    const details=[MotionClips.shape(shape).join(' × ')+' · '+inputs.length+say(' 張',' images')+' · '+seconds*inputs.length+say(' 秒',' s')+' · '+format.toUpperCase(),
      ...sources.map((source,i)=>(i+1)+'. '+source.name+' #'+(source.index+1)+(scenes[i].title?' · '+scenes[i].title:''))].join('\n');
    return {details,inputs,scenes};
  }
  async function fingerprint(bytes){
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  }
  const frameSize=node=>jobs.find(j=>j.job===results.get(node.id)?.mediaJob)?.frame;
  function approvedFrame(n){
    const parent=Flow.frameParent(n,team);
    if(!parent)throw error('media_frame');
    const r=results.get(parent.id);
    const job=jobs.find(j=>j.job===r?.mediaJob);
    if(r?.state!=='done'||!job||job.port!==n.media.port||movie(job)||job.state!=='completed'||
      job.count!==1||!job.frame||!job.thumbs?.[0])throw error('image_frame');
    const {width,height,sha256}=job.frame;
    return {name:parent.name,image:job.thumbs[0],width,height,source:{job:job.job,index:0,sha256}};
  }
  function framePreview(frame,m){
    const {image,width,height,name}=frame;
    let crop;
    try{crop=ImageFlow.frameCrop(width,height,m.width,m.height);}
    catch{return group('first-frame',html('p',t.errors.image_aspect,'warning-message'));}
    const {x,y,w,h}=crop;
    const view=html('canvas'),ratio=Math.min(460/m.width,248/m.height,1);
    view.width=Math.round(m.width*ratio);view.height=Math.round(m.height*ratio);
    const ctx=view.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,view.width,view.height);
    ctx.drawImage(image,x/width*image.width,y/height*image.height,w/width*image.width,h/height*image.height,0,0,view.width,view.height);
    const title=say('首幀預覽','First frame')+' · '+name;
    view.setAttribute('aria-label',title);view.setAttribute('role','img');
    const note=width+' × '+height+' → '+m.width+' × '+m.height+' · '+
      (x||y?say('置中裁切','Center crop')+' '+w+' × '+h:say('保留完整構圖','Full frame'));
    const pane=group('first-frame',view,group('first-description',html('strong',title),html('span',note,'caption')));
    return pane;
  }
  function checkNode(n){
    const m=Flow.media(n.media);
    if(m.kind==='montage'){sourcesFor(n,team);return;}
    if(m.kind==='i2v'){
      if(!Flow.frameParent(n,team))throw error('media_frame');
      if(!m.unet||!m.clip||!m.vae)throw error('image_i2v_model');
    }
    if(m.port===Number(location.port))throw error('port');
    if(m.kind==='classic'&&!m.model||m.kind==='wan'&&(!m.clip||!m.unet||!m.vae))throw error('image_model');
    if(m.kind==='workflow'&&!m.template)throw error('media_template');
    privateCheck(m);
  }
  async function preflight(plan,signal){
    const seen=new Map();
    for(const n of plan.filter(tool)){
      try{await preflightNode(n,signal,seen);}
      catch(e){throw Object.assign(error(typeof e.code==='string'?e.code:'image_network'),{role:n.id});}
    }
  }
  async function preflightNode(n,signal,seen){
      const m=n.media,key=m.port+'-'+(isWan(m)?m.kind:'image');
      if(m.format){
        const [width,height]=isWan(m)?[m.width,m.height]:MotionClips.shape(m.shape);
        if(!await ClipCodec.support({format:m.format,width,height,fps:m.kind==='wan'?16:24,detailed:m.kind==='i2v'}))throw error('movie_codec');
      }
      if(m.kind==='montage')return;
      if(!seen.has(key))seen.set(key,await inspect(m,signal));
      const info=seen.get(key);
      if(m.kind==='classic'&&!info.models.includes(m.model))throw error('image_model');
      if(isWan(m)&&['unet','clip','vae'].some(k=>!info[k].includes(m[k])))throw error(m.kind==='i2v'?'image_i2v_model':'image_model');
  }
  function prepare(m,input,frame){
    privateCheck(input);
    const base={port:m.port,save:false,confirm:true};
    const caption=input.trim();
    let parsed,scenes,info='',settings;
    if(m.kind==='cards'){
      scenes=MotionClips.parse(caption).map(x=>({...x,seconds:m.seconds}));
      const [w,h]=MotionClips.shape(m.shape);
      parsed=ImageFlow.cards(scenes.map(x=>x.color),w,h);
      info=w+' × '+h+' · '+scenes.length+say(' 個畫面',' scenes')+' · '+(m.seconds*scenes.length)+say(' 秒',' s')+' · '+m.format.toUpperCase()+
        '\n'+say('只送出背景色與尺寸，文字在這個分頁合成。','Only colors and sizes go to ComfyUI. Text is drawn in this tab.')+'\n'+scenes.map(s=>s.color+' '+s.title).join('\n');
    }else if(m.kind==='palette'){
      const colors=ImageFlow.colorsFrom(caption);
      parsed=ImageFlow.normalize(ImageFlow.palette(colors));
      info='1200 × 400 · '+colors.join(' ');
    }else if(m.kind==='classic'){
      parsed=ImageFlow.normalize(ImageFlow.classic({...m,positive:caption}));
      info=m.width+' × '+m.height+' · '+m.steps+say(' 步',' steps')+' · CFG '+(m.cfg??7)+' · Seed '+m.seed;
    }else if(m.kind==='workflow'){
      if(!caption||caption.length>12000)throw error('image_prompt');
      const {graph}=ImageFlow.normalize(m.template);
      graph[m.promptId].inputs.text=caption;parsed=ImageFlow.normalize(graph);
      info=Object.keys(graph).length+say(' 個內建節點，替換提示詞 #',' native nodes. Replace prompt #')+m.promptId;
    }else{
      const {kind,port,format,...opts}=m;
      settings={...opts,positive:caption};
      parsed=kind==='i2v'?ImageFlow.wanImage(settings):ImageFlow.wan(settings);
      info=m.width+' × '+m.height+' · '+m.length+say(' 格',' frames')+' · '+parsed.video.fps+' fps · '+m.steps+say(' 步',' steps')+' · Seed '+m.seed+' · '+m.format.toUpperCase();
      if(kind==='i2v'){
        if(!frame?.source)throw error('image_frame');
        ImageFlow.frameCrop(frame.width,frame.height,m.width,m.height);
        info+='\n'+say('首幀來自 ','First frame from ')+frame.name+' · SHA-256 '+frame.source.sha256+
          '\n'+say('核准後將這張 PNG 放到本機暫存，實際檔名會隨機產生。','After approval this PNG is copied to local temporary storage under a random name.');
      }
    }
    privateCheck(parsed.graph);
    const details=[info,...parsed.models.map(p=>'#'+p.node+' · '+p.value),
      ...parsed.prompts.map(p=>'#'+p.node+' · '+p.text)].join('\n');
    const payload=frame?{...base,action:'i2v',source:frame.source,settings}:settings?{...base,action:'video',settings}:{...base,action:'submit',graph:parsed.graph};
    return {details,scenes,graph:parsed.graph,payload};
  }
  function review(n,input,signal){
    const modal=$('mediaReview'),m=n.media,local=m.kind==='montage';
    if(signal.aborted||disposed||modal.open)throw error('cancelled');
    const frame=m.kind==='i2v'?approvedFrame(n):null;
    const text=html('textarea');text.id='mediaInput';text.rows=5;text.autocomplete='off';text.value=input;
    const sources=n.parents.map(id=>team.find(x=>x.id===id)?.name).join(' + ')||t.task;
    const route=html('p',tag(n)+'\n'+say('內容來自 ','Input from ')+sources,'caption');
    const preview=html('pre');preview.id='mediaSummary';
    const json=html('details'),body=html('pre');
    json.append(html('summary',say('檢查實際節點與參數','Inspect nodes and settings')),body);
    const reject=button(say('這次不送出','Decline'),'secondary',()=>modal.close('no'));reject.id='mediaDecline';
    const approve=button(local?say('核准並剪輯','Approve and edit'):say('核准並送出','Approve and queue'),'primary',()=>modal.close('yes'),'play');approve.id='mediaApprove';
    const hint=local?say('只會取回上面列出的暫存圖片，在這個分頁加上字幕。','Only the listed temporary images will be retrieved. This tab adds the captions.'):say('請只連到可信任的本機 ComfyUI。會使用這台電腦的運算資源，原廠程式可能保留提示詞、歷程和暫存檔。','Use a trusted local ComfyUI instance. The job uses local compute and ComfyUI may retain prompts, history and temporary files.');
    const prior=recent.get(n.id);
    const title=html('h2',say('核准節點','Review node')+' · '+n.name);title.id='mediaHeading';
    modal.replaceChildren(title,route,html('p',say(...hints[m.kind]),'caption'),
      field(frame?say('動作與鏡頭，可先修改','Motion and camera instructions'):local?say('每行一則字幕（選填）','One caption per line (optional)'):say('本次使用的文字，可先修改','Review or edit this input'),text),preview,json,html('p',hint,'caption'));
    if(frame)text.parentElement.before(framePreview(frame,m));
    if(local){
      const list=sourcesFor(n,team).map(({id,index,name})=>{
        const src=jobs.find(x=>x.job===results.get(id)?.mediaJob);
        return {name,image:src?.thumbs?.[index]};
      });
      text.parentElement.before(gallery(list));
    }
    if(prior&&!prior.finished)modal.append(html('p',t.errors.media_pending,'warning-message'));
    modal.append(group('row media-decisions',reject,approve));
    let prepared;
    const update=()=>{
      try{
        prepared=local?prepareMontage(n,text.value):prepare(m,text.value,frame);
        body.textContent=JSON.stringify(prepared.graph,null,2);preview.textContent=prepared.details;
        preview.className='media-summary';approve.disabled=false;json.hidden=local;
      }catch(e){
        prepared=null;preview.textContent=message(e);preview.className='warning-message';approve.disabled=true;json.hidden=true;body.textContent='';
      }
    };
    text.oninput=update;update();
    const stop=()=>{if(modal.open)modal.close('stop');};
    return new Promise((resolve,reject)=>{
      modal.onclose=()=>{
        signal.removeEventListener('abort',stop);
        modal.onclose=null;modal.replaceChildren();
        if(signal.aborted||disposed)reject(error('cancelled'));
        else if(modal.returnValue!=='yes'||!prepared)reject(error('media_declined'));
        else resolve(prepared);
      };
      modal.returnValue='no';signal.addEventListener('abort',stop,{once:true});
      modal.showModal();modal.scrollTop=0;$('mediaDecline').focus({preventScroll:true});
    });
  }
  const done=signal=>{if(signal?.aborted||disposed)throw error('cancelled');};
  function delay(signal,ms){
    return new Promise((resolve,reject)=>{
      done(signal);
      const abort=()=>{clearTimeout(timer);reject(error('cancelled'));};
      const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);
      signal.addEventListener('abort',abort,{once:true});
    });
  }
  async function bitmap(job,index,signal){
    const input=job.local?job.inputs[index]:{job:job.job,index};
    const value=await api('comfy',{action:'image',job:input.job,index:input.index},signal);
    done(signal);
    const bytes=Uint8Array.from(atob(value.png),c=>c.charCodeAt(0));
    if(!movie(job)&&job.count===1)job.frame={width:value.width,height:value.height,sha256:await fingerprint(bytes)};
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    if(disposed||signal?.aborted){image.close();throw error('cancelled');}
    if(image.width!==value.width||image.height!==value.height){image.close();throw error('movie_output');}
    return image;
  }
  function release(job){
    job.control?.abort();
    if(job.url)URL.revokeObjectURL(job.url);
    job.url='';job.clip=null;
  }
  async function produce(job,signal=null,notify=()=>{}){
    if(job.producing||!job.finished||job.state!=='completed')throw error('media_pending');
    const control=new AbortController();controllers.add(control);job.control=control;
    const combined=signal?AbortSignal.any([signal,control.signal]):control.signal;
    const loaded=[];
    try{
      job.producing=true;job.error='';job.pct=0;renderJobs();result();
      const update=(n,total)=>{
        const pct=Math.floor(n/total*100);
        if(job.pct===pct)return;
        job.pct=pct;
        const text=say('輸出影片 ','Encoding ')+pct+'%';
        notify(text);
        if(pct%5===0)renderJobs();
        if($('clipProgress')?.dataset.job===job.job)$('clipProgress').textContent=text;
      };
      let next;
      if(job.mode==='cards'||job.local){
        if(job.count!==job.scenes.length)throw error('movie_output');
        const [width,height]=MotionClips.shape(job.shape);
        for(let i=0;i<job.count;i++){
          let image=await bitmap(job,i,combined);
          if(job.local&&image.width*image.height>1600000){
            const source=image;
            try{
              const k=Math.sqrt(1600000/(source.width*source.height));
              image=await createImageBitmap(source,{resizeWidth:Math.max(1,Math.round(source.width*k)),resizeHeight:Math.max(1,Math.round(source.height*k)),resizeQuality:'high'});
            }finally{source.close();}
          }
          loaded.push({...job.scenes[i],image});
          if(!job.local&&(width!==image.width||height!==image.height))throw error('movie_output');
        }
        next=await MotionClips.render(loaded,{format:job.format,shape:job.shape,depth:720,fps:24,motion:true,transition:job.transition||'fade',fit:job.fit||'cover'},update,combined);
      }else{
        const {width,height,count,fps}=job.video;
        const format=job.format;
        const blob=await ClipCodec.encode({format,width,height,count,fps,detailed:job.mode==='i2v',signal:combined,progress:update,draw:async(ctx,i)=>{
          const image=await bitmap(job,i,combined);
          try{ctx.drawImage(image,0,0);}finally{image.close();}
        }});
        next={blob,width,height,count,fps,format};
      }
      done(combined);
      if(job.url)URL.revokeObjectURL(job.url);
      job.clip=next;job.encoded=true;job.url=URL.createObjectURL(next.blob);
      // Rebuild an older video from the temporary frames on demand instead of
      // pinning many large blobs for the lifetime of a busy workbench.
      let bytes=next.blob.size;
      for(const j of jobs)if(j!==job&&j.clip){
        bytes+=j.clip.blob.size;
        if(bytes>128*1024*1024)release(j);
      }
      return next;
    }catch(e){
      job.error=typeof e.code==='string'?e.code:'movie_encode';
      if(job.error==='image_output')job.error='movie_output';
      throw error(job.error);
    }finally{
      for(const s of loaded)s.image.close();
      job.producing=false;job.control=null;controllers.delete(control);renderJobs();result();
    }
  }
  function movie(job){return ['cards','wan','i2v','montage'].includes(job?.mode);}
  function toMovie(job){
    const add=button(job.mode==='cards'?say('編輯文字卡與旁白','Edit cards & narration'):
      job.count===1?say('加入影片','Add to video'):say('全部加入影片','Add all to video'),'secondary',async()=>{
      const images=[];
      try{
        if(shelf.working())throw error('movie_busy');
        add.disabled=true;
        for(let i=0;i<job.count;i++){
          const image=await bitmap(job,i,lifetime.signal);
          images.push({...job.scenes?.[i],image});
        }
        if(!add.isConnected||busy||pending)return;
        shelf.addShots(images);
      }catch(e){toast(message(e));}
      finally{for(const item of images)item.image.close();add.disabled=false;}
    },'play');
    add.classList.add('media-to-movie');return add;
  }
  function display(job,panel){
    if(job.producing){
      const p=html('span',say('輸出影片 ','Encoding ')+job.pct+'%','caption');p.id='clipProgress';p.dataset.job=job.job;p.setAttribute('role','status');
      panel.append(group('row spread',p,button(say('取消輸出','Cancel export'),'secondary',()=>job.control?.abort(),'stop')));return;
    }
    if(job.clip)panel.append(shelf.movieView(job.clip,job.url,'modelbridge-'+job.stamp,'clipPlayer'));
    else panel.append(html('p',say('可使用本次暫存影格組成影片，不必重新執行 ComfyUI。','Build from existing frames without resubmitting to ComfyUI.'),'caption'));
    const format=select(shelf.formats,job.format,say('輸出格式','Video format'));format.id='clipFormat';
    const build=button(job.clip?say('另存影片','Re-encode'):say('組成影片','Build video'),'secondary',async()=>{
      job.format=format.value;
      try{await produce(job);}catch(e){toast(message(e));}
    },'play');build.id='clipBuild';
    panel.append(group('row movie-rebuild',format,build));
    if(job.mode==='cards'||job.local)panel.append(toMovie(job));
  }
  async function run(n,input,signal){
    let submitted;
    try{
      watchProgress(n,say('等候核准','Review input'));
      const prepared=await review(n,input,signal);
      done(signal);
      const m=n.media;
      watchProgress(n,say('送出中','Submitting'));
      // Keep a returned receipt even when tracking is stopped during submit.
      const local=m.kind==='montage';
      const state=local?{job:crypto.randomUUID(),count:prepared.inputs.length,started:Date.now(),finished:Date.now(),state:'completed'}:
        await api('comfy',{...prepared.payload,requestId:crypto.randomUUID()});
      if(disposed)throw error('cancelled');
      const job=remember(state,m.kind,m.port,{owner:n.name,managed:true,shape:m.shape,scenes:prepared.scenes,format:m.format,local,inputs:prepared.inputs,fit:m.fit,transition:m.transition});
      submitted=job.job;recent.set(n.id,job);
      try{
        const start=Date.now();let lost=0;
        while(!job.finished){
          done(signal);
          if(Date.now()-start>60*60*1000)throw error('media_pending');
          watchProgress(n,statusText(job));
          const status=await api('comfy',{action:'status',job:job.job},signal);
          Object.assign(job,status);renderJobs();
          if(job.state==='unknown'&&++lost>=5)throw error('media_pending');
          if(!job.finished)await delay(signal,job.state==='running'?1200:650);
        }
        if(job.state!=='completed')throw error('media_failed');
        let text;
        if(movie(job)){
          const clip=await produce(job,signal,v=>watchProgress(n,v));
          text=(m.kind==='i2v'?say('已用指定首幀完成影片','Video created from the selected first frame'):say('已完成影片','Video created'))+' · '+clip.format.toUpperCase()+' · '+shelf.details(clip);
        }else{
          const parts=[];job.thumbs=[];
          for(let i=0;i<job.count;i++){
            watchProgress(n,say('核對圖片 ','Verifying image ')+(i+1)+' / '+job.count);
            const image=await bitmap(job,i,signal);
            try{parts.push(image.width+' × '+image.height);job.thumbs.push(thumbnail(image,job.count===1));}finally{image.close();}
          }
          text=say('已完成圖片','Images created')+' · '+job.count+say(' 張',' total')+' · '+parts.join(', ')+' px';
        }
        if(local)job.finished=Date.now();
        return {text,mediaJob:job.job};
      }finally{job.managed=false;renderJobs();schedule();}
    }catch(e){
      const code=e.code==='image_output'&&isWan(n.media)?'movie_output':e.code==='connect'?'image_uncertain':typeof e.code==='string'?e.code:'media_failed';
      throw Object.assign(error(code),submitted?{mediaJob:submitted}:{});
    }finally{active.delete(n.id);}
  }
  function actions(n,r,bar){
    if(r.state==='running'){bar.append(progress(n));return;}
    const job=r.mediaJob&&jobs.find(j=>j.job===r.mediaJob);
    if(!job){
      if(r.mediaJob)bar.append(html('span',t.errors.media_expired,'caption'));
      return;
    }
    const view=button(movie(job)?say('查看影片','View video'):say('預覽與另存','Preview & export'),'secondary',()=>{
      openStudio(job);selectJob(job);$('drawOutput').scrollIntoView({block:'center'});
    },'eye');view.classList.add('media-open');bar.append(view);
    if(job.state==='completed'&&!['wan','i2v'].includes(job.mode)&&!job.producing)bar.append(toMovie(job));
    if(!busy&&r.state==='done'&&job.frame&&job.count===1&&!movie(job)&&team.length<Flow.maxRoles){
      const next=button(say('用這張圖做 Wan 影片','Animate with Wan'),'secondary',()=>appendTool(n,'i2v'),'play');
      next.classList.add('media-to-wan');bar.append(next);
    }
    if(job.clip){
      const get=button(say('下載 ','Download ')+job.clip.format.toUpperCase(),'primary',()=>shelf.download(job.clip,'modelbridge-'+job.stamp),'download');
      get.classList.add('media-download');bar.append(get);
    }else if(!movie(job)&&job.state==='completed'){
      const get=button(say('下載 PNG','Download PNG'),'secondary',async()=>{
        try{
          const value=await api('comfy',{action:'image',job:job.job,index:0});
          save('modelbridge-'+job.stamp+'.png',Uint8Array.from(atob(value.png),c=>c.charCodeAt(0)),'image/png');
        }catch(e){toast(message(e));}
      },'download');
      if(job.count===1){get.classList.add('media-download');bar.append(get);}
    }else if(!job.finished)bar.append(html('span',t.errors.media_pending,'caption'));
  }
  function dispose(){
    disposed=true;
    for(const control of controllers)control.abort();
    for(const j of jobs)release(j);
    if($('mediaReview').open)$('mediaReview').close('stop');
    active.clear();recent.clear();verified.clear();
  }
  return {localize,settings,make,templates,preset,tool,label,tag,notice,editor,wanFields,match,checkNode,preflight,run,actions,
    progress,statusText,release,movie,display,produce,toMovie,fingerprint,frameSize,framePreview,dispose};
}
