'use strict';
// Pure planning and a resumable, sequential dispatcher. A retry with a known
// reference observes that reference first. An ambiguous POST is never replayed.
const FilmFlow=(()=>{
  const fail=code=>{throw Object.assign(new Error(code),{code});};
  const check=(condition,code='film_input')=>{if(!condition)fail(code);};
  const lines=s=>String(s??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const packs=['studio','wan22','lite'];
  const sizes={lite:[[512,288],[288,512],[640,640]],normal:[[832,480],[480,832],[640,640]],hd:[[1280,704],[704,1280],[640,640]]};
  const durations=pack=>pack==='lite'?[17,33,49,65,81]:[17,33,49,65,81,97,121];
  const rate=pack=>pack==='lite'?16:24;
  const neg='freeze frame, static, flicker, camera shake, stutter, distorted shapes, morphing, overexposure, blurry, watermark, logo, subtitles, text';
  const styles={
    natural:['',''],
    film:['cinematic still, soft natural light, photorealistic, clear composition, fine detail','Cinematic tracking shot, smooth continuous motion, realistic physics and natural light.'],
    miniature:['handcrafted miniature diorama, tactile materials, macro photography, shallow depth of field','A small handcrafted world comes alive, slow steady camera movement, natural motion.'],
    ink:['delicate watercolor illustration, layered pigment, textured paper, clean shapes','Gentle flowing watercolor motion, preserve the painted texture.']
  };
  function recommend(machine={},engine=null,availability={}){
    const gpu=engine||machine.gpus?.[0];
    const gib=1024**3;
    const vram=gpu?.type==='cpu'?0:(gpu?.total||0)/gib;
    const ram=(machine.ram||0)/gib;
    const compact=vram<10||ram>0&&ram<15;
    const ideal=compact?'lite':vram>=14&&(!ram||ram>=23)?'studio':'wan22';
    const fits=id=>!availability[id]||availability[id].free==null||
      availability[id].free>=availability[id].remaining+availability[id].reserve;
    const choices=ideal==='studio'?['studio','wan22','lite']:ideal==='wan22'?['wan22','lite']:['lite'];
    const possible=choices.filter(fits);
    // Prefer a compatible set already present on disk before suggesting a
    // multi-gigabyte download. Its actual integrity is still checked on use.
    const installed=possible.find(id=>availability[id]?.remaining===0&&!availability[id].toCheck);
    const pack=installed||possible[0]||ideal;
    const quality=pack==='lite'&&vram<7?'quick':'normal';
    const length=pack==='lite'?(quality==='quick'?17:33):49;
    return {pack,quality,length,vram,ram,gpu,ideal,reused:!!installed&&installed!==ideal&&fits(ideal),space:fits(pack),limited:!gpu||vram<7,
      busy:gpu?.free!=null&&gpu.total>0&&gpu.free<gpu.total*.4};
  }
  function script(prompt,caption='',photo=false){
    const entries=lines(prompt),sub=lines(caption);
    check(entries.length>=1&&entries.length<=(photo?1:4),photo?'film_photo_lines':'film_lines');
    check(!sub.length||sub.length===entries.length,'film_caption_count');
    return entries.map((entry,i)=>{
      const chunks=entry.split('||').map(x=>x.trim());
      check(chunks.length<=2&&chunks.every(x=>x&&x.length<=1500&&!/[\x00-\x08\x0b-\x1f\x7f]/.test(x)),'film_lines');
      const title=sub[i]||'';
      check(title.length<=96&&!/[<>\x00-\x1f\x7f]/.test(title),'film_script');
      return {still:chunks[0],motion:chunks.at(-1),title};
    });
  }
  function plan({pack,quality,shape,length,seed,style='natural',scenes,photo=false,voiceSeconds=[]}){
    check(packs.includes(pack)&&['quick','normal','hd'].includes(quality)&&['wide','tall','square'].includes(shape)&&
      durations(pack).includes(length)&&Number.isSafeInteger(seed)&&seed>=0&&seed<=4294967295&&Object.hasOwn(styles,style));
    check(scenes.length>0&&scenes.length<=4&&(!photo||(pack==='wan22'&&scenes.length===1)));
    check(!voiceSeconds.length||voiceSeconds.length===scenes.length,'film_script');
    const lite=pack==='lite',fps=rate(pack);
    const dims=lite&&quality!=='hd'?sizes.lite:!lite&&quality==='hd'?sizes.hd:sizes.normal;
    const ix=['wide','tall','square'].indexOf(shape);
    const [width,height]=dims[ix];
    const steps=quality==='quick'?14:quality==='hd'?30:lite?26:25;
    const [sw,sh]=[[1216,704],[704,1216],[1024,1024]][ix];
    const [imageStyle,actionStyle]=styles[style];
    let total=0;
    const shots=scenes.map(({still,motion,title},i)=>{
      const start=total,voice=voiceSeconds[i]??0;
      check(Number.isFinite(voice)&&voice>=0,'film_voice');
      const count=durations(pack).find(n=>n>=length&&(!voice||n/fps>=voice+.14));
      check(count,'film_voice_long');
      total+=count;
      const s=(seed+i*2)>>>0;
      const picture=pack==='studio'?{seed:s,width:sw,height:sh,steps:quality==='quick'?14:26,cfg:6,
        positive:[still,imageStyle].filter(Boolean).join(', '),
        negative:'watermark, text, captions, blurry, low quality, distorted proportions, collage'}:null;
      const video={positive:[motion,actionStyle].filter(Boolean).join(' '),negative:neg,seed:picture?(s+1)>>>0:s,
        width,height,length:count,steps};
      return {title,picture,video,start,count};
    });
    return {pack,quality,shape,photo,width,height,count:total,fps,shots,steps,seed,seconds:total/fps};
  }
  function bind(pack,files,listed){
    const id=pack==='lite'?'21':'22';
    const match=(key,name)=>{
      check(typeof name==='string','film_models');
      const found=(listed[key]||[]).find(v=>v.replaceAll('\\','/')===name.replaceAll('\\','/'));
      check(found,'film_models');
      return found;
    };
    return {unet:match('unet',files['wan'+id]),vae:match('vae',files['vae'+id]),clip:match('clip',files.clip),
      ...(pack==='studio'?{model:match('models',files.sdxl)}:{})};
  }
  function clock(frame,fps){
    const value=Math.round(1000*frame/fps);
    const pad=x=>String(x).padStart(2,'0');
    return pad(Math.floor(value/3600000))+':'+pad(Math.floor(value/60000)%60)+':'+pad(Math.floor(value/1000)%60)+','+String(value%1000).padStart(3,'0');
  }
  function srt(plan){
    return plan.shots.map((s,i)=>[i+1,clock(s.start,plan.fps)+' --> '+clock(s.start+s.count,plan.fps),s.title,''].join('\r\n')).join('\r\n');
  }
  const live=signal=>check(!signal?.aborted,'cancelled');
  async function dispatch(session,io,signal){
    const {plan,memo}=session;
    check(!session.uncertain,'image_uncertain');
    live(signal);
    const observe=async(stage,index,submit)=>{
      const box=memo[index];
      let ref=box[stage];
      io.progress(stage,index,ref);
      if(!ref){
        live(signal);
        try{ref=await submit();}
        catch(e){
          if(['connect','image_uncertain','incomplete','cancelled'].includes(e.code)||signal?.aborted)session.uncertain=true;
          throw e;
        }
        check(ref?.job,'image_uncertain');box[stage]=ref;
      }
      session.current=ref;
      let missing=0,errors=0;
      while(!ref.finished&&ref.state!=='completed'){
        live(signal);io.progress(stage,index,ref);
        await io.wait(signal);live(signal);
        try{
          const state=await io.status(ref.job,signal);
          check(state.job===ref.job,'image_job');
          ref=state;box[stage]=ref;session.current=ref;errors=0;
        }catch(e){
          if(['image_network','connect'].includes(e.code)&&++errors<4)continue;
          throw e;
        }
        if(ref.state==='unknown'){if(++missing>=8)fail('film_unknown');}else missing=0;
      }
      live(signal);session.current=null;
      if(ref.state!=='completed'){session.failed=true;fail(ref.state==='removed'?'film_removed':'film_render');}
      return ref;
    };
    for(let i=0;i<plan.shots.length;i++){
      live(signal);
      const s=plan.shots[i],cache=memo[i]??={};
      if(s.picture&&!cache.source){
        const pic=await observe('picture',i,()=>io.picture(s.picture,signal));
        check(pic.count===1,'image_output');
        const source=await io.frame(pic.job,signal,i);
        check(source?.job===pic.job&&source.index===0&&/^[a-f0-9]{64}$/.test(source.sha256),'image_frame');
        cache.source=source;
      }
      live(signal);
      const job=await observe('video',i,()=>io.video(s.video,cache.source,signal));
      check(job.count===s.count&&job.video?.width===plan.width&&job.video?.height===plan.height&&
        job.video?.fps===plan.fps&&job.video?.count===s.count,'movie_output');
      if(!cache.previewed&&io.poster){await io.poster(job.job,signal,i);cache.previewed=true;}
    }
    live(signal);io.progress('encode',0);
    return io.encode(plan,memo,signal);
  }
  // Trim only a long, quiet tail. Keep 100 ms after the last audible sample,
  // all internal pauses and the natural attack. Do not stretch spoken words.
  function speech(samples,rate){
    check(samples instanceof Float32Array&&samples.length>0&&rate===48000,'film_voice');
    let last=-1,peak=0,energy=0;
    for(let i=0;i<samples.length;i++){
      const v=Math.abs(samples[i]);
      check(Number.isFinite(v),'film_voice');
      if(v>.001)last=i;
      peak=Math.max(peak,v);energy+=v*v;
    }
    check(peak>.01&&last>=0,'film_voice');
    const end=Math.min(last+1+Math.round(.10*rate),samples.length);
    const gain=Math.min(.89/peak,2,Math.max(1,.078/Math.sqrt(energy/end)));
    const buffer=samples.slice(0,end);
    for(let i=0;i<end;i++)buffer[i]*=gain;
    return buffer;
  }
  // Estimate only remaining network transfer, excluding GPU work and checksum
  // verification. Discard stale measurements on phase changes and long stalls.
  function speedometer(){
    let samples=[],previous='';
    return (event,ms)=>{
      const {phase,id,transferred,planned}=event;
      if(phase!=='download'||!Number.isFinite(ms)||!Number.isSafeInteger(transferred)||
        !Number.isSafeInteger(planned)||transferred<0||transferred>planned){
        previous='';samples=[];return null;
      }
      const prior=samples.at(-1);
      if(id!==previous||prior&&(ms<=prior.ms||ms-prior.ms>5000||transferred<prior.transferred))samples=[];
      previous=id;
      samples.push({ms,transferred});
      while(samples.length>1&&(samples.length>40||ms-samples[0].ms>12000))samples.shift();
      const left=planned-transferred,span=ms-samples[0].ms;
      const rate=span>=1800?(transferred-samples[0].transferred)*1000/span:0;
      return {left,rate,seconds:rate&&left?Math.ceil(left/rate):null};
    };
  }
  function preferences(value){
    if(!value||!['wide','tall','square'].includes(value.shape)||!['normal','hd','quick'].includes(value.quality)||
      !['mp4','webm','auto'].includes(value.format)||!Object.hasOwn(styles,value.style)||
      typeof value.style!=='string'||![16,24].includes(value.fps)||!durations(value.fps===16?'lite':'wan22').includes(value.length))return null;
    const {shape,quality,style,format,fps,length}=value;
    return {shape,quality,style,format,fps,length};
  }
  return {rate,durations,recommend,script,plan,bind,srt,dispatch,preferences,speech,speedometer};
})();
if(typeof module!=='undefined')module.exports=FilmFlow;
