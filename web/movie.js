'use strict';
// Deterministic canvas timeline shared by live preview, local export and
// ComfyUI agent jobs. No network, fonts, object URLs or provider calls here.
const MotionClips=(()=>{
  const defaults=['#2047BC','#087368','#572CAA','#B73F26','#0F2448','#234D68'];
  const fail=code=>{throw Object.assign(new Error(code),{code});};
  const shape=(id,depth=720)=>id==='portrait'?[depth,depth*16/9]:id==='square'?[depth,depth]:[depth*16/9,depth];
  function parse(text,limit=4){
    const lines=text.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
    if(!lines.length||lines.length>limit)fail(limit===4?'movie_cards':'movie_scenes');
    return lines.map((line,i)=>{
      const content=line.replace(/^(?:[-*•]\s+|\d{1,2}[.、)]\s*)/,'');
      const match=content.match(/^(#[a-f0-9]{6})(?![a-f0-9])\s*/i);
      const title=content.slice(match?.[0].length||0).trim();
      if(!title||title.length>120)fail('movie_caption');
      return {title,color:match?.[1].toUpperCase()||defaults[i%defaults.length]};
    });
  }
  function sequence(scenes,fps){
    let frames=0;
    if(!scenes.length||scenes.length>20)fail('movie_scenes');
    const shots=scenes.map(scene=>{
      if(!Number.isFinite(scene.seconds)||scene.seconds<0.5||scene.seconds>10)fail('movie_duration');
      const start=frames,count=Math.round(scene.seconds*fps);
      frames+=count;
      if(frames>fps*60)fail('movie_duration');
      return {scene,start,count};
    });
    return {shots,frames,fps};
  }
  const font=' "Microsoft JhengHei UI","Microsoft JhengHei","Segoe UI",sans-serif';
  const ease=v=>v*v*(3-2*v);
  function wrap(ctx,text,max){
    const lines=[];
    for(const row of text.split(/\r?\n/)){
      let current='';
      for(const part of row.match(/[a-zA-Z0-9_]+|\s+|./gu)||[]){
        if(current&&ctx.measureText(current+part).width>max){lines.push(current.trimEnd());current='';}
        if(ctx.measureText(part).width<=max)current+=part;
        else for(const c of part){
          if(current&&ctx.measureText(current+c).width>max){lines.push(current);current='';}
          current+=c;
        }
        if(!current.trim())current='';
      }
      if(current)lines.push(current.trimEnd());
    }
    return lines;
  }
  const layouts=new WeakMap();
  function textLayout(ctx,scene,card,w,h){
    const k=[w,h,card,scene.title].join('|');
    const cached=layouts.get(scene);if(cached?.k===k)return cached;
    let size=Math.round(Math.min(w*(card ? .103:.067),h*(card ? .115:.063)));
    const max=card?w*.8:w*.84;
    let lines;
    for(;size>8;size-=2){
      ctx.font='700 '+size+'px'+font;
      lines=wrap(ctx,scene.title,max);
      if(lines.length*size*1.4<=h*(card ? .64:.36))break;
    }
    const entry={k,lines,size,max};layouts.set(scene,entry);return entry;
  }
  function layer(ctx,scene,t,options){
    const w=ctx.canvas.width,h=ctx.canvas.height,unit=Math.min(w,h);
    const card=!!scene.color,drift=options.motion?ease(t):.5;
    ctx.save();
    try{
      ctx.fillStyle=scene.color||'#10192c';ctx.fillRect(0,0,w,h);
      if(scene.image){
        const {width,height}=scene.image;
        const crop=options.fit!=='contain'||card;
        const scale=(crop?Math.max:Math.min)(w/width,h/height)*(options.motion&&crop&&!card?1+.075*drift:1);
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(scene.image,(w-width*scale)/2,(h-height*scale)/2,width*scale,height*scale);
      }
      if(card){
        const gradient=ctx.createLinearGradient(0,0,w,h);
        gradient.addColorStop(0,'#08163c0a');gradient.addColorStop(1,'#07112d80');
        ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
        ctx.lineWidth=unit*.0017;ctx.strokeStyle='#ffffff36';
        for(let ring=0;ring<4;ring++){
          ctx.beginPath();ctx.arc(w*(.97-drift*.08),h*(.12+drift*.11),unit*(.23+.093*ring),0,Math.PI*2);ctx.stroke();
        }
        ctx.fillStyle='#ffffff17';ctx.beginPath();ctx.arc(w*(.12+drift*.1),h*(1.11-drift*.06),unit*.34,0,Math.PI*2);ctx.fill();
      }
      if(!scene.title)return;
      const {size,lines,max}=textLayout(ctx,scene,card,w,h);
      ctx.font='700 '+size+'px'+font;
      ctx.textBaseline='middle';ctx.textAlign=card?'left':'center';
      const top=h*(card ? .52:.90)-size*1.36*(lines.length-(card?1:0))*(card ? .5:1);
      const x=w*(card ? .097:.5),y=top+(card&&options.motion?(1-drift)*unit*.024:0);
      if(!card){
        const dark=ctx.createLinearGradient(0,top-size*1.7,0,h);
        dark.addColorStop(0,'#00000000');dark.addColorStop(.35,'#00000098');dark.addColorStop(1,'#000000c9');
        ctx.fillStyle=dark;ctx.fillRect(0,top-size*1.7,w,h-top+size*1.7);
      }else{
        const shade=ctx.createLinearGradient(0,0,w,0);
        shade.addColorStop(0,'#061838b3');shade.addColorStop(.78,'#06183872');shade.addColorStop(1,'#06183820');
        ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
        ctx.fillStyle='#9cf1e1';ctx.fillRect(x,y-size*1.03,unit*(.085+.09*drift),Math.max(3,unit*.009));
      }
      ctx.shadowColor='#00143880';ctx.shadowBlur=unit*.009;
      ctx.shadowOffsetY=unit*.004;ctx.fillStyle='white';
      for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],x,y+i*size*1.36,max);
    }finally{ctx.restore();}
  }
  function painter(timeline,options){
    const {shots,fps}=timeline;
    let overlay;
    return (ctx,frame)=>{
      const idx=shots.findIndex(x=>frame>=x.start&&frame<x.start+x.count);
      if(idx<0)fail('movie_duration');
      const {scene,start,count}=shots[idx],offset=frame-start;
      layer(ctx,scene,offset/Math.max(1,count-1),options);
      const next=shots[idx+1];
      if(!next||options.transition!=='fade')return;
      const n=Math.min(Math.round(fps*.38),Math.floor(count/3),Math.floor(next.count/3));
      if(offset<count-n)return;
      if(!overlay){
        overlay=document.createElement('canvas');overlay.width=ctx.canvas.width;overlay.height=ctx.canvas.height;
      }
      layer(overlay.getContext('2d',{alpha:false}),next.scene,0,options);
      ctx.save();ctx.globalAlpha=ease((offset-count+n+1)/(n+1));ctx.drawImage(overlay,0,0);ctx.restore();
    };
  }
  async function render(scenes,options,progress,signal){
    const {format,fps,depth,shape:layout,sound}=options;
    const timeline=sequence(scenes,fps),[width,height]=shape(layout,depth);
    const blob=await ClipCodec.encode({width,height,fps,format,sound,signal,progress,count:timeline.frames,draw:painter(timeline,options)});
    return {blob,width,height,count:timeline.frames,fps,format};
  }
  return {shape,parse,sequence,painter,render};
})();
if(typeof module!=='undefined')module.exports=MotionClips;

