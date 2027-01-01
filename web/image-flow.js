'use strict';
// A small, typed subset of ComfyUI API graphs. This file is shared by the page
// and the loopback server. The server always rebuilds and checks the graph.
const ImageFlow=(()=>{
  const fail=(code='image_graph')=>{const e=new Error(code);e.code=code;throw e;};
  const check=(ok,code)=>{if(!ok)fail(code);};
  const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  const own=(obj,k)=>Object.hasOwn(obj,k);
  const privatePattern=/\b(?:sk-(?:ant-|proj-|or-)?[a-zA-Z0-9_-]{16,}|AIza[\w-]{30,}|gsk_[\w-]{20,}|qz-[a-f0-9]{64}|gh[pousr]_[a-zA-Z0-9_]{30,}|github_pat_[\w-]{32,})\b/;
  const size=text=>new TextEncoder().encode(text).byteLength;
  const idKey=s=>typeof s==='string'&&/^\d{1,12}(?::\d{1,12}){0,4}$/.test(s);
  const number=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
  const int=(x,min,max)=>Number.isSafeInteger(x)&&number(x,min,max);
  const safeFile=s=>typeof s==='string'&&s.length<300&&/\.safetensors$/i.test(s)&&
    !/[<>:"|?*%\x00-\x1f\x7f]/.test(s)&&s.split(/[\\/]/).every(x=>x&&x.trim()===x&&!x.endsWith('.')&&x!=='.'&&x!=='..');
  const bounds={
    text:x=>typeof x==='string'&&x.length<=12000&&!x.includes('\0'),
    model:safeFile,option:s=>typeof s==='string'&&/^[a-zA-Z0-9_. +()-]{1,64}$/.test(s)&&!s.includes('..'),
    seed:x=>int(x,0,Number.MAX_SAFE_INTEGER),steps:x=>int(x,1,80),step:x=>int(x,0,10000),
    cfg:x=>number(x,0,40),mix:x=>number(x,0,1),strength:x=>number(x,-10,10),
    coord:x=>int(x,0,2048),side:x=>int(x,1,2048),latent:x=>int(x,64,2048)&&x%8===0,
    single:x=>x===1,color:x=>int(x,0,0xffffff),bool:x=>typeof x==='boolean',prefix:s=>typeof s==='string'&&s.length<500
  };
  const sampling={model:'MODEL',steps:'steps',cfg:'cfg',sampler_name:'option',scheduler:'option',
    positive:'CONDITIONING',negative:'CONDITIONING',latent_image:'LATENT'};
  // No file reader, script, remote service, uploader or custom node is accepted.
  // A filename in a loader is always checked against that server's model list.
  const schema={
    CheckpointLoaderSimple:[{ckpt_name:'model'},['MODEL','CLIP','VAE']],
    UNETLoader:[{unet_name:'model',weight_dtype:'option'},['MODEL']],
    CLIPLoader:[{clip_name:'model',type:'option',device:'?option'},['CLIP']],
    DualCLIPLoader:[{clip_name1:'model',clip_name2:'model',type:'option',device:'?option'},['CLIP']],
    VAELoader:[{vae_name:'model'},['VAE']],
    LoraLoader:[{model:'MODEL',clip:'CLIP',lora_name:'model',strength_model:'strength',strength_clip:'strength'},['MODEL','CLIP']],
    LoraLoaderModelOnly:[{model:'MODEL',lora_name:'model',strength_model:'strength'},['MODEL']],
    CLIPTextEncode:[{clip:'CLIP',text:'text'},['CONDITIONING']],
    CLIPSetLastLayer:[{clip:'CLIP',stop_at_clip_layer:'layer'},['CLIP']],
    ConditioningZeroOut:[{conditioning:'CONDITIONING'},['CONDITIONING']],
    ConditioningCombine:[{conditioning_1:'CONDITIONING',conditioning_2:'CONDITIONING'},['CONDITIONING']],
    FluxGuidance:[{conditioning:'CONDITIONING',guidance:'cfg'},['CONDITIONING'],'comfy_extras.nodes_flux'],
    EmptyLatentImage:[{width:'latent',height:'latent',batch_size:'single'},['LATENT']],
    EmptySD3LatentImage:[{width:'latent',height:'latent',batch_size:'single'},['LATENT'],'comfy_extras.nodes_sd3'],
    KSampler:[{...sampling,seed:'seed',denoise:'mix'},['LATENT']],
    KSamplerAdvanced:[{...sampling,noise_seed:'seed',add_noise:'option',start_at_step:'step',end_at_step:'step',return_with_leftover_noise:'option'},['LATENT']],
    VAEDecode:[{samples:'LATENT',vae:'VAE'},['IMAGE']],
    ImageScale:[{image:'IMAGE',upscale_method:'option',width:'side',height:'side',crop:'option'},['IMAGE']],
    ImageInvert:[{image:'IMAGE'},['IMAGE']],
    EmptyImage:[{width:'side',height:'side',batch_size:'single',color:'color'},['IMAGE']],
    ImageCompositeMasked:[{destination:'IMAGE',source:'IMAGE',x:'coord',y:'coord',resize_source:'bool'},['IMAGE'],'comfy_extras.nodes_mask'],
    PreviewImage:[{images:'IMAGE'},[]],
    SaveImage:[{images:'IMAGE',filename_prefix:'?prefix'},[]]
  };
  bounds.layer=x=>int(x,-24,-1);
  const output=node=>['PreviewImage','SaveImage'].includes(node.class_type);
  function normalize(raw,{save=false,prefix='QZ_ModelBridge'}={}){
    if(typeof raw==='string'){
      check(size(raw)<=256*1024,'image_size');
      try{raw=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{fail();}
    }
    check(record(raw));
    if(Array.isArray(raw.nodes))fail('image_canvas');
    const input=record(raw.prompt)?raw.prompt:raw;
    const keys=Object.keys(input);
    check(keys.length>0&&keys.length<=48,'image_size');
    const graph={},outputs=[],prompts=[],samplers=[],models=[];
    let pixels=0,totalSteps=0;
    for(const id of keys){
      const node=input[id];
      check(idKey(id)&&record(node)&&record(node.inputs));
      const type=node.class_type;
      check(typeof type==='string'&&own(schema,type),'image_node');
      const fields=schema[type][0],values=node.inputs;
      check(Object.keys(values).every(key=>own(fields,key)),'image_node');
      const valid={};
      for(const [key,format] of Object.entries(fields)){
        const optional=format.startsWith('?'),fmt=optional?format.slice(1):format;
        if(optional&&!own(values,key))continue;
        const value=values[key];
        if(own(bounds,fmt)){
          check(bounds[fmt](value),fmt==='model'?'image_model':fmt==='seed'?'image_seed':'image_value');
          if(fmt==='model')models.push({node:id,key,value});
          if(fmt==='text')prompts.push({node:id,key,text:value});
          if(fmt==='seed')samplers.push({node:id,key,value});
          valid[key]=value;
        }else{
          check(Array.isArray(value)&&value.length===2&&idKey(value[0])&&own(input,value[0])&&int(value[1],0,8),'image_link');
          const from=input[value[0]]?.class_type;
          check(own(schema,from)&&schema[from][1][value[1]]===fmt,'image_link');
          valid[key]=[value[0],value[1]];
        }
      }
      if(valid.width&&valid.height)pixels+=valid.width*valid.height;
      if(valid.steps)totalSteps+=valid.steps;
      if(output(node)){
        outputs.push(id);
        graph[id]=save?{class_type:'SaveImage',inputs:{images:valid.images,filename_prefix:prefix}}:
          {class_type:'PreviewImage',inputs:{images:valid.images}};
      }else graph[id]={class_type:type,inputs:valid};
    }
    check(outputs.length>=1&&outputs.length<=4,'image_output');
    const minimal=JSON.stringify(graph);
    check(size(minimal)<=256*1024,'image_size');
    check(!privatePattern.test(minimal),'image_private');
    check(pixels<=16*1024*1024&&totalSteps<=120,'image_size');
    const visited=new Set(),visiting=new Set();
    function visit(id){
      if(visited.has(id))return;
      check(!visiting.has(id),'image_link');visiting.add(id);
      for(const value of Object.values(graph[id].inputs))if(Array.isArray(value))visit(value[0]);
      visiting.delete(id);visited.add(id);
    }
    for(const id of outputs)visit(id);
    check(visited.size===keys.length,'image_link');
    const positive=new Set(),negative=new Set();
    function mark(link,set){
      if(!Array.isArray(link)||set.has(link[0]))return;
      set.add(link[0]);
      for(const v of Object.values(graph[link[0]].inputs))mark(v,set);
    }
    for(const {node} of samplers){
      mark(graph[node].inputs.positive,positive);
      mark(graph[node].inputs.negative,negative);
    }
    for(const p of prompts)p.polarity=positive.has(p.node)===negative.has(p.node)?'other':positive.has(p.node)?'positive':'negative';
    return {graph,outputs,prompts,samplers,models,totalSteps};
  }
  function classic({model,positive,negative='',width=512,height=512,steps=20,cfg=7,seed=42}){
    check(typeof positive==='string'&&positive.trim(),'image_prompt');
    return normalize({
      '1':{class_type:'CheckpointLoaderSimple',inputs:{ckpt_name:model}},
      '2':{class_type:'EmptyLatentImage',inputs:{width,height,batch_size:1}},
      '3':{class_type:'CLIPTextEncode',inputs:{text:positive,clip:['1',1]}},
      '4':{class_type:'CLIPTextEncode',inputs:{text:negative,clip:['1',1]}},
      '5':{class_type:'KSampler',inputs:{model:['1',0],positive:['3',0],negative:['4',0],latent_image:['2',0],
        seed,steps,cfg,sampler_name:'euler',scheduler:'normal',denoise:1}},
      '6':{class_type:'VAEDecode',inputs:{samples:['5',0],vae:['1',2]}},
      '7':{class_type:'PreviewImage',inputs:{images:['6',0]}}
    }).graph;
  }
  // Only fixed recipes can load a first frame. Neither the file reader nor
  // the video nodes are available to the user-supplied graph importer.
  const videoSchema={
    ModelSamplingSD3:[{model:'MODEL',shift:'cfg'},['MODEL'],'comfy_extras.nodes_model_advanced'],
    EmptyHunyuanLatentVideo:[{width:'latent',height:'latent',length:'frames',batch_size:'single'},['LATENT'],'comfy_extras.nodes_hunyuan']
  };
  const firstFrameSchema={
    Wan22ImageToVideoLatent:[{vae:'VAE',width:'latent',height:'latent',length:'frames',batch_size:'single',start_image:'IMAGE'},['LATENT'],'comfy_extras.nodes_wan']
  };
  const videoSizes=[[832,480],[480,832],[640,640],[512,288],[288,512]];
  const lengths=[17,33,49,65,81];
  const frameSizes=[[832,480],[480,832],[640,640],[1280,704],[704,1280]];
  const frameLengths=[17,33,49,65,81,97,121];
  function bestSize(width,height){
    const ratio=width/height;
    const score=([w,h])=>Math.abs(Math.log((w/h)/ratio));
    return frameSizes.slice(0,3).sort((a,b)=>score(a)-score(b))[0];
  }
  const i2vFiles={
    unet:['wan2.2_ti2v_5B_fp16.safetensors'],
    vae:['wan2.2_vae.safetensors'],
    clip:['umt5_xxl_fp8_e4m3fn_scaled.safetensors','umt5_xxl_fp16.safetensors']
  };
  function videoFile(kind,key,file){
    if(!safeFile(file)||!own(i2vFiles,key))return false;
    const name=file.split(/[\\/]/).at(-1).toLowerCase();
    const match=i2vFiles[key].some(f=>name===f.toLowerCase());
    return kind==='i2v'?match:kind==='wan'&&(key==='clip'||!match);
  }
  function frameCrop(sw,sh,width,height){
    check([sw,sh,width,height].every(v=>int(v,1,4096)),'image_size');
    // Match common_upscale(..., "bilinear", "center"), including ties-to-even.
    const round=n=>n%1===0.5?Math.round(n/2)*2:Math.round(n);
    const old=sw/sh,ratio=width/height;
    const x=old>ratio?round((sw-sw*(ratio/old))/2):0;
    const y=old<ratio?round((sh-sh*(old/ratio))/2):0;
    check(sw>2*x&&sh>2*y,'image_aspect');
    return {x,y,w:sw-2*x,h:sh-2*y};
  }
  const wan=settings=>videoPlan(settings,null);
  function wanImage(settings,filename='QZ_first_frame.png'){
    check(typeof filename==='string'&&/^QZ_(?:first_frame|input_[0-9a-f]{36})\.png$/.test(filename),'image_upload');
    return videoPlan(settings,filename);
  }
  // The same native 5B node accepts text with no start_image. This is a
  // separate fixed route so an imported graph cannot request a file reader.
  const wanText=settings=>videoPlan(settings,null,true);
  function videoPlan(settings,filename,text22=false){
    const fiveB=!!filename||text22;
    check(record(settings)&&Object.keys(settings).every(k=>
      ['unet','clip','vae','positive','negative','seed','width','height','steps','length'].includes(k)),'image_graph');
    const {unet,clip,vae,positive,negative='',seed,width,height,steps,length}=settings;
    for(const [key,file] of Object.entries({unet,clip,vae}))
      check(videoFile(fiveB?'i2v':'wan',key,file),fiveB?'image_i2v_model':'image_model');
    check(bounds.text(positive)&&positive.trim()&&bounds.text(negative),'image_prompt');
    check(bounds.seed(seed),'image_seed');
    check(int(steps,1,50),'image_value');
    const sizes=fiveB?frameSizes:videoSizes,durations=fiveB?frameLengths:lengths;
    check(sizes.some(([w,h])=>width===w&&height===h)&&durations.includes(length)&&width*height*length<=(fiveB?110000000:34000000),'image_size');
    check(!privatePattern.test(JSON.stringify(settings)),'image_private');
    const graph={
      '1':{class_type:'UNETLoader',inputs:{unet_name:unet,weight_dtype:'default'}},
      '2':{class_type:'ModelSamplingSD3',inputs:{model:['1',0],shift:8}},
      '3':{class_type:'CLIPLoader',inputs:{clip_name:clip,type:'wan',device:'default'}},
      '4':{class_type:'CLIPTextEncode',inputs:{clip:['3',0],text:positive}},
      '5':{class_type:'CLIPTextEncode',inputs:{clip:['3',0],text:negative}},
      '6':{class_type:'EmptyHunyuanLatentVideo',inputs:{width,height,length,batch_size:1}},
      '7':{class_type:'KSampler',inputs:{model:['2',0],seed,steps,cfg:6,sampler_name:'uni_pc',scheduler:'simple',
        positive:['4',0],negative:['5',0],latent_image:['6',0],denoise:1}},
      '8':{class_type:'VAELoader',inputs:{vae_name:vae}},
      '9':{class_type:'VAEDecode',inputs:{samples:['7',0],vae:['8',0]}},
      '10':{class_type:'PreviewImage',inputs:{images:['9',0]}}
    };
    if(fiveB){
      if(filename)graph['11']={class_type:'LoadImage',inputs:{image:filename+' [temp]'}};
      graph['6']={class_type:'Wan22ImageToVideoLatent',inputs:{vae:['8',0],width,height,length,batch_size:1,
        ...(filename?{start_image:['11',0]}:{})}};
      graph['7'].inputs.cfg=5;
    }
    return {graph,outputs:['10'],video:{width,height,count:length,fps:fiveB?24:16},...(filename?{filename}:{}),
      prompts:[{node:'4',polarity:'positive',text:positive},{node:'5',polarity:'negative',text:negative}],
      models:[{node:'1',key:'unet_name',value:unet},{node:'3',key:'clip_name',value:clip},{node:'8',key:'vae_name',value:vae}],
      samplers:[{node:'7',key:'seed',value:seed}],totalSteps:steps};
  }
  // One temporary output per scene. The actual returned pixels, not just
  // the color strings, will be composited with local typography and motion.
  function cards(colors,width,height){
    check(Array.isArray(colors)&&colors.length>=1&&colors.length<=4&&colors.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)),'image_color');
    check([[1280,720],[720,1280],[720,720]].some(([w,h])=>w===width&&h===height),'image_size');
    const graph={};
    colors.forEach((color,i)=>{
      const n=String(i*2+1);
      graph[n]={class_type:'EmptyImage',inputs:{width,height,batch_size:1,color:parseInt(color.slice(1),16)}};
      graph[i*2+2]={class_type:'PreviewImage',inputs:{images:[n,0]}};
    });
    return normalize(graph);
  }
  function palette(colors,width=1200,height=400){
    check(Array.isArray(colors)&&colors.length>=1&&colors.length<=8&&colors.every(x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)),'image_color');
    check(int(width,64,2048)&&int(height,64,2048),'image_size');
    const graph={};let n=0;
    const add=(class_type,inputs)=>{const id=String(++n);graph[id]={class_type,inputs};return [id,0];};
    const layer=(color,w)=>add('EmptyImage',{width:w,height,batch_size:1,color:parseInt(color.slice(1),16)});
    let image=layer(colors[0],width);
    for(let i=1;i<colors.length;i++){
      const x=Math.floor(i*width/colors.length);
      const source=layer(colors[i],Math.floor((i+1)*width/colors.length)-x);
      image=add('ImageCompositeMasked',{destination:image,source,x,y:0,resize_source:false});
    }
    add('PreviewImage',{images:image});
    return normalize(graph).graph;
  }
  // Layout math only. Neither a filename nor a general-purpose loader
  // can be supplied by an imported graph or an image sizing request.
  function layout(w,h,settings){
    check(int(w,1,4096)&&int(h,1,4096)&&w*h<=8*1024*1024,'image_size');
    check(record(settings)&&Object.keys(settings).every(k=>['fit','background','invert','targets'].includes(k)),'image_value');
    const {fit,background,invert,targets}=settings;
    check(['pad','center','stretch'].includes(fit)&&typeof invert==='boolean'&&
      typeof background==='string'&&/^#[0-9a-f]{6}$/i.test(background),'image_value');
    check(Array.isArray(targets)&&targets.length>0&&targets.length<=4,'image_output');
    const sizes=new Set();
    let area=0;
    const formats=targets.map(pair=>{
      check(Array.isArray(pair)&&pair.length===2&&pair.every(x=>int(x,64,2048)),'image_size');
      const [width,height]=pair;
      const tag=width+'x'+height;
      check(!sizes.has(tag),'image_duplicate');sizes.add(tag);
      area+=width*height;
      if(fit==='center')check(Math.min(w,h*width/height)>=1&&Math.min(h,w*height/width)>=1,'image_aspect');
      const ratio=Math.min(width/w,height/h);
      const sw=fit==='pad'?Math.max(1,Math.min(width,Math.round(w*ratio))):width;
      const sh=fit==='pad'?Math.max(1,Math.min(height,Math.round(h*ratio))):height;
      return {width,height,sw,sh,x:Math.floor((width-sw)/2),y:Math.floor((height-sh)/2),crop:fit==='center'?'center':'disabled'};
    });
    check(area<=8*1024*1024,'image_size');
    return {formats,fit,invert,background:parseInt(background.slice(1),16)};
  }
  const colorsFrom=text=>[...new Set((String(text).match(/#[0-9a-f]{6}(?![0-9a-f])/gi)||[]).map(s=>s.toUpperCase()))].slice(0,8);
  return {schema,videoSchema,firstFrameSchema,videoSizes,lengths,frameSizes,frameLengths,bestSize,wan,wanImage,wanText,videoFile,i2vFiles,frameCrop,cards,normalize,classic,palette,layout,safeFile,colorsFrom,looksPrivate:text=>privatePattern.test(text)};
})();
if(typeof module!=='undefined')module.exports=ImageFlow;
