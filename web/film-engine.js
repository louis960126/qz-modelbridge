'use strict';
// Browser-only media operations. No frame, caption or speech is sent off-device.
function createFilmEngine(){
  const live=signal=>{if(signal.aborted||ended())throw error('cancelled');};
  const unpack=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  const id=()=>crypto.randomUUID();
  const wait=signal=>new Promise((resolve,reject)=>{
    live(signal);
    const stop=()=>{clearTimeout(timer);reject(error('cancelled'));};
    const timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve();},1250);
    signal.addEventListener('abort',stop,{once:true});
  });
  async function image(job,index,signal){
    const r=await api('comfy',{action:'image',job,index},signal);
    live(signal);
    const bytes=unpack(r.png);
    const blob=new Blob([bytes],{type:'image/png'});
    const img=await createImageBitmap(blob);
    if(img.width!==r.width||img.height!==r.height||signal.aborted){
      img.close();throw error(signal.aborted?'cancelled':'movie_output');
    }
    return {img,bytes,blob};
  }
  async function voice(scenes,locale,signal){
    if(!locale)return [];
    if(scenes.some(s=>!s.title))throw error('film_script');
    const [language,speaker]=locale.split('/');
    const {audio}=await api('narration',{locale:language,speaker,lines:scenes.map(s=>s.title),confirm:true},signal);
    const context=new OfflineAudioContext(1,1,48000);
    const clips=[];
    for(const wav of audio){
      live(signal);
      try{
        const decoded=await context.decodeAudioData(unpack(wav).buffer);
        const samples=FilmFlow.speech(decoded.getChannelData(0),decoded.sampleRate);
        const clip=new AudioBuffer({length:samples.length,numberOfChannels:1,sampleRate:48000});
        clip.copyToChannel(samples,0);clips.push(clip);
      }catch{throw error('film_voice');}
    }
    return clips;
  }
  function sound(plan,clips){
    if(!clips.length)return null;
    const audio=new AudioBuffer({length:plan.count*48000/plan.fps,numberOfChannels:1,sampleRate:48000});
    for(const [index,clip] of clips.entries()){
      const {start,count}=plan.shots[index];
      if(clip.length>count*48000/plan.fps-4800||clip.sampleRate!==48000)throw error('film_voice_long');
      audio.copyToChannel(clip.getChannelData(0),0,start*48000/plan.fps+2400);
    }
    return audio;
  }
  async function format(plan,requested,hasSound){
    for(const name of requested==='auto'?['mp4','webm']:[requested]){
      if(await ClipCodec.support({...plan,sound:!!hasSound,format:name,detailed:true}))return name;
    }
    throw error('movie_codec');
  }
  // Wrap by measured glyph widths. Fit the full text or stop before rendering.
  function subtitle(ctx,text,width,height,paint){
    const max=width*.85;
    const glyphs=Array.from(text);
    const largest=Math.round(Math.min(width,height)*.061);
    for(let size=Math.max(18,largest);size>=Math.max(13,Math.round(Math.min(width,height)*.036));size--){
      ctx.font='650 '+size+'px "Microsoft JhengHei", "PingFang TC", system-ui, sans-serif';
      let row='';
      const rows=[];
      for(const glyph of glyphs){
        if(row&&ctx.measureText(row+glyph).width>max){
          const last=row.lastIndexOf(' ');
          if(last>row.length*.55&&/[a-z0-9]/i.test(glyph)){
            rows.push(row.slice(0,last).trim());row=row.slice(last+1);
          }else{rows.push(row.trim());row='';}
        }
        row+=glyph;
      }
      if(row.trim())rows.push(row.trim());
      if(rows.length>2)continue;
      if(!paint)return;
      const line=Math.round(size*1.35),w=Math.max(...rows.map(s=>ctx.measureText(s).width))+size*1.2;
      const h=line*rows.length+size*.52,y=height-Math.round(height*.093)-h;
      ctx.fillStyle='rgba(10,19,35,.79)';
      ctx.beginPath();ctx.roundRect((width-w)/2,y,w,h,size*.29);ctx.fill();
      ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';
      rows.forEach((s,i)=>ctx.fillText(s,width/2,y+size*.28+line*(i+.5)));
      return;
    }
    throw error('film_caption_long');
  }
  async function setup(input,signal){
    const {scenes,locale,subs}=input;
    const clips=await voice(scenes,locale,signal);
    const plan=FilmFlow.plan({...input,voiceSeconds:clips.map(v=>v.duration)});
    const selected=await format(plan,input.format,clips.length>0);
    if(subs){
      const context=document.createElement('canvas').getContext('2d');
      for(const s of scenes)if(s.title)subtitle(context,s.title,plan.width,plan.height,false);
    }
    live(signal);
    return {plan,memo:[],format:selected,subs,sound:sound(plan,clips),photo:input.photoFrame,
      save:input.save,port:input.port,first:[],started:Date.now()};
  }
  async function list(pack,port,signal){
    const caps=await api('comfy',{action:'check',hardware:true,port},signal);
    const names=await api('comfy',{action:'videoModels',kind:pack==='lite'?'wan':'i2v',port},signal);
    return {...caps,...names};
  }
  async function render(session,{progress,poster},signal){
    const {plan,port,format,sound,models,photo}=session;
    const {model,unet,vae,clip}=models;
    const get=(data,sig)=>api('comfy',data,sig);
    const options=()=>({port,confirm:true,save:false,requestId:id()});
    const io={
      wait,progress,
      picture:(settings,sig)=>get({...options(),action:'submit',graph:ImageFlow.classic({...settings,model})},sig),
      status:(job,sig)=>get({action:'status',job},sig),
      async frame(job,sig,i){
        const {img,bytes,blob}=await image(job,0,sig);
        try{
          live(sig);poster(img,i,true);session.first[i]=blob;
          const hash=await crypto.subtle.digest('SHA-256',bytes);
          const sha256=[...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
          return {job,index:0,sha256};
        }finally{img.close();}
      },
      video(settings,source,sig){
        const data={...options(),settings:{...settings,unet,vae,clip}};
        if(photo)return studio.uploadPhoto(data,photo,sig);
        return get(source?{...data,action:'i2v',source}:{...data,action:plan.pack==='lite'?'video':'video22'},sig);
      },
      async poster(job,sig,i){
        const {img,blob}=await image(job,0,sig);
        try{live(sig);poster(img,i,false);session.first[i]??=blob;}finally{img.close();}
      },
      async encode(plan,memo,sig){
        const {width,height,fps,count,shots}=plan;
        let pos=0;
        const blob=await ClipCodec.encode({width,height,fps,count,format,sound,detailed:true,signal:sig,
          progress:(frame,total)=>progress('encode',pos,{frame,total}),
          draw:async(ctx,n)=>{
            if(n>=shots[pos].start+shots[pos].count)pos++;
            const shot=shots[pos];
            const {img}=await image(memo[pos].video.job,n-shot.start,sig);
            try{
              live(sig);ctx.drawImage(img,0,0,width,height);
              if(shot.title&&session.subs)subtitle(ctx,shot.title,width,height,true);
            }finally{img.close();}
          }});
        live(sig);
        if(!blob?.size)throw error('movie_output');
        return blob;
      }
    };
    return FilmFlow.dispatch(session,io,signal);
  }
  return {setup,render,list,voice};
}