function createMovieShelf({goToMovie,privateCheck}){
  const say=(z,e)=>lang==='zh'?z:e;
  const words={
    movie_size:['影片尺寸或檔案太大。請改用 720p 或縮短影片。','Use 720p or reduce the duration. The video is too large.'],
    movie_scenes:['請加入 1 到 20 個畫面，每個畫面可放一張照片或一張文字卡。','Add 1–20 scenes. Use a photo or a title card for each scene.'],
    movie_cards:['每行一張文字卡，共 1 到 4 行。可在每行開頭加上色碼，例如 #2452C6 新品登場。','Enter 1–4 lines, one title per card. Start a line with an optional color such as #2452C6 New arrivals.'],
    movie_caption:['每張文字卡需要 1 到 120 個字，請刪掉空白行或縮短文字。','Each title card needs 1–120 characters. Shorten its text or remove empty cards.'],
    movie_duration:['每個畫面可停留 0.5 到 10 秒。整部影片最長 60 秒，請縮短時間或移除畫面。','Use 0.5–10 seconds per scene and up to 60 seconds total. Shorten or remove scenes.'],
    movie_audio:['請選擇可播放的 MP3、M4A 或 WAV，最多 3 分鐘、20 MiB，限單聲道或雙聲道。','Choose a playable MP3, M4A or WAV. Up to 3 minutes and 20 MiB, mono or stereo.'],
    movie_codec:['瀏覽器無法使用這組影音編碼。請改選另一種格式，或改用新版 Chrome、Edge。','This encoder is unavailable. Switch format or use a recent version of Chrome or Edge.'],
    movie_encode:['影片編碼未完成，請重試、改用較低解析度或更換格式。','Encoding did not finish. Retry at lower resolution or switch format.'],
    movie_busy:['影片正在處理中，請先等它完成或取消。','A video is in progress. Wait or cancel it first.'],
    movie_output:['暫存影格數量、順序或尺寸有誤。請到 ComfyUI 查看這項工作。','Unexpected temporary frame count, order or dimensions. Check this job in ComfyUI.'],
    image_format:['這個瀏覽器無法輸出所選格式，請換一種圖片格式。','This browser cannot encode that image format. Choose a different one.']
  };
  const settings={format:'mp4',shape:'wide',depth:720,fps:24,motion:true,transition:'fade',fit:'cover',sound:null};
  const scenes=[];
  let text='',duration=3,frame=0,timeline,draw,raf=0,playing=false,clip=null,clipURL='',player=null;
  let rendering=null,handling=false,disposed=false,sourceURL='',selectedFormat='png',failure='',stage='edit';
  const screen=()=>$('moviePanel');
  const working=()=>!!rendering||handling;
  const localize=()=>{for(const [k,pair] of Object.entries(words))t.errors[k]=say(...pair);};
  const choices=()=>[['wide',say('橫式 16:9','Wide 16:9')],['portrait',say('直式 9:16','Portrait 9:16')],['square',say('方形 1:1','Square 1:1')]];
  const formats=[['mp4','MP4 · H.264'],['webm','WebM · VP8']];
  const stamp=n=>n.toFixed(2).replace(/\.?0+$/,'');
  const details=c=>c.width+' × '+c.height+' · '+stamp(c.count/c.fps)+say(' 秒',' s')+' · '+c.fps+' fps · '+(c.blob.size/1048576).toFixed(2)+' MiB';
  function download(c,name='modelbridge'){
    save(name+'.'+c.format,c.blob,c.blob.type);
  }
  function movieView(c,url,base,id='moviePlayer'){
    const video=html('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.src=url;
    video.id=id;video.setAttribute('aria-label',say('播放完成的影片','Play exported video'));
    const get=button(say('下載 ','Download ')+c.format.toUpperCase(),'primary',()=>download(c,base),'download');get.id=id+'Download';
    return group('movie-result',video,group('row spread',html('span',details(c),'caption'),get));
  }
  async function downloadImage(canvas,basename,type=selectedFormat){
    const mime=type==='jpg'?'image/jpeg':'image/'+type;
    let source=canvas;
    if(type==='jpg'){
      source=html('canvas');source.width=canvas.width;source.height=canvas.height;
      const ctx=source.getContext('2d',{alpha:false});ctx.fillStyle='white';ctx.fillRect(0,0,source.width,source.height);ctx.drawImage(canvas,0,0);
    }
    const blob=await new Promise(resolve=>source.toBlob(resolve,mime,.92));
    if(!blob||blob.type!==mime)throw error('image_format');
    save(basename+'.'+type,blob,mime);
  }
  function imageActions(canvas,basename,id,bytes=null){
    const types=[['png','PNG'],['jpg','JPG'],['webp','WebP']];
    const kind=select(types,selectedFormat,say('圖片格式','Image format'));kind.id=id+'Format';
    const get=button('','primary',async()=>{
      try{
        if(kind.value==='png'&&bytes)save(basename+'.png',bytes,'image/png');
        else await downloadImage(canvas,basename,kind.value);
      }catch(e){toast(message(e));}
    });
    get.id=id==='image'?'downloadPng':id+'Download';
    const update=()=>{get.replaceChildren(icon('download'),say('下載 ','Download ')+kind.options[kind.selectedIndex].text);};
    kind.onchange=()=>{selectedFormat=kind.value;update();};update();
    const send=button(say('加入影片','Add to video'),'secondary',()=>{
      if(working())return toast(t.errors.movie_busy);
      try{add([fromPhoto(canvas)]);goToMovie();}catch(e){toast(message(e));}
    },'play');send.id=id+'ToMovie';
    return group('image-actions',group('row',kind,get,send),
      html('p',say('JPG 會將透明處填白。JPG、WebP 的輸出品質為 92%。','JPG flattens transparency onto white. JPG and WebP use 92% quality.'),'caption'));
  }
  function pause(){
    cancelAnimationFrame(raf);playing=false;player?.pause();
    if($('moviePlay'))$('moviePlay').textContent=say('播放','Play');
  }
  function leave(){
    pause();screen()?.querySelectorAll('video,audio').forEach(n=>n.pause());
  }
  function clearClip(){
    screen()?.querySelectorAll('video').forEach(n=>{n.pause();n.removeAttribute('src');n.load();});
    if(clipURL)URL.revokeObjectURL(clipURL);
    clipURL='';clip=null;stage='edit';
    if($('movieExported'))$('movieExported').replaceChildren();
    if($('movieLive'))$('movieLive').hidden=false;
  }
  function clearSound(){
    player?.pause();player=null;
    if(sourceURL)URL.revokeObjectURL(sourceURL);
    sourceURL='';settings.sound=null;
  }
  function dispose(){
    disposed=true;rendering?.abort();leave();clearClip();clearSound();scenes.length=0;text='';timeline=draw=null;
    screen().replaceChildren();
  }
  function fromPhoto(img){
    if(!img.width||!img.height||img.width*img.height>32000000||Math.max(img.width,img.height)>16000)throw error('image_file');
    const ratio=Math.min(1,2560/Math.max(img.width,img.height),Math.sqrt(2304000/(img.width*img.height)));
    const out=html('canvas');out.width=Math.max(1,Math.round(img.width*ratio));out.height=Math.max(1,Math.round(img.height*ratio));
    const ctx=out.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,out.width,out.height);
    return {image:out,title:'',seconds:duration};
  }
  function add(items){
    const combined=[...scenes,...items];
    MotionClips.sequence(combined,settings.fps);
    const start=scenes.reduce((n,s)=>n+Math.round(s.seconds*settings.fps),0);
    scenes.push(...items);frame=start;changed(true);
  }
  function addShots(images){
    if(working())throw error('movie_busy');
    const shots=images.map(({image,title='',color,seconds})=>{
      const item=fromPhoto(image);item.title=title;
      if(color)item.color=color;
      if(seconds)item.seconds=seconds;
      return item;
    });
    add(shots);goToMovie();
  }
  function addText(){
    try{
      privateCheck(text);
      const items=MotionClips.parse(text,20).map(v=>({...v,seconds:duration}));
      add(items);text='';if($('movieText'))$('movieText').value='';
    }catch(e){warn(e);}
  }
  async function openPhotos(list){
    if(!list.length||working())return;
    if(list.length+scenes.length>20)return warn(error('movie_scenes'));
    leave();handling=true;failure='';show();
    try{
      const items=[];
      for(const file of list){
        if(file.size>12*1024*1024||file.size<16)throw error('image_file');
        const m=String.fromCharCode(...new Uint8Array(await file.slice(0,12).arrayBuffer()));
        if(!(m.startsWith('\x89PNG\r\n\x1a\n')||m.startsWith('\xff\xd8\xff')||m.startsWith('RIFF')&&m.slice(8)==='WEBP'))throw error('image_file');
        const img=await createImageBitmap(file);
        try{if(disposed)return;items.push(fromPhoto(img));}finally{img.close();}
      }
      add(items);
    }catch(e){failure=typeof e.code==='string'?e.code:'image_file';}
    finally{handling=false;show();}
  }
  async function openSound(file){
    if(!file||working())return;
    leave();handling=true;failure='';show();
    const url=URL.createObjectURL(file);
    try{
      if(file.size>20*1024*1024||!/\.(?:wav|m4a|mp3)$/i.test(file.name))throw error('movie_audio');
      const audio=new Audio();
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(error('movie_audio')),10000);
        audio.onloadedmetadata=()=>{clearTimeout(timeout);resolve();};
        audio.onerror=()=>{clearTimeout(timeout);reject(error('movie_audio'));};audio.preload='metadata';audio.src=url;
      });
      if(!Number.isFinite(audio.duration)||audio.duration>180.1||audio.duration<=0)throw error('movie_audio');
      const context=new OfflineAudioContext(2,1,48000);
      const sound=await context.decodeAudioData(await file.arrayBuffer());
      if(sound.duration>180.1||![1,2].includes(sound.numberOfChannels))throw error('movie_audio');
      if(disposed)return;
      clearSound();settings.sound=sound;sourceURL=url;player=audio;changed(true);
    }catch{failure='movie_audio';}
    finally{if(sourceURL!==url)URL.revokeObjectURL(url);handling=false;show();}
  }
  function warn(e){
    if(disposed)return;
    const label=$('movieWarning');failure=e.code||'movie_encode';
    if(label){label.textContent=message(e);label.hidden=false;}
    toast(message(e));
  }
  function paint(){
    const canvas=$('movieCanvas');
    if(!canvas||!timeline||!draw)return;
    frame=Math.max(0,Math.min(timeline.frames-1,frame));
    draw(canvas.getContext('2d',{alpha:false}),frame);
    $('movieScrub').value=String(frame);
    $('movieTime').textContent=stamp(frame/timeline.fps)+' / '+stamp(timeline.frames/timeline.fps)+say(' 秒',' s');
    const active=timeline.shots.findIndex(s=>frame>=s.start&&frame<s.start+s.count);
    for(const [i,n] of all('#movieShots .movie-shot').entries())n.classList.toggle('active-shot',i===active);
  }
  function updatePreview(){
    const canvas=$('movieCanvas');if(!canvas)return;
    $('movieEmpty').hidden=!!scenes.length;
    canvas.hidden=!scenes.length;
    $('movieControls').hidden=!scenes.length;
    $('movieExport').disabled=!scenes.length||working();
    $('movieCount').textContent=scenes.length+' / 20';
    if(!scenes.length){timeline=draw=null;return;}
    try{
      timeline=MotionClips.sequence(scenes,settings.fps);
      const [w,h]=MotionClips.shape(settings.shape,settings.depth);
      draw=MotionClips.painter(timeline,settings);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      $('movieScrub').max=String(timeline.frames-1);
      $('movieSpecs').textContent=w+' × '+h+' · '+settings.fps+' fps · '+stamp(timeline.frames/settings.fps)+say(' 秒',' s');
      paint();
    }catch(e){timeline=draw=null;$('movieExport').disabled=true;warn(e);}
  }
  function changed(redraw=false){
    pause();clearClip();failure='';
    if(redraw)show();
    else{if($('movieWarning'))$('movieWarning').hidden=true;updatePreview();}
  }
  function play(){
    if(playing)return pause();
    if(!timeline)return;
    if(frame>=timeline.frames-1)frame=0;
    const offset=frame/timeline.fps,begin=performance.now();
    if(player&&offset<player.duration){
      player.currentTime=offset;player.play().catch(()=>{if(playing)toast(t.errors.movie_audio);});
    }
    playing=true;$('moviePlay').textContent=say('暫停','Pause');
    const step=()=>{
      if(!playing||disposed)return;
      const at=Math.floor(((performance.now()-begin)/1000+offset)*timeline.fps);
      if(at!==frame){frame=at;paint();}
      if(at>=timeline.frames)return pause();
      raf=requestAnimationFrame(step);
    };
    step();
  }
  async function encode(){
    if(working()||!scenes.length)return;
    leave();failure='';rendering=new AbortController();show();
    const progress=(n,total)=>{
      if(!$('movieProgress'))return;
      $('movieProgress').max=total;$('movieProgress').value=n;
      $('movieProgressText').textContent=say('輸出影片中 ','Encoding ')+Math.floor(100*n/total)+'%';
    };
    try{
      if(scenes.some(x=>x.color&&!x.title.trim()))throw error('movie_caption');
      privateCheck(scenes.map(x=>x.title));
      const next=await MotionClips.render(scenes,settings,progress,rendering.signal);
      if(disposed||rendering.signal.aborted)return;
      clearClip();clip=next;clipURL=URL.createObjectURL(clip.blob);stage='play';
    }catch(e){if(e.code!=='cancelled')failure=e.code||'movie_encode';}
    finally{
      rendering=null;show();
      if(stage==='play'&&current==='comfy')$('moviePlayerDownload')?.focus({preventScroll:true});
    }
  }
  function option(label,id,items,key,update){
    const s=select(items,String(settings[key]),label);s.id=id;
    s.onchange=()=>{
      const value=typeof settings[key]==='number'?Number(s.value):s.value;
      if(key==='fps')frame=Math.round(frame*value/settings.fps);
      settings[key]=value;changed(!!update);
    };
    return field(label,s);
  }
  function secondsSelect(value,label,change){
    const seconds=select(Array.from({length:20},(_,i)=>[(i+1)/2,((i+1)/2)+say(' 秒',' s')]),String(value),label);
    seconds.onchange=()=>{
      const before=value;
      try{change(Number(seconds.value));value=Number(seconds.value);}
      catch(e){seconds.value=String(before);warn(e);}
    };
    return seconds;
  }
  function shot(scene,i){
    const number=String(i+1).padStart(2,'0'),who=say('畫面 ','Scene ')+number;
    const tile=button('','shot-tile',()=>{pause();frame=timeline?.shots[i]?.start||0;paint();});
    tile.setAttribute('aria-label',say('預覽','Preview ')+who);
    const thumb=html('canvas');thumb.width=112;thumb.height=80;
    const ctx=thumb.getContext('2d');
    const fill=()=>{
      if(!scene.image){ctx.fillStyle=scene.color;ctx.fillRect(0,0,112,80);}
      else{
        const w=scene.image.width,h=scene.image.height,r=Math.max(112/w,80/h);
        ctx.drawImage(scene.image,(112-w*r)/2,(80-h*r)/2,w*r,h*r);
      }
    };
    fill();tile.append(thumb,html('span',number));
    const caption=inp(scene.title);caption.maxLength=120;caption.placeholder=scene.color?say('輸入標題','Add title'):say('加入字幕（選填）','Optional caption');
    caption.setAttribute('aria-label',who+say(' 的文字',' text'));caption.className='shot-caption';
    caption.oninput=()=>{scene.title=caption.value;frame=timeline?.shots[i]?.start??0;changed();};
    const change=secondsSelect(scene.seconds,who+say(' 的秒數',' duration'),v=>{
      const old=scene.seconds;scene.seconds=v;
      try{MotionClips.sequence(scenes,settings.fps);}catch(e){scene.seconds=old;throw e;}
      changed();
    });
    const shift=d=>{
      if(!scenes[i+d])return;
      [scenes[i],scenes[i+d]]=[scenes[i+d],scenes[i]];changed(true);frame=timeline.shots[i+d].start;paint();
      all('.shot-caption')[i+d]?.focus({preventScroll:true});
    };
    const up=button('↑','text',()=>shift(-1)),down=button('↓','text',()=>shift(1));
    up.disabled=i===0;down.disabled=i===scenes.length-1;
    const remove=button('','text red',()=>{scenes.splice(i,1);changed(true);},'close');
    for(const [b,desc] of [[up,say('上移','Move up ')],[down,say('下移','Move down ')],[remove,say('移除','Remove ')]])
      b.setAttribute('aria-label',desc+who);
    const tools=group('row shot-tools',change,up,down,remove);
    if(scene.color){
      const color=inp(scene.color,'color');color.setAttribute('aria-label',who+say(' 的背景色',' background'));
      color.oninput=()=>{scene.color=color.value;delete scene.image;fill();frame=timeline?.shots[i]?.start??0;changed();};tools.prepend(color);
    }
    return group('movie-shot',tile,group('shot-fields',caption,tools));
  }
  function show(){
    if(disposed||screen().hidden||current!=='comfy')return;
    leave();
    const photo=inp('','file');photo.id='moviePhotos';photo.multiple=true;photo.hidden=true;photo.accept='image/png,image/jpeg,image/webp';
    photo.onchange=()=>openPhotos([...photo.files]);
    const upload=button(say('加入照片','Add photos'),'secondary',()=>photo.click(),'image');upload.id='movieAddPhotos';
    const time=secondsSelect(duration,say('新畫面的停留時間','Default duration'),v=>duration=v);time.id='movieDuration';
    const list=group('movie-shots',...scenes.map(shot));list.id='movieShots';
    const count=html('small','','caption');count.id='movieCount';
    const area=html('textarea');area.id='movieText';area.rows=3;area.maxLength=2700;area.value=text;area.autocomplete='off';
    area.placeholder=say('每行一張，可在開頭加上色碼\n#2047BC 海邊的早晨\n#087368 和我一起散步','One title per line, with optional color\n#2047BC Morning light\n#087368 A walk by the sea');
    area.oninput=()=>text=area.value;
    const addBtn=button(say('加入文字卡','Add title cards'),'secondary',addText,'plus');addBtn.id='movieAddCards';
    const clear=button(say('全部清除','Clear all'),'text red',async()=>{
      if(!await confirmAction(say('清除這部影片','Clear this video?'),say('會移除照片、文字卡、旁白與尚未下載的影片，原始檔案不受影響。','Remove this draft, narration and unsaved output. Original files stay on your device.')))return;
      scenes.length=0;text='';frame=0;clearSound();changed(true);
    });clear.hidden=!scenes.length&&!settings.sound&&!text;
    const head=group('row spread',html('h2',say('安排畫面','Scenes')),count,clear);
    const pane=group('card area movie-editor',head,group('row spread',photo,upload,group('row',html('span',say('每個新畫面','New scenes'),'caption'),time)),
      html('p',say('可一次選多張 PNG、JPG、WebP。每張最多 12 MiB，最多 20 個畫面，共 60 秒。','Select multiple PNG, JPG or WebP files. Up to 12 MiB each, 20 scenes and 60 seconds total.'),'caption'),
      field(say('文字卡','Title cards'),area),group('row spread',addBtn,html('small',say('先加入，再調整順序和秒數','Add, reorder and set durations'),'caption')),list);
    const audio=inp('','file');audio.id='movieAudio';audio.hidden=true;audio.accept='.wav,.m4a,.mp3,audio/wav,audio/mp4,audio/mpeg';
    audio.onchange=()=>openSound(audio.files[0]);
    const sound=button(settings.sound?say('更換旁白','Replace audio'):say('加入旁白','Add narration'),'secondary',()=>audio.click(),'paperclip');
    const voice=group('row',audio,sound);
    if(settings.sound)voice.append(html('span',stamp(settings.sound.duration)+say(' 秒',' s'),'caption'),
      button(say('移除旁白','Remove audio'),'text red',()=>{clearSound();changed(true);}));
    pane.append(group('movie-audio',voice,html('p',say('MP3、M4A、WAV，最多 20 MiB、3 分鐘。從片頭播放，過長會裁切，不足處保留靜音。','MP3, M4A or WAV. Up to 20 MiB and 3 minutes. Starts at zero, trimmed or padded with silence.'),'caption')));
    const warning=html('p',failure?message({code:failure}):'','warning-message');warning.hidden=!failure;warning.id='movieWarning';warning.setAttribute('role','alert');
    pane.append(warning);
    const preview=html('canvas');preview.id='movieCanvas';preview.setAttribute('role','img');preview.setAttribute('aria-label',say('影片預覽','Video preview'));
    const playButton=button(say('播放','Play'),'secondary',play);playButton.id='moviePlay';
    const scrub=inp(0,'range');scrub.min=0;scrub.step=1;scrub.id='movieScrub';scrub.setAttribute('aria-label',say('拖曳預覽','Scrub video'));
    scrub.oninput=()=>{pause();frame=Number(scrub.value);paint();};
    const currentTime=html('small','0 / 0','caption');currentTime.id='movieTime';
    const controls=group('row movie-controls',playButton,scrub,currentTime);controls.id='movieControls';
    const motion=inp(null,'checkbox');motion.id='movieMotion';motion.checked=settings.motion;
    motion.onchange=()=>{settings.motion=motion.checked;changed();};
    const movement=html('label',null,'check');movement.append(motion,say('文字卡動態效果與滿版照片緩慢推近','Animate titles and zoom cropped photos'));
    const spec=html('span','','caption');spec.id='movieSpecs';
    const empty=group('draw-empty movie-empty',icon('play'),html('strong',say('加入照片或文字，預覽第一個畫面','Add a photo or title to preview')),
      html('p',say('只在這個分頁製作影片，不需要 ComfyUI 或 API 金鑰。','Edit in this tab. No ComfyUI or API key needed.'),'caption'));empty.id='movieEmpty';
    const output=group('movie-exported');output.id='movieExported';
    const live=group('movie-live',empty,preview,controls);live.id='movieLive';live.hidden=stage==='play';
    if(clip){
      const back=button(say('繼續編輯','Continue editing'),'text',()=>{stage='edit';show();},'pencil');
      if(stage==='play')output.append(movieView(clip,clipURL,'modelbridge-'+Date.now()),back);
      else output.append(button(say('查看上次輸出','View export'),'text',()=>{stage='play';show();}));
    }
    const selectors=group('draw-numbers',
      option(say('畫面比例','Aspect ratio'),'movieShape',choices(),'shape'),
      option(say('解析度','Resolution'),'movieDepth',[[720,'720p'],[1080,'1080p']],'depth'),
      option(say('轉場','Transition'),'movieTransition',[['fade',say('淡入淡出','Dissolve')],['cut',say('直接切換','Cut')]],'transition'),
      option(say('照片顯示方式','Photo fit'),'movieFit',[['cover',say('滿版裁切','Crop to fill')],['contain',say('保留全圖','Fit whole image')]],'fit'),
      option(say('輸出格式','Format'),'movieFormat',formats,'format'),
      option(say('每秒影格數','Frame rate'),'movieFps',[[24,'24 fps'],[30,'30 fps']],'fps'));
    const start=button(say('輸出影片','Export video'),'primary',encode,'download');start.id='movieExport';
    const result=group('card area movie-view',group('row spread',html('h2',say('影片預覽','Preview')),spec),live,output,selectors,movement,
      group('row spread',html('span',say('離開或重新整理前請先下載。','Download before reloading or closing.'),'caption'),start));
    const progress=html('progress');progress.id='movieProgress';
    const label=html('span',rendering?say('準備輸出','Preparing'):say('讀取檔案中','Reading files'),'caption');label.id='movieProgressText';label.setAttribute('role','status');
    const stop=button(say('取消輸出','Cancel export'),'secondary',()=>rendering?.abort(),'stop');stop.id='movieCancel';
    const container=group('movie-layout',pane,result);
    if(working()){
      container.querySelectorAll('input,select,textarea,button').forEach(n=>n.disabled=true);
      result.append(rendering?group('row movie-progress',progress,label,stop):label);
    }
    screen().replaceChildren(container);updatePreview();
  }
  return {show,dispose,leave,localize,formats,choices,details,download,downloadImage,movieView,imageActions,addShots,working};
}
