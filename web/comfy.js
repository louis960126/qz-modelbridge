'use strict';
function createStudio(){
  const say=(z,e)=>lang==='zh'?z:e;
  const words={
    image_graph:['請選擇有效的 ComfyUI API 工作流程 JSON。','Choose valid ComfyUI API workflow JSON.'],
    image_canvas:['這是畫布檔。請在 ComfyUI 用「匯出 API 格式」另存 JSON。','This is a canvas. Use Export (API) in ComfyUI and select the saved JSON.'],
    image_module:['缺少可信任的內建節點，或伺服器回報了外部服務節點。請檢查原廠版本及節點。','A required built-in node is missing, unverified or uses an external service. Check the official node definitions.'],
    image_node:['工作流程含未支援的節點或欄位。請移除外掛、付費雲端節點與檔案讀取節點。','Unsupported node or field. Remove plugins, paid partner nodes and file readers.'],
    image_link:['節點連線不完整、有循環或有未使用的節點，請檢查輸出與接線。','Check for broken links, cycles, unused nodes and output types.'],
    image_size:['請縮小工作流程或圖片。單邊最多 2048 像素，一次一張，最多 48 個節點。','Reduce the graph or image. Use at most 2048 px per side, one image per batch and 48 nodes.'],
    image_output:['需要 1 到 4 個圖片輸出，每個輸出一張 PNG。','Use 1–4 image outputs with a single PNG per output.'],
    image_color:['請輸入 1 到 8 個六位 HEX 色碼，例如 #315BE5。','Enter 1–8 six-digit HEX colors such as #315BE5.'],
    image_value:['請檢查尺寸、步數、取樣器及節點參數是否在支援範圍。','Check dimensions, steps, sampler and other node parameters.'],
    image_model:['請選擇已安裝的 .safetensors 模型檔。請從本機提供的模型清單選取。','Choose compatible installed .safetensors weights listed by the local node.'],
    image_seed:['種子需為 0 到 9007199254740991 的整數，請先在 ComfyUI 修正。','Set the seed to an integer from 0 to 9007199254740991 in ComfyUI.'],
    image_prompt:['請先輸入想要的畫面。','Enter a positive prompt first.'],
    image_network:['無法確認本機 ComfyUI。請先啟動它並核對連接埠。','Could not verify local ComfyUI. Start it and check the port.'],
    image_uncertain:['無法確認 ComfyUI 是否收到工作。請先檢查排隊清單，避免重複送出。','Submission unconfirmed. Check the ComfyUI queue before retrying.'],
    image_rejected:['ComfyUI 未接受這份工作流程。請核對各節點的模型、尺寸與參數。','ComfyUI rejected the graph. Check model, dimensions and node parameters.'],
    image_png:['不是可安全預覽的 PNG，或原暫存檔已失效。','Image is not a supported PNG or the temporary file is gone.'],
    image_job:['本分頁找不到這項工作或圖片尚未完成。','This job is unavailable in this tab or the image is not ready.'],
    image_private:['內容可能含金鑰，請先移除再繼續。','Remove possible credentials before continuing.'],
    image_connect:['請先按上方的「檢查連線」。','Check the local connection first.'],
    image_file:['請選取 12 MiB 以下、最多 3200 萬像素的 PNG、JPEG 或 WebP 圖片。','Choose a PNG, JPEG or WebP up to 12 MiB and 32 megapixels.'],
    image_upload:['本機暫存未回傳相同檔名與類型。未送出後續圖片與影片工作。','The local temporary upload could not be verified. No rendering was queued.'],
    image_duplicate:['尺寸重複，請選擇不同的輸出尺寸。','Choose different sizes for the outputs.'],
    image_aspect:['來源與輸出比例差異太大，請選擇等比例縮放並補邊。','These aspect ratios are too different to crop. Use Fit and pad.']
  };
  const modes={i2v:['圖片轉影片 · Wan 2.2','Image to video · Wan 2.2'],montage:['圖片剪成影片','Image sequence'],wan:['文字生成影片 · Wan 2.1','Text to video · Wan 2.1'],cards:['文字卡影片','Title card video'],classic:['文字產生圖片','Text to image'],palette:['配色預覽圖','Color palette'],resize:['調整圖片尺寸','Resize image'],workflow:['匯入工作流程','Import workflow']};
  const labels={queued:['排隊中','Queued'],running:['繪製中','Rendering'],completed:['完成','Complete'],
    unknown:['待確認','Unconfirmed'],failed:['執行失敗','Failed'],removed:['已取消排隊','Removed from queue']};
  let mode='classic',port=8188,connection=null,checking=false,posting=false,checkError='',disposed=false;
  let model='',positive='',negative='',colors='#15203B #315BE5 #89A6FF #50C7AA #FFE4A0',seed=roll(),steps=20,cfg=7;
  let dims={classic:[512,512],palette:[1200,400],resize:[960,540]},file=null,target='',saveOutput=false;
  let sourcePic=null,sourceEpoch=0,sourceBusy=false,fit='pad',background='#FFFFFF',invert=false;
  const selectedSizes=new Set(['square']);
  const fixedSizes={square:[1080,1080],wide:[1280,720],portrait:[1080,1920],post:[1080,1350],share:[1200,630]};
  const sizeNames={square:['方形','Square'],wide:['橫式','Landscape'],portrait:['直式','Portrait'],post:['貼文','Post'],share:['連結預覽','Link card'],custom:['自訂','Custom']};
  const fitNames={pad:['等比例縮放並補邊','Fit and pad'],center:['置中裁切','Crop to fill'],stretch:['拉滿畫面（可能變形）','Stretch to fill']};
  let timer,sequence=0,picture=null,selected=null,imageIndex=0,reading=false,failure='';
  const origins={};
  const jobs=[];
  let section='images',videoModels=null,imageMode='classic',firstFrame=null,frameReading=false,frameEpoch=0;
  const videoMode=kind=>kind==='wan'||kind==='i2v';
  const prompts={wan:{text:'',negative:''},i2v:{text:'',negative:''}};
  const shelf=createMovieShelf({goToMovie:()=>{
    if(current!=='comfy'){section='movie';showPage('comfy');}
    else chooseSection('movie');
  },privateCheck});
  const agent=createMediaAgent({shelf,privateCheck,remember,jobs,selectJob,renderJobs,schedule,result,labels,
    portOf:()=>port,openStudio:job=>{
      if(videoMode(job.mode)){section='video';mode=job.mode;wan=recipes[mode];}
      else{section='images';mode=job.mode==='cards'||job.local?imageMode:job.mode;}
      showPage('comfy');
    }});
  const recipes={wan:agent.settings('wan',port),i2v:agent.settings('i2v',port)};
  prompts.i2v.negative=recipes.i2v.negative;
  let wan=recipes.wan;
  function tabs(){
    const tabs=$('mediaTabs');tabs.replaceChildren();
    for(const [id,zh,en,ic] of [['images','圖片工具','Image tools','image'],['movie','照片做影片','Photo video','play'],['video','AI 生成影片','AI video','box']]){
      const b=button(say(zh,en),'secondary',()=>chooseSection(id),ic);b.id='media-'+id;
      b.setAttribute('aria-pressed',String(id===section));b.disabled=posting||checking;tabs.append(b);
    }
    $('moviePanel').hidden=section!=='movie';$('comfyTools').hidden=section==='movie';
  }
  function leave(){
    shelf.leave();
    $('drawOutput')?.querySelectorAll('video').forEach(v=>v.pause());
  }
  function chooseSection(next){
    if(checking||posting||frameReading)return;
    leave();
    if(section==='images'&&!videoMode(mode))imageMode=mode;
    section=next;mode=section==='video'?wan.kind:imageMode;failure='';
    if(selected&&next!=='movie'&&(next==='video')!==videoMode(selected.mode)){
      resetPicture();selected=jobs.find(job=>videoMode(job.mode)===(next==='video'))||null;
    }
    show();$('media-'+next).focus({preventScroll:true});
  }
  function remember(state,mode,port,extra={}){
    const job={...state,mode,port,stamp:Date.now(),...extra};
    jobs.unshift(job);
    if(jobs.filter(j=>!!j.local===!!job.local).length>(job.local?8:24)){
      const i=jobs.findLastIndex(j=>!!j.local===!!job.local&&j.finished&&!j.managed&&!j.producing);
      if(i>=0){const old=jobs.splice(i,1)[0];agent.release(old);if(selected===old){selected=null;resetPicture();}}
    }
    renderJobs();return job;
  }
  function setFrame(frame){
    firstFrame=frame;failure='';
    if(frame){
      const [width,height]=ImageFlow.bestSize(frame.width,frame.height);
      Object.assign(recipes.i2v,{width,height});
    }
  }
  async function pickFrame(file){
    if(!file||posting||frameReading)return;
    const ticket=++frameEpoch;
    frameReading=true;setFrame(null);form();
    let bitmap;
    try{
      bitmap=await photoBitmap(file);
      if(disposed||ticket!==frameEpoch)return;
      const {canvas}=raster(bitmap);
      setFrame({image:canvas,width:canvas.width,height:canvas.height,name:say('選取的本機圖片','Local image')});
    }catch{if(!disposed&&ticket===frameEpoch)failure='image_file';}
    finally{
      bitmap?.close();
      if(!disposed&&ticket===frameEpoch){frameReading=false;form();}
    }
  }
  function framePicker(box){
    const input=inp('','file');input.id='firstFrameFile';input.hidden=true;input.accept='image/png,image/jpeg,image/webp';
    input.onchange=()=>pickFrame(input.files?.[0]);
    const add=button(frameReading?t.reading:firstFrame?say('換一張圖','Change image'):say('選擇首幀圖片','Choose first frame'),'secondary',()=>input.click(),'image');
    add.id='chooseFirstFrame';add.disabled=frameReading;
    const row=group('row',input,add,html('span','PNG · JPG · WebP · 12 MiB','caption'));
    const pane=group('frame-source',row);pane.id='framePicker';
    if(firstFrame){
      const remove=button(say('移除首幀','Remove frame'),'text red',()=>{setFrame(null);form();});
      remove.id='removeFirstFrame';row.append(remove);
      pane.append(agent.framePreview(firstFrame,wan));
      if(firstFrame.source&&firstFrame.port!==port)pane.append(html('p',say('請切回這張圖原本使用的連接埠 ','Return to this image’s original port ')+firstFrame.port,'warning-message'));
    }else pane.append(html('p',say('也可以在圖片預覽按「用這張圖做 Wan 影片」。選取的檔案會在本分頁轉成 PNG，核准後才送出。','Or use “Animate with Wan” in an image preview. Selected files are converted to PNG in this tab and sent only after approval.'),'caption'));
    box.append(pane);
  }
  function wanForm(box){
    const first=mode==='i2v',controls=group('row draw-tabs');
    for(const id of ['wan','i2v']){
      const b=button(say(...modes[id]),'secondary',()=>{
        if(checking||posting||frameReading||id===mode)return;
        mode=id;wan=recipes[id];failure=checkError='';header();form();result();
        $('mode-'+id).focus({preventScroll:true});
      });
      b.id='mode-'+id;b.setAttribute('aria-pressed',String(id===mode));b.disabled=checking||posting||frameReading;controls.append(b);
    }
    box.append(controls);
    if(first)framePicker(box);
    const list=videoModels?.port===port&&videoModels.kind===mode?videoModels:null;
    if(!list||!list.unet.length||!list.clip.length||!list.vae.length){
      const tip=group('draw-tip',html('p',!list?say('請先按「檢查連線」讀取這台電腦上的模型。','Check the connection to read local models.'):
        say('這台 ComfyUI 尚未備齊所需模型。也可以先用照片和文字卡做影片。','This ComfyUI installation is missing model files. You can still create a video with photos and titles.')));
      if(!first)tip.append(button(say('改用照片做影片','Use photos instead'),'text',()=>chooseSection('movie'),'play'));box.append(tip);
    }
    const p=prompts[mode];
    const entry=text('videoPrompt',p.text,v=>p.text=v,3);
    if(first)entry.placeholder=say('例如，鏡頭緩緩向前，瀑布水花飛濺，漣漪向外擴散。','For example, slowly move the camera forward as water splashes and ripples spread.');
    box.append(field(first?say('描述動作與鏡頭','Describe motion and camera'):say('描述場景、動作與鏡頭','Scene, movement and camera'),entry),
      field(say('不想出現的內容（選填）','Negative prompt (optional)'),text('videoNegative',p.negative,v=>p.negative=v,2)));
    agent.wanFields(box,wan,list,()=>{
      if(first&&firstFrame)$('framePicker')?.querySelector('.first-frame')?.replaceWith(agent.framePreview(firstFrame,wan));
      refreshSummary();
    },'wan');
  }
  function roll(){return crypto.getRandomValues(new Uint32Array(1))[0];}
  function localize(){shelf.localize();agent.localize();for(const [key,value] of Object.entries(words))t.errors[key]=say(...value);}
  const call=(action,data)=>api('comfy',{action,...data});
  const title=(ic,txt)=>{const n=html('h2');n.append(icon(ic),txt);return n;};
  const known=()=>connection&&connection.port===port;
  function warning(code){return code?message({code}):'';}
  function privateCheck(data){
    const s=JSON.stringify(data);
    if(ImageFlow.looksPrivate(s)||
      ids().some(id=>slots[id].key.trim()&&s.includes(JSON.stringify(slots[id].key.trim()).slice(1,-1))))throw error('image_private');
  }
  function number(id,value,min,max,change,step=1){
    const field=inp(value,'number');field.id=id;field.min=min;field.max=max;field.step=step;
    field.oninput=()=>{change(field.value===''?NaN:Number(field.value));refreshSummary();};
    return field;
  }
  function text(id,value,update,rows=4){
    const box=html('textarea');box.id=id;box.value=value;box.rows=rows;box.autocomplete='off';box.spellcheck=false;box.maxLength=12000;
    box.oninput=()=>{update(box.value);refreshSummary();};return box;
  }
  function header(){
    if(disposed)return;
    tabs();
    const n=inp(port,'number');n.min=1024;n.max=65535;n.id='imagePort';n.setAttribute('aria-label',t.port);
    const b=button(checking?t.reading:say('檢查連線','Check connection'),'secondary',checkConnection,'refresh');
    b.disabled=checking||posting;b.id='checkComfy';n.disabled=checking||posting;
    const detail=html('span','','caption');detail.id='imageConnection';detail.setAttribute('role','status');
    const desc=group('row draw-address',icon('lock'),html('strong',say('本機 ComfyUI','Local ComfyUI')),
      html('span','127.0.0.1','caption'),n,b);
    const row=group('card row spread draw-head',desc,detail);
    n.oninput=()=>{
      port=Number(n.value);checkError='';connection=null;model='';videoModels=null;for(const m of Object.values(recipes))m.unet=m.clip=m.vae='';detail.textContent=say('請重新檢查連線。','Check the new port.');
      detail.classList.remove('bad');form();monitor.paint();
    };
    detail.textContent=checking?say('只讀取版本、模型及排隊數。','Checking version, models and queue.'):checkError?warning(checkError):
      known()?('v'+connection.version+' · '+(videoMode(mode)&&videoModels?.port===port&&videoModels.kind===mode?
          (videoModels.unet.length+say(' 個影片模型候選檔',' diffusion files')+' · '+videoModels.clip.length+say(' 個文字編碼器',' encoders')+' · '+videoModels.vae.length+' VAE'):
          connection.models.length+(connection.more?'+':'')+say(' 個圖片模型',' checkpoints'))+
        ' · '+say('佇列 ','Queue ')+(connection.queued??'—')):say('先啟動 ComfyUI，再確認連接埠。','Start ComfyUI and verify its port.');
    detail.classList.toggle('bad',!!checkError);
    $('comfyHead').replaceChildren(row);
  }
  async function checkConnection(){
    if(checking||posting)return;
    checking=true;checkError='';header();
    try{
      const result=await call('check',{port});
      if(videoMode(mode)){
        videoModels={...await call('videoModels',{port,kind:mode}),port,kind:mode};agent.match(wan,videoModels);
      }
      connection={...result,port};
      if(!model&&result.models.length===1)model=result.models[0];
    }catch(e){checkError=e.code;connection=videoModels=null;}
    finally{checking=false;header();form();monitor.paint();if(current==='comfy')$('checkComfy').focus({preventScroll:true});}
  }
  const modeName=()=>say(...modes[mode]);
  function changeMode(next){if(!posting){section='images';mode=imageMode=next;failure='';tabs();form();$('mode-'+mode).focus({preventScroll:true});}}
  function setSize(box){
    const [w,h]=dims[mode],step=mode==='classic'?8:1;
    box.append(group('draw-numbers',
      field(say('寬度 px','Width px'),number('imgWidth',w,64,2048,v=>dims[mode][0]=v,step)),
      field(say('高度 px','Height px'),number('imgHeight',h,64,2048,v=>dims[mode][1]=v,step))));
  }
  function chooseSeed(box,value,set){
    const input=number('imgSeed',value,0,Number.MAX_SAFE_INTEGER,set);
    const b=button(say('換一個','Randomize'),'secondary',()=>{input.value=roll();set(Number(input.value));refreshSummary();},'refresh');
    box.append(group('row draw-seed',field(say('種子','Seed'),input),b));
  }
  function classic(box){
    const list=known()?connection.models:[];
    const items=[['',say('選擇本機模型','Choose a checkpoint')],...list.map(v=>[v,v])];
    if(model&&!list.includes(model))items.push([model,model+' · '+say('已缺少','Missing')]);
    const choose=select(items,model,'Checkpoint');choose.id='checkpoint';
    choose.onchange=()=>{model=choose.value;refreshSummary();};
    box.append(field('Checkpoint · .safetensors',choose));
    if(known()&&!list.length)box.append(group('draw-tip',
      html('p',say('尚未找到相容的單檔圖片模型。可以匯入使用多個模型檔的工作流程，或先試試不需要模型的配色預覽圖。','No compatible checkpoint is listed. Import a supported workflow with separate weights or make a palette without a model.')),
      button(say('製作配色預覽圖','Create a palette'),'text',()=>changeMode('palette'),'arrow')));
    box.append(field(say('正向提示詞','Positive prompt'),text('drawPrompt',positive,v=>positive=v)),
      field(say('負向提示詞','Negative prompt'),text('drawNegative',negative,v=>negative=v,2)));
    setSize(box);
    box.append(group('draw-numbers',field(say('取樣步數','Steps'),number('imgSteps',steps,1,80,v=>steps=v)),
      field('CFG',number('imgCfg',cfg,0,40,v=>cfg=v,.1))));
    chooseSeed(box,seed,v=>seed=v);
  }
  function swatches(){
    const row=$('palettePreview');if(!row)return;
    const chosen=ImageFlow.colorsFrom(colors);
    row.replaceChildren(...chosen.map((v,i)=>{
      const swatch=inp(v,'color');swatch.setAttribute('aria-label',say('調整顏色 ','Color ')+(i+1));
      const caption=html('small',v);
      swatch.onchange=()=>{
        chosen[i]=swatch.value.toUpperCase();colors=chosen.join(' ');
        $('drawColors').value=colors;caption.textContent=chosen[i];refreshSummary();
      };
      return group('draw-swatch',swatch,caption);
    }));
  }
  async function teamPalette(){
    if(busy||pending||posting)return;
    const nodes=fromTemplate(3);
    for(const [i,n] of nodes.entries())n.slot=team[i]?.slot!=='IMG'&&team[i]?.slot||team.find(x=>x.slot!=='IMG')?.slot||'A';
    nodes.push(agent.make('n4',[nodes.at(-1).id],'palette'));
    const route=nodes.map(n=>n.name+' → '+slotName(n.slot)).join('\n');
    const notice=say('建立配色團隊與 ComfyUI 節點並保留目前任務文字與模型連線。這會替換角色並清除舊成果。請填入品牌、用途與風格，確認連線後再執行。','Set up three text roles and a ComfyUI node. This will replace your team and clear its results. Current task text and connections stay. Enter a brand, use case and mood. Check the routing before you run.');
    if(!await confirmAction(t.tplNames[3],notice+'\n\n'+route))return;
    team=nodes;selectedRole='n1';results.clear();flowPhase='';resetResize();
    showPage('agents');$('task').focus();
  }
  function palette(box){
    const preview=group('draw-colors');preview.id='palettePreview';
    const input=text('drawColors',colors,v=>{colors=v;swatches();},2);input.maxLength=2048;
    const ask=button(say('建立配色團隊與 ComfyUI 節點','Set up palette team + ComfyUI'),'text',teamPalette,'tree');ask.id='teamPalette';
    box.append(html('p',say('把 1 到 8 個顏色排在一起，看看搭配效果。這種顏色樣本也叫色票。只用 ComfyUI 內建節點，不必下載模型。','Preview 1–8 colors side by side with built-in ComfyUI nodes. No model weights required.'),'caption'),
      preview,field(say('色碼或含色碼的文字，只用前 8 個不同的 #RRGGBB','HEX codes or text. First 8 unique #RRGGBB colors.'),input),
      ask);
    setSize(box);
  }
  function dropSource(){
    sourceEpoch++;sourceBusy=false;
    if(sourcePic)sourcePic.canvas.width=sourcePic.canvas.height=1;
    sourcePic=null;
  }
  function raster(bitmap){
    const {width:w,height:h}=bitmap;
    if(!w||!h||w*h>32000000||Math.max(w,h)>16000)throw error('image_file');
    // Downsample exceptionally large inputs before encoding. At most 3M RGBA
    // pixels keeps the PNG below the 16 MiB transport ceiling.
    const factor=Math.min(1,4096/Math.max(w,h),Math.sqrt(3000000/(w*h)));
    const canvas=html('canvas');canvas.width=Math.max(1,Math.floor(w*factor));canvas.height=Math.max(1,Math.floor(h*factor));
    const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',w+' × '+h);
    return {canvas,originalWidth:w,originalHeight:h};
  }
  function prepareSource(bitmap){
    const src=raster(bitmap);dropSource();sourcePic=src;
    failure='';
  }
  async function photoBitmap(raw){
    if(raw.size>12*1024*1024||raw.size<16)throw error('image_file');
    const magic=String.fromCharCode(...new Uint8Array(await raw.slice(0,12).arrayBuffer()));
    if(!(raw.type==='image/png'&&magic.startsWith('\x89PNG\r\n\x1a\n')||
      raw.type==='image/jpeg'&&magic.startsWith('\xff\xd8\xff')||
      raw.type==='image/webp'&&magic.startsWith('RIFF')&&magic.slice(8)==='WEBP'))throw error('image_file');
    return createImageBitmap(raw);
  }
  async function inputPhoto(raw){
    if(!raw||posting||sourceBusy)return;
    const turn=++sourceEpoch;sourceBusy=true;failure='';form();
    let bitmap;
    try{
      bitmap=await photoBitmap(raw);
      if(turn!==sourceEpoch||disposed)return;
      prepareSource(bitmap);
    }catch{
      if(turn===sourceEpoch&&!disposed){dropSource();failure='image_file';}
    }finally{
      bitmap?.close();
      if(!disposed){sourceBusy=false;form();}
    }
  }
  function sourceSize(){
    const {canvas,originalWidth:w,originalHeight:h}=sourcePic;
    return w+' × '+h+(canvas.width!==w||canvas.height!==h?' → '+canvas.width+' × '+canvas.height:'')+' px';
  }
  const targets=()=>Object.keys(sizeNames).filter(k=>selectedSizes.has(k)).map(k=>fixedSizes[k]||dims.resize);
  function sizingPanel(box){
    const input=inp('','file');input.id='photoFile';input.hidden=true;input.accept='image/png,image/jpeg,image/webp';
    input.onchange=()=>inputPhoto(input.files?.[0]);
    const add=button(sourceBusy?t.reading:say('選擇圖片','Choose image'),'secondary',()=>input.click(),'paperclip');
    add.id='choosePhotoSource';add.disabled=sourceBusy;
    const bar=group('row spread',input,add,html('small','PNG · JPG · WebP · 12 MiB','caption'));
    box.append(html('p',say('一次製作最多四種尺寸，不需要模型。選圖後先在瀏覽器處理，確認後才傳到本機 ComfyUI。','Make up to four sizes without model weights. The image stays in this browser until you approve transfer to local ComfyUI.'),'caption'),bar);
    if(sourcePic){
      const clear=button(say('移除來源','Remove source'),'text red',()=>{dropSource();failure='';form();});
      clear.id='removePhoto';clear.disabled=sourceBusy;
      box.append(group('draw-frame source-preview',sourcePic.canvas),group('row spread',html('span',sourceSize(),'caption'),clear),
        shelf.imageActions(sourcePic.canvas,'modelbridge-source','source'));
    }
    const sizes=group('target-sizes');
    for(const [id,label] of Object.entries(sizeNames)){
      const c=inp(null,'checkbox');c.id='size-'+id;c.checked=selectedSizes.has(id);
      c.disabled=!c.checked&&selectedSizes.size>=4;
      const row=html('label',null,'check');
      row.append(c,group('target-item',html('strong',say(...label)),html('small',fixedSizes[id]?.join(' × ')||'64 – 2048 px','caption')));
      c.onchange=()=>{
        if(c.checked)selectedSizes.add(id);else selectedSizes.delete(id);
        failure='';form();$('size-'+id).focus({preventScroll:true});
      };
      sizes.append(row);
    }
    box.append(sizes);
    if(selectedSizes.has('custom'))setSize(box);
    const kinds=select(Object.entries(fitNames).map(([id,pair])=>[id,say(...pair)]),fit,say('調整方式','Fit mode'));
    kinds.id='fitMode';kinds.onchange=()=>{fit=kinds.value;refreshSummary();};
    const color=inp(background,'color');color.id='fitColor';color.oninput=()=>{background=color.value;refreshSummary();};
    const flip=inp(null,'checkbox');flip.id='invertSource';flip.checked=invert;flip.onchange=()=>{invert=flip.checked;refreshSummary();};
    const flipLabel=html('label',null,'check');flipLabel.append(flip,say('反轉主圖色彩','Invert image colors'));
    box.append(group('draw-numbers',field(say('調整方式','Fit mode'),kinds),field(say('補邊與透明區底色','Padding and matte'),color)),
      flipLabel,html('p',say('只取第一幀，透明處填入底色。長邊超過 4096 px 或 300 萬像素的來源會先縮小。輸出總計最多 8,388,608 像素。','Uses the first frame and flattens transparency. Sources over 4096 px per side or 3 MP are downsampled first. Total output limit 8,388,608 pixels.'),'caption'));
  }
  async function uploadPhoto(options,frame=null,signal=null){
    const src=frame?frame.image:sourcePic.canvas;
    const c=html('canvas');c.width=src.width;c.height=src.height;
    const ctx=c.getContext('2d');ctx.fillStyle=frame?'#fff':options.settings.background;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(src,0,0);
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
    c.width=c.height=1;
    if(!blob||blob.size>16*1024*1024||disposed)throw error('image_file');
    let response,value,body=blob;
    const headers={'x-qz-tab':tab};
    if(frame){
      const data=new TextEncoder().encode(JSON.stringify(options)),length=new Uint8Array(4);
      new DataView(length.buffer).setUint32(0,data.byteLength);
      body=new Blob([length,data,blob]);headers['content-type']='application/octet-stream';
    }else{headers['content-type']='image/png';headers['x-qz-resize']=JSON.stringify(options);}
    try{
      response=await fetch(frame?'/ui/first-frame':'/ui/resize',{method:'POST',headers,
        body,redirect:'error',credentials:'omit',cache:'no-store',signal:signal?AbortSignal.any([signal,lifetime.signal]):lifetime.signal});
      value=await response.json();
    }catch{throw error('image_uncertain');}
    if(!response.ok||value.error)throw value.error||error('image_upload');
    return value;
  }
  function readGraph(box){
    const fileInput=inp('','file');fileInput.id='graphFile';fileInput.hidden=true;fileInput.accept='.json,application/json';
    fileInput.onchange=async()=>{
      const f=fileInput.files?.[0];if(!f)return;
      try{
        if(f.size>256*1024)throw error('image_size');
        const value=ImageFlow.normalize(await f.text());
        if(disposed)return;
        privateCheck(value.graph);file=value;
        target=(file.prompts.find(n=>n.polarity==='positive')||file.prompts[0])?.node||'';
        failure='';delete origins.workflow;form();
      }catch(e){failure=e.code||'image_graph';file=null;target='';delete origins.workflow;form();}
    };
    const open=button(say('選取 API JSON','Choose API JSON'),'secondary',()=>fileInput.click(),'paperclip');open.id='loadGraph';
    box.append(group('row spread',open,html('span','JSON · 256 KiB','caption')),fileInput,
      html('p',say('在 ComfyUI 選「匯出 API 格式」。僅接受下方列出的原生節點。原始檔不會被修改。','Choose Export (API) in ComfyUI. Only the listed native nodes are accepted. The original file stays unchanged.'),'caption'));
    if(!file)return;
    if(file.prompts.length){
      const type={positive:say('正向','Positive'),negative:say('負向','Negative'),other:say('其他','Other')};
      const mapping=select(file.prompts.map(n=>[n.node,'#'+n.node+' · '+type[n.polarity]+' · CLIPTextEncode']),target,t.model);
      mapping.id='promptNode';mapping.onchange=()=>{target=mapping.value;form();$('promptNode').focus({preventScroll:true});};
      const slot=file.graph[target].inputs;
      const edit=text('nodeText',slot.text,v=>slot.text=v);
      box.append(field(say('文字要帶入哪個節點','Prompt destination'),mapping),field(say('這個節點的文字','Node text'),edit));
    }
    if(file.models.length)box.append(html('p',file.models.map(m=>'#'+m.node+' · '+m.value).join('\n'),'caption draw-model-list'));
    if(file.samplers.length===1){
      const s=file.samplers[0],slot=file.graph[s.node].inputs;
      chooseSeed(box,slot[s.key],v=>slot[s.key]=v);
    }
    const detail=html('details',null,'graph-list');
    detail.append(html('summary',say('檢查所有節點','Review nodes')),
      ...Object.entries(file.graph).map(([id,n])=>html('p','#'+id+' · '+n.class_type,'caption')));
    box.append(detail);
  }
  function plan(){
    let graph;
    if(videoMode(mode)){
      const {kind,format,port:ignore,...opts}=wan;
      const videoSettings={...opts,positive:prompts[mode].text,negative:prompts[mode].negative};
      privateCheck(videoSettings);
      if(mode==='i2v'){
        if(!firstFrame||frameReading)throw error('image_frame');
        if(firstFrame.source&&(firstFrame.port!==port||!jobs.some(j=>j.job===firstFrame.source.job)))throw error('image_frame');
        ImageFlow.frameCrop(firstFrame.width,firstFrame.height,wan.width,wan.height);
        return {...ImageFlow.wanImage(videoSettings),videoSettings,frame:firstFrame};
      }
      return {...ImageFlow.wan(videoSettings),videoSettings};
    }
    if(mode==='resize'){
      if(!sourcePic||sourceBusy)throw error('image_file');
      const settings={fit,background,invert,targets:targets()};
      ImageFlow.layout(sourcePic.canvas.width,sourcePic.canvas.height,settings);
      return {settings,prompts:[],models:[]};
    }
    if(mode==='classic'){
      graph=ImageFlow.classic({model,positive,negative,width:dims.classic[0],height:dims.classic[1],steps,cfg,seed});
    }else if(mode==='palette')graph=ImageFlow.palette(ImageFlow.colorsFrom(colors),...dims.palette);
    else {if(!file)throw error('image_graph');graph=file.graph;}
    privateCheck(graph);
    return ImageFlow.normalize(graph,{save:saveOutput});
  }
  function summary(parsed){
    if(parsed.video){
      const {count,fps,width,height}=parsed.video;
      return [modeName(),width+' × '+height,(count/fps).toFixed(2)+say(' 秒',' s'),fps+' fps',wan.format.toUpperCase(),wan.steps+say(' 步',' steps'),'Seed '+wan.seed].join(' · ');
    }
    if(parsed.settings)return [modeName(),say(...fitNames[fit]),parsed.settings.targets.map(s=>s.join(' × ')).join(' + ')].join(' · ');
    const bits=[modeName(),Object.keys(parsed.graph).length+say(' 個節點',' nodes'),parsed.outputs.length+say(' 張圖片',' images')];
    if(mode!=='workflow')bits.push(dims[mode][0]+' × '+dims[mode][1]);
    if(parsed.totalSteps)bits.push(parsed.totalSteps+say(' 步',' steps'));
    return bits.join(' · ');
  }
  function refreshSummary(){
    const line=$('graphSummary');if(!line)return;
    try{
      const parsed=plan();line.textContent=summary(parsed);line.className='caption';
    }catch(e){
      line.textContent=mode==='i2v'&&!firstFrame?say('請選擇首幀圖片。','Choose a first frame.'):mode==='resize'&&!sourcePic?say('請選擇來源圖片。','Choose a source image.'):
        mode==='workflow'&&!file?say('尚未匯入工作流程。','No workflow loaded.'):message(e);
      line.className='caption';
    }
  }
  function form(){
    if(current!=='comfy')return;
    const panel=$('drawPanel'),tabs=group('row draw-tabs');
    for(const key of ['classic','palette','resize','workflow']){
      const b=button(say(...modes[key]),'secondary',()=>changeMode(key));
      b.id='mode-'+key;b.setAttribute('aria-pressed',String(mode===key));tabs.append(b);
    }
    const body=group('draw-fields');panel.replaceChildren(tabs,body);tabs.hidden=videoMode(mode);
    const origin=origins[mode]?.target===(mode==='workflow'?target:'')?origins[mode].label:'';
    if(origin)body.append(html('span',say('帶入內容來自 ','Text from ')+origin,'badge local'));
    if(videoMode(mode))wanForm(body);
    else if(mode==='classic')classic(body);
    else if(mode==='palette')palette(body);
    else if(mode==='resize')sizingPanel(body);
    else readGraph(body);
    const saveBox=inp(null,'checkbox');saveBox.checked=saveOutput;saveBox.id='persistImage';
    saveBox.onchange=()=>{saveOutput=saveBox.checked;refreshSummary();};
    const toggle=html('label',null,'check');toggle.append(saveBox,say('另存到 ComfyUI 的 output 資料夾','Also save in the ComfyUI output folder'));
    const hint=html('p','','caption');hint.id='graphSummary';
    const start=button(posting?say('送出中','Sending'):say('檢查輸出設定','Review and queue'),'primary',submit,'play');start.id='queueImage';
    const exportButton=button(say('匯出 JSON','Export JSON'),'secondary',exportGraph,'download');exportButton.id='saveGraph';
    exportButton.hidden=mode==='resize'||videoMode(mode);toggle.hidden=videoMode(mode);
    const status=html('p',failure?warning(failure):'','warning-message');status.id='drawWarning';status.hidden=!failure;status.setAttribute('role','status');
    body.append(toggle,hint,status,group('row spread draw-actions',exportButton,start));
    if(posting)panel.querySelectorAll('button,input,textarea,select').forEach(n=>n.disabled=true);
    else if(checking||mode==='resize'&&sourceBusy||mode==='i2v'&&(frameReading||!firstFrame))start.disabled=true;
    swatches();refreshSummary();
  }
  function fail(e){
    failure=e.code||'image_graph';
    if($('drawWarning')){
      $('drawWarning').hidden=false;$('drawWarning').textContent=message(e);
    }
    toast(message(e));
  }
  function exportGraph(){
    try{
      const {graph}=plan();
      save('modelbridge-'+mode+'-api.json',JSON.stringify(graph,null,2)+'\n','application/json');
      failure='';$('drawWarning').hidden=true;
    }catch(e){fail(e);}
  }
  async function submit(){
    if(checking||posting)return;
    try{
      if(!known())throw error('image_connect');
      const parsed=plan();
      if(parsed.video&&!await ClipCodec.support({...parsed.video,format:wan.format,detailed:mode==='i2v'}))throw error('movie_codec');
      const persist=saveOutput&&!videoMode(mode);
      const info=['127.0.0.1 · '+port+' · ComfyUI '+connection.version,summary(parsed),
        persist?say('保存到 output，檔名前綴由工作台產生。','Save to output with a generated prefix.'):say('工作流程全部轉為暫存預覽。','All outputs use temporary previews.'),
        say('本機會使用運算資源。ComfyUI 可能保留原圖、提示詞與歷程，請只連接可信任的本機程式。','ComfyUI uses compute and may keep original images, prompts and history. Only connect to a trusted local installation.'),
        ...parsed.models.map(x=>'#'+x.node+' · '+x.value),...parsed.prompts.map(p=>'#'+p.node+' · '+p.text)];
      if(mode==='palette')info.push(ImageFlow.colorsFrom(colors).join(' '));
      if(parsed.settings){
        info.push(sourceSize()+' · '+background.toUpperCase()+(invert?say(' · 反相',' · Inverted'):''),
          say('將上傳這張圖片重新編碼的 PNG 到本機 ComfyUI 暫存目錄，再以固定節點製作尺寸。來源與成品都可能留在磁碟，請勿傳送敏感圖片。','A re-encoded PNG goes to local ComfyUI temporary storage. Fixed built-in nodes create your sizes. The source and results may remain on disk. Avoid sensitive images.'));
      }
      const review=parsed.frame?[info[0],info[1],'',say('動作與鏡頭','Motion and camera'),parsed.videoSettings.positive,
        ...(parsed.videoSettings.negative?['',say('不想出現的內容','Negative prompt'),parsed.videoSettings.negative]:[]),
        '',...parsed.models.map(x=>'#'+x.node+' · '+x.value),'',
        say('這張 PNG 會送往同一台本機 ComfyUI 的暫存目錄，作為 Wan 2.2 的首幀。','Send this PNG to the same local ComfyUI as the first frame for Wan 2.2.'),
        ...(parsed.frame.source?['SHA-256 '+parsed.frame.source.sha256]:[]),info[3]].join('\n'):info.join('\n\n');
      if(!await confirmAction(say('確認送往本機 ComfyUI','Send to local ComfyUI?'),review,[],parsed.frame?agent.framePreview(parsed.frame,wan):null))return;
      if(disposed||parsed.frame&&parsed.frame!==firstFrame)return;
      posting=true;failure='';header();form();
      const args={port,requestId:crypto.randomUUID(),save:persist,confirm:true};
      let state;
      if(parsed.frame){
        const request={...args,settings:parsed.videoSettings};
        state=parsed.frame.source?await call('i2v',{...request,source:parsed.frame.source}):await uploadPhoto(request,parsed.frame);
      }else if(parsed.video)state=await call('video',{...args,settings:parsed.videoSettings});
      else if(parsed.settings)state=await uploadPhoto({...args,settings:parsed.settings});
      else state=await call('submit',{...args,graph:parsed.graph});
      if(disposed)return;
      const job=remember(state,mode,port,{targets:parsed.settings?.targets,format:videoMode(mode)?wan.format:undefined});
      selectJob(job);refreshJob(job);
    }catch(e){fail(e);}
    finally{posting=false;header();form();}
  }
  function resetPicture(){sequence++;picture=null;imageIndex=0;reading=false;}
  function selectJob(job){
    resetPicture();selected=job;renderJobs();result();
    if(job.state==='completed'&&!agent.movie(job))loadImage(0);
  }
  function renderJobs(){
    $('imgDot').hidden=!jobs.some(j=>!j.finished||j.producing);
    monitor.paint();
    if(current!=='comfy')return;
    const list=$('drawJobs');
    list.replaceChildren(title('clock',say('本分頁的工作','Jobs in this tab')));
    if(!jobs.length)list.append(html('p',say('目前沒有工作。送出後才能檢視排隊狀態。','Queue an image to track it here.'),'caption'));
    for(const j of jobs){
      const tag=agent.statusText(j);
      const b=button('','draw-job',()=>selectJob(j));
      const detail=(j.owner?j.owner+' · ':'')+fmtTime(j.stamp)+' · '+(j.local?say('本機剪輯','Local editing'):j.port);
      b.append(group('job-id',html('strong',say(...modes[j.mode])),html('small',detail,'caption')),
        html('span',tag,'badge '+(j.state==='completed'?'local':j.finished?'warning':'cloud')));
      b.setAttribute('aria-pressed',String(j===selected));list.append(b);
    }
  }
  function schedule(){
    clearTimeout(timer);
    if(disposed)return;
    const next=jobs.find(j=>!j.finished&&!j.paused&&!j.query&&!j.managed);
    if(!next)return;
    timer=setTimeout(()=>{
      const job=jobs.filter(j=>!j.finished&&!j.paused&&!j.query&&!j.managed).sort((a,b)=>(a.last||0)-(b.last||0))[0];
      if(job)refreshJob(job);
    },document.hidden?5000:1250);
  }
  async function refreshJob(job,cancel=false){
    if(disposed||job.query||job.finished)return;
    job.query=true;job.last=Date.now();job.error='';job.paused=false;
    try{
      const state=await call(cancel?'cancel':'status',{job:job.job,...(cancel?{confirm:true}:{})});
      Object.assign(job,state);
      if(cancel&&state.state!=='removed')toast(say('工作可能已開始執行，無法取消排隊。請確認最新狀態。','Not removed. Check whether execution already started.'));
      job.paused=!job.finished&&(Date.now()-job.stamp>(job.video?60:15)*60*1000||job.state==='unknown'&&Date.now()-job.stamp>15000);
    }catch(e){job.error=e.code==='image_output'&&job.video?'movie_output':e.code;job.paused=true;}
    finally{
      job.query=false;
      renderJobs();
      if(job.state==='completed'&&agent.movie(job)&&!job.clip&&!job.managed){
        agent.produce(job).catch(e=>{if(!disposed)toast(message(e));});
      }else if(selected===job){
        if(job.state==='completed'&&!agent.movie(job))loadImage(0);
        else result();
      }
      schedule();
    }
  }
  async function removeJob(job){
    if(job.query||job.finished||job.state!=='queued')return;
    if(await confirmAction(say('取消排隊','Remove queued job?'),say('只嘗試移除這份尚未開始的工作。已開始的工作會繼續。','Only this pending job can be removed. A running job will continue.')))await refreshJob(job,true);
  }
  async function loadImage(index){
    const n=++sequence;const job=selected;
    reading=true;picture=null;imageIndex=index;job.error='';result();
    try{
      const value=await call('image',{job:job.job,index});
      if(sequence!==n||disposed)return;
      const bytes=Uint8Array.from(atob(value.png),c=>c.charCodeAt(0));
      const decoded=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
      try{
        if(sequence!==n||disposed)return;
        const canvas=html('canvas');canvas.width=decoded.width;canvas.height=decoded.height;
        canvas.getContext('2d').drawImage(decoded,0,0);
        canvas.id='generatedImage';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','ComfyUI · '+decoded.width+' × '+decoded.height);
        const sha256=await agent.fingerprint(bytes);
        if(sequence!==n||disposed)return;
        picture={canvas,bytes,sha256};
      }finally{decoded.close();}
    }catch(e){if(sequence===n)job.error=typeof e.code==='string'?e.code:'image_png';}
    finally{if(sequence===n){reading=false;result();}}
  }
  function result(){
    if(current!=='comfy'||disposed)return;
    const panel=$('drawOutput');
    const video=selected?agent.movie(selected):videoMode(mode);
    panel.replaceChildren(title(video?'play':'image',video?say('影片預覽','Video preview'):say('圖片預覽','Image preview')));
    if(!selected){
      panel.append(group('draw-empty',icon(video?'play':'image'),html('strong',video?say('等待第一部影片','Waiting for a video'):say('等待第一張圖片','Waiting for an image')),
        html('p',say('這裡會顯示本分頁與代理人的工作。完成後可預覽並選擇下載格式。','View jobs from this tab and your team. Preview results and choose an export format.'),'caption')));
      return;
    }
    const job=selected;
    const row=group('row spread draw-output-head',html('strong',say(...modes[job.mode])),html('span',agent.statusText(job),'badge '+(job.state==='completed'?'local':'gray')));
    panel.append(row);
    if(job.error)panel.append(html('p',warning(job.error),'warning-message'));
    if(job.state==='completed'){
      if(video){agent.display(job,panel);return;}
      if(reading)panel.append(html('p',t.reading));
      else if(picture){
        const {canvas,bytes,sha256}=picture;
        const downloads=shelf.imageActions(canvas,'modelbridge-'+job.stamp+'-'+canvas.width+'x'+canvas.height+'-'+(imageIndex+1),'image',bytes);
        const reuse=button(say('調整這張圖的尺寸','Resize this image'),'text',async()=>{
          if(posting||sourceBusy)return;
          if(sourcePic&&!await confirmAction(say('替換來源圖片','Replace source image'),say('只替換分頁中的來源圖片，仍須確認才會送出。','Only replaces the in-tab source. Confirmation is still required to upload.')))return;
          prepareSource(canvas);changeMode('resize');
        },'image');reuse.id='useResultAsSource';reuse.disabled=posting||sourceBusy;
        const index=imageIndex;
        const animate=button(say('用這張圖做 Wan 影片','Animate with Wan'),'secondary',()=>{
          if(posting||checking||frameReading||job!==selected||index!==imageIndex||!picture)return;
          setFrame({image:canvas,width:canvas.width,height:canvas.height,port:job.port,
            name:(job.owner||say(...modes[job.mode]))+' #'+(index+1),source:{job:job.job,index,sha256}});
          if(port!==job.port){port=job.port;connection=videoModels=null;model='';checkError='';}
          wan=recipes.i2v;chooseSection('video');
          $('videoPrompt').focus({preventScroll:true});$('framePicker').scrollIntoView({block:'center'});
        },'play');animate.id='useResultAsFrame';animate.disabled=posting||checking||frameReading;
        panel.append(group('draw-frame',canvas),html('span',canvas.width+' × '+canvas.height+' px','caption'),downloads,
          group('row',animate,reuse),
          html('p',say('下載檔已排除提示詞與工作流程中繼資料。ComfyUI 可能保留原檔。','Downloads omit prompt and workflow metadata. ComfyUI may retain the original.'),'caption'));
      }else panel.append(button(say('重新取圖','Retry image'),'secondary',()=>loadImage(imageIndex),'refresh'));
      if(job.count>1){
        panel.append(agent.toMovie(job));
        const pages=group('row draw-tabs');
        for(let i=0;i<job.count;i++){
          const b=button(job.targets?.[i]?.join(' × ')||String(i+1),'secondary',()=>loadImage(i));b.setAttribute('aria-pressed',String(i===imageIndex));pages.append(b);
        }
        panel.append(pages);
      }
    }else if(!job.finished){
      const msg=job.paused?say('自動查詢已暫停，可手動更新。','Polling paused. Refresh manually.'):say('只追蹤這項工作。關閉工作台不會停止已送出的工作。','Tracking this job only. Closing the workbench does not stop it.');
      panel.append(html('p',msg,'caption'));
      const actions=group('row draw-actions',button(say('更新狀態','Refresh status'),'secondary',()=>refreshJob(job),'refresh'));
      if(job.state==='queued')actions.append(button(say('取消排隊','Remove from queue'),'text red',()=>removeJob(job)));
      panel.append(actions);
    }else if(job.state==='failed')panel.append(html('p',say('請在 ComfyUI 核對工作流程及錯誤訊息，不會自動重送。','Check the error in ComfyUI. Jobs are not retried automatically.'),'caption'));
  }
  function help(){
    const detail=html('details',null,'card area draw-help');
    detail.append(html('summary',say('支援的工作流程與資料限制','Supported workflows and limits')),
      html('p',say('僅連 127.0.0.1。文字產生圖片使用單檔模型，取樣器為 Euler，排程為 normal。若模型分成多個檔案，請匯入 API 格式 JSON，每批一張，至多四個輸出。只接受原廠列出的 .safetensors 模型。','Loopback only. Text to image uses one checkpoint, Euler and normal scheduling. For separate weights use API JSON. One image per batch, up to four outputs. Loaders require listed .safetensors files.')),
      html('p',say('匯入限下列節點及部分參數，不接受自訂、外部 API 或讀檔節點。調整尺寸和圖片轉影片使用固定的 LoadImage 節點，只載入本次核准的暫存圖。請只連至可信任的安裝，工作台無法控制原廠程式或外掛自行存取網路。','Imports accept only the listed nodes and supported settings. Custom, API and file-reading nodes are excluded. Resize and image to video use LoadImage only for the newly approved temporary PNG. Use a trusted local server. Its plugins and network access are outside this app’s control.')),
      html('p',Object.keys(ImageFlow.schema).join(' · '),'caption'),learnLink('https://docs.comfy.org/development/comfyui-server/comms_routes',say('ComfyUI 原廠介面','Official ComfyUI routes')));
    $('drawNotes').replaceChildren(detail);
  }
  function show(){
    tabs();
    if(section==='movie'){shelf.show();return;}
    header();form();result();renderJobs();help();
    if(selected?.state==='completed'&&!agent.movie(selected)&&!reading&&!picture)loadImage(0);
  }
  function transfer(value,label){
    const buttonNode=button(say('帶到 ComfyUI','Open in ComfyUI'),'text',async()=>{
      if(busy||pending||posting)return;
      const swatches=ImageFlow.colorsFrom(value);
      const dest=mode==='workflow'&&file&&target?'workflow':swatches.length>=2?'palette':'classic';
      const text=dest==='palette'?swatches.join(' '):value;
      try{privateCheck(text);if(text.length>12000)throw error('image_size');}catch(e){toast(message(e));return;}
      const old=dest==='workflow'?file.graph[target].inputs.text:dest==='classic'?positive:colors;
      if(old&&old!==text&&!await confirmAction(say('替換繪圖內容','Replace image input'),say('只將以下文字帶入工作流程，尚未送出。','This only fills the workflow. Nothing will be queued.')+'\n\n'+text))return;
      section='images';mode=imageMode=dest;origins[mode]={target:dest==='workflow'?target:'',label};failure='';
      if(dest==='workflow')file.graph[target].inputs.text=text;
      else if(dest==='palette')colors=text;else positive=text;
      showPage('comfy');
    },'image');
    buttonNode.classList.add('to-comfy');return buttonNode;
  }
  // Keep image jobs separate from token counters. A widget needs neither a
  // prompt nor a filename or the private reference used to fetch the image.
  function activity(){
    if(disposed||(!known()&&!checkError&&!jobs.length))return null;
    const remote=jobs.filter(j=>!j.local);
    const live=jobs.filter(j=>!j.finished||j.producing),running=live.find(j=>j.producing||j.state==='running'&&!j.paused);
    const job=running||live.find(j=>!j.paused)||live[0]||jobs[0];
    const state=job?(job.producing?'running':job.paused||job.error?'uncertain':({completed:'done',removed:'stopped',unknown:'uncertain'}[job.state]||job.state))
      :checkError?'failed':'listed';
    const progress=!job||job.paused||state!=='running'?'':job.producing?(job.pct||0)+'%':
      job.sampling?job.sampling.step+'/'+job.sampling.total:'';
    return {state,progress,live:live.length,count:remote.length,done:remote.filter(j=>j.state==='completed'&&(!agent.movie(j)||j.encoded)).length,
      ms:job?.finished?Math.max(0,job.finished-job.started):null,ended:job?.finished||null};
  }
  function dispose(){
    disposed=true;leave();shelf.dispose();agent.dispose();for(const p of Object.values(prompts))p.text=p.negative='';firstFrame=null;frameEpoch++;dropSource();resetPicture();clearTimeout(timer);jobs.length=0;selected=file=connection=null;positive=negative=colors='';
    for(const k of Object.keys(origins))delete origins[k];
  }
  return {show,localize,dispose,transfer,activity,agent,leave,raster,photoBitmap,uploadPhoto,privateCheck};
}
