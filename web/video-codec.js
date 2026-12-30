'use strict';
// Self-contained muxers for the tracks this editor encodes. They never parse or
// splice an existing container. All timestamps are computed from frame numbers.
const ClipCodec=(()=>{
  const check=(v,tag='movie_encode')=>{if(!v)throw Object.assign(new Error(tag),{code:tag});};
  const bytes=n=>new Uint8Array(n),utf=s=>new TextEncoder().encode(s);
  const b=(...v)=>Uint8Array.from(v);
  const u16=x=>b(x>>8,x),u24=x=>b(x>>16,x>>8,x),u32=x=>b(x>>>24,x>>>16,x>>>8,x);
  const cat=(...parts)=>{
    const raw=bytes(parts.reduce((n,p)=>n+p.length,0));let offset=0;
    for(const piece of parts){raw.set(piece,offset);offset+=piece.length;}
    return raw;
  };
  const box=(tag,...parts)=>cat(u32(8+parts.reduce((n,p)=>n+p.length,0)),utf(tag),...parts);
  const full=(tag,flags,...parts)=>box(tag,u32(flags),...parts);
  const identity=cat(u32(65536),bytes(12),u32(65536),bytes(12),u32(1073741824));
  const rate=48000,blockSize=1024;
  function track({id,width,height,packets,offset,unit,config,ticks,delay=0}){
    const sound=id===2;
    const tkhd=full('tkhd',7,bytes(8),u32(id),bytes(4),u32(ticks),bytes(12),u16(sound?256:0),bytes(2),
      identity,u32(width*65536),u32(height*65536));
    const edts=sound?box('edts',full('elst',0,u32(1),u32(ticks),u32(delay),u16(1),u16(0))):bytes(0);
    const mdhd=full('mdhd',0,bytes(8),u32(rate),u32(unit*packets.length),u16(0x55c4),bytes(2));
    const hdlr=full('hdlr',0,bytes(4),utf(sound?'soun':'vide'),bytes(12),utf(sound?'Sound':'Video'),b(0));
    const self=box('dinf',full('dref',0,u32(1),full('url ',1)));
    const header=sound?full('smhd',0,bytes(4)):full('vmhd',1,bytes(8));
    const entry=cat(bytes(6),u16(1));
    let description;
    if(sound){
      const desc=(tag,data)=>{check(data.length<128);return cat(b(tag,data.length),data);};
      const decoder=desc(4,cat(b(0x40,0x15),u24(0),u32(192000),u32(128000),desc(5,config)));
      const es=desc(3,cat(u16(2),b(0),decoder,desc(6,b(2))));
      description=box('mp4a',entry,bytes(8),u16(2),u16(16),bytes(4),u32(rate*65536),full('esds',0,es));
    }else{
      description=box('avc1',entry,bytes(16),u16(width),u16(height),u32(72*65536),u32(72*65536),
        bytes(4),u16(1),bytes(32),u16(24),u16(0xffff),box('avcC',config));
    }
    const keys=packets.flatMap((p,i)=>p.key?[u32(i+1)]:[]);
    const table=box('stbl',full('stsd',0,u32(1),description),
      full('stts',0,u32(1),u32(packets.length),u32(unit)),
      sound?bytes(0):full('stss',0,u32(keys.length),...keys),
      full('stsc',0,u32(1),u32(1),u32(packets.length),u32(1)),
      full('stsz',0,u32(0),u32(packets.length),...packets.map(p=>u32(p.data.length))),
      full('stco',0,u32(1),u32(offset)));
    return box('trak',tkhd,edts,box('mdia',mdhd,hdlr,box('minf',header,self,table)));
  }
  function mp4({width,height,fps,video,audio,videoConfig,audioConfig}){
    check(videoConfig?.length>=7&&videoConfig[0]===1&&video[0]?.key&&rate%fps===0);
    const ticks=video.length*rate/fps;
    const ftyp=box('ftyp',utf('isom'),u32(512),utf('isomiso2avc1mp41'));
    const size=list=>list.reduce((n,p)=>n+p.data.length,0);
    const mvhd=full('mvhd',0,bytes(8),u32(rate),u32(ticks),u32(65536),u16(256),bytes(10),identity,bytes(24),u32(audio.length?3:2));
    const videoBytes=size(video),total=videoBytes+size(audio);
    const prefix=offset=>box('moov',mvhd,
      track({id:1,width,height,packets:video,offset,unit:rate/fps,config:videoConfig,ticks}),
      audio.length?track({id:2,width:0,height:0,packets:audio,offset:offset+videoBytes,unit:blockSize,
        config:audioConfig||b(0x11,0x90),ticks,
        delay:Math.max(0,Math.min(audio.length*blockSize-ticks,Math.round(-audio[0].time*rate/1e6)))}):bytes(0));
    const moov=prefix(ftyp.length+prefix(0).length+8);
    return new Blob([ftyp,moov,u32(8+total),utf('mdat'),...video.map(p=>p.data),...audio.map(p=>p.data)],{type:'video/mp4'});
  }
  const vsize=n=>{
    check(Number.isInteger(n)&&n>=0&&n<0xfffffff);
    if(n<127)return b(0x80+n);
    if(n<16383)return u16(0x4000+n);
    if(n<2097151)return u24(0x200000+n);
    return u32(0x10000000+n);
  };
  const id=k=>k>0xffffff?u32(k):k>0xffff?u24(k):k>255?u16(k):b(k);
  const elem=(k,...body)=>cat(id(k),vsize(body.reduce((n,x)=>n+x.length,0)),...body);
  const uint=(k,x)=>elem(k,id(x));
  const real=(k,x)=>{const a=bytes(8);new DataView(a.buffer).setFloat64(0,x);return elem(k,a);};
  function webm({width,height,fps,video,audio,audioConfig}){
    check(video[0]?.key);
    const header=elem(0x1a45dfa3,uint(0x4286,1),uint(0x42f7,1),uint(0x42f2,4),uint(0x42f3,8),
      elem(0x4282,utf('webm')),uint(0x4287,4),uint(0x4285,2));
    const info=elem(0x1549a966,uint(0x2ad7b1,1000000),real(0x4489,video.length*1000/fps),
      elem(0x4d80,utf('ModelBridge')),elem(0x5741,utf('ModelBridge')));
    const v=elem(0xae,uint(0xd7,1),uint(0x73c5,1),uint(0x83,1),elem(0x86,utf('V_VP8')),
      uint(0x23e383,Math.round(1e9/fps)),elem(0xe0,uint(0xb0,width),uint(0xba,height)));
    let a=bytes(0),discard=0;
    if(audio.length){
      const privateData=audioConfig?.length>=19?audioConfig:cat(utf('OpusHead'),b(1,2,56,1,128,187,0,0,0,0,0));
      const skip=privateData[10]+256*privateData[11];
      discard=Math.max(0,audio.length*960-skip-video.length*rate/fps);
      a=elem(0xae,uint(0xd7,2),uint(0x73c5,2),uint(0x83,2),elem(0x86,utf('A_OPUS')),
        elem(0x63a2,privateData),uint(0x56aa,Math.round(skip*1e9/rate)),uint(0x56bb,80000000),
        elem(0xe1,real(0xb5,rate),uint(0x9f,2)));
    }
    const tracks=elem(0x1654ae6b,v,a);
    // Hard key-frame boundaries keep every cluster independently seekable.
    const frames=[...video.map(p=>({...p,track:1})),...audio.map((p,i)=>({...p,track:2,time:i*20000}))].sort((p,q)=>p.time-q.time);
    const clusters=[],cues=[];
    let pos=info.length+tracks.length,start=0,blocks=[];
    function flush(){
      if(!blocks.length)return;
      const chunk=elem(0x1f43b675,uint(0xe7,start),...blocks);
      cues.push(elem(0xbb,uint(0xb3,start),elem(0xb7,uint(0xf7,1),uint(0xf1,pos))));
      clusters.push(chunk);pos+=chunk.length;blocks=[];
    }
    for(const p of frames){
      const t=Math.round(p.time/1000);
      if(p.track===1&&p.key&&t-start>=900){flush();start=t;}
      check(t>=start&&t-start<32768);
      if(p.track===2&&discard&&p.time===(audio.length-1)*20000){
        blocks.push(elem(0xa0,elem(0xa1,b(0x82),u16(t-start),b(0),p.data),elem(0x75a2,u32(Math.round(discard*1e9/rate)))));
      }else blocks.push(elem(0xa3,b(0x80+p.track),u16(t-start),b(p.key||p.track===2?128:0),p.data));
    }
    flush();
    const index=elem(0x1c53bb6b,...cues);
    return new Blob([header,id(0x18538067),vsize(pos+index.length),info,tracks,...clusters,index],{type:'video/webm'});
  }

  function specification(format,width,height,fps,sound,detailed=false){
    check(['mp4','webm'].includes(format)&&[16,24,30].includes(fps)&&
      [width,height].every(n=>Number.isInteger(n)&&n>=64&&n<=1920&&n%2===0)&&width*height<=2073600,'movie_size');
    const avc=format==='mp4';
    const bitrate=detailed?(width*height>=800000?8000000:4500000):width*height>1000000?6500000:3500000;
    const video={codec:avc?'avc1.420028':'vp8',width,height,framerate:fps,bitrate,
      latencyMode:'realtime',...(avc?{avc:{format:'avc'}}:{})};
    const audio=sound?{codec:avc?'mp4a.40.2':'opus',bitrate:128000,sampleRate:rate,numberOfChannels:2,...(avc?{aac:{format:'aac'}}:{})}:null;
    return {video,audio};
  }
  async function support(options){
    const {format,width,height,fps,sound,detailed}=options,cfg=specification(format,width,height,fps,sound,detailed);
    try{
      if(!globalThis.VideoEncoder||!globalThis.VideoFrame||!(await VideoEncoder.isConfigSupported(cfg.video)).supported)return false;
      return !cfg.audio||!!(globalThis.AudioEncoder&&globalThis.AudioData&&(await AudioEncoder.isConfigSupported(cfg.audio)).supported);
    }catch{return false;}
  }
  // Encode one stereo block at a time. The video duration determines the audio
  // length. A short narration is padded with silence, a long one is trimmed.
  async function encode({width,height,fps,count,format,draw,sound,signal,detailed=false,progress=()=>{}}){
    check(Number.isInteger(count)&&count>=1&&count<=fps*60,'movie_size');
    check(await support({width,height,fps,format,sound,detailed}),'movie_codec');
    const cfg=specification(format,width,height,fps,sound,detailed);
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{alpha:false});
    const data={width,height,fps,video:[],audio:[]};
    let failed=false,total=0,encoder,audio;
    const guard=()=>{
      if(signal?.aborted)throw Object.assign(new Error('cancelled'),{code:'cancelled'});
      check(!failed);check(total<=96*1024*1024,'movie_size');
    };
    const callbacks=type=>({
      output(chunk,meta){
        if(failed||signal?.aborted)return;
        total+=chunk.byteLength;
        if(total>96*1024*1024)return;
        const a=bytes(chunk.byteLength);chunk.copyTo(a);
        data[type].push({data:a,time:chunk.timestamp,key:chunk.type==='key'});
        const info=meta?.decoderConfig?.description;
        if(info){
          const current=data[type+'Config'],next=new Uint8Array(info).slice();
          if(current&&(current.length!==next.length||current.some((v,i)=>v!==next[i])))failed=true;
          data[type+'Config']=next;
        }
      },
      error(){failed=true;}
    });
    const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
    async function ready(e,limit){
      guard();
      const deadline=performance.now()+30000;
      while(e.encodeQueueSize>=limit){await yieldFrame();guard();check(performance.now()<deadline);}
    }
    try{
      guard();
      encoder=new VideoEncoder(callbacks('video'));encoder.configure(cfg.video);
      for(let i=0;i<count;i++){
        await ready(encoder,3);
        const timestamp=Math.round(i*1e6/fps),duration=Math.round((i+1)*1e6/fps)-timestamp;
        ctx.save();
        try{await draw(ctx,i);}finally{ctx.restore();}
        guard();
        const frame=new VideoFrame(canvas,{timestamp,duration});
        try{encoder.encode(frame,{keyFrame:i%fps===0});}finally{frame.close();}
        progress(i+1,count);
        if(i%8===0)await yieldFrame();
      }
      await encoder.flush();guard();encoder.close();
      check(data.video.length===count&&data.video.every((v,i)=>Math.abs(v.time-Math.round(i*1e6/fps))<=1));
      if(sound){
        check(sound.sampleRate===rate&&[1,2].includes(sound.numberOfChannels),'movie_audio');
        audio=new AudioEncoder(callbacks('audio'));audio.configure(cfg.audio);
        const frames=format==='mp4'?blockSize:960,limit=count*rate/fps;
        for(let offset=0;offset<limit;offset+=frames){
          await ready(audio,8);
          const count=Math.min(frames,limit-offset),samples=new Float32Array(count*2);
          for(let ch=0;ch<2;ch++){
            const src=sound.getChannelData(Math.min(ch,sound.numberOfChannels-1));
            samples.set(src.subarray(offset,offset+count),ch*count);
          }
          const item=new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:count,
            numberOfChannels:2,timestamp:Math.round(offset*1e6/rate),data:samples});
          try{audio.encode(item);}finally{item.close();}
        }
        await audio.flush();guard();
        check(data.audio.length>0);
      }
      return format==='mp4'?mp4(data):webm(data);
    }catch(e){
      guard();if(typeof e.code==='string')throw e;
      check(false);
    }finally{
      if(encoder&&encoder.state!=='closed')encoder.close();
      if(audio&&audio.state!=='closed')audio.close();
      canvas.width=canvas.height=1;
    }
  }
  return {encode,support,specification,mp4,webm};
})();
if(typeof module!=='undefined')module.exports=ClipCodec;
