'use strict';
const http = require('node:http');
const {randomBytes,timingSafeEqual} = require('node:crypto');
const {CATALOG,Issue,check,configure,input} = require('./catalog.cjs');
const {generate,listModels} = require('./transport.cjs');
const {kit} = require('./kit.cjs');
const {archive} = require('./archive.cjs');
const {seeded} = require('./specs.cjs');
const {sources,checkPublic}=require('./directory.cjs');
const bundled=require('./models.json');
const {prepareTeam,teamRequest,teamAnswer}=require('./team.cjs');
const {meter,ref}=require('./meter.cjs');
const {broker,apps,isApp}=require('./applications.cjs');
const {comfy}=require('./comfy.cjs');
const {manager}=require('./weights.cjs');
const {narration}=require('./narration.cjs');
const {tickets}=require('./tickets.cjs');
const Flow=require('../web/flow.js');

const SESSION_MS=30*60*1000;
const MAX_REQUESTS=Flow.relayLimit;
const token = () => randomBytes(32).toString('hex');
const KNOWN_FILES = new Map([
  ['/film-engine.js','film-engine.js'],['/film-models.js','film-models.js'],
  ['/film.js','film.js'],['/film-flow.js','film-flow.js'],['/film.css','film.css'],['/lake.svg','lake.svg'],
  ['/comfy.js','comfy.js'],['/image-flow.js','image-flow.js'],['/comfy.css','comfy.css'],
  ['/movie.css','movie.css'],['/movie.js','movie.js'],['/video-codec.js','video-codec.js'],['/media-agent.js','media-agent.js'],
  ['/staffing.js','staffing.js'],
  ['/applications.js','applications.js'],['/applications.css','applications.css'],
  ['/monitor.js','monitor.js'],['/monitor.css','monitor.css'],
  ['/updates.js','updates.js'],
  ['/','index.html'],['/app.js','app.js'],['/style.css','style.css'],['/language.js','language.js'],['/flow.js','flow.js'],['/mark.svg','mark.svg']
]);
const MIME = {html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'};

function security(res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Cross-Origin-Opener-Policy','same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'");
}
function write(res, data, type='application/json', status=200) {
  res.writeHead(status, {'content-type':type+'; charset=utf-8'});
  res.end(typeof data==='string' ? data : JSON.stringify(data));
}
async function payload(req,limit) {
  check(!req.headers['content-encoding'],'json',415);
  if(req.headers['content-length'])check(Number(req.headers['content-length'])<=limit,'large',413);
  const chunks=[];
  let total=0;
  for await (const piece of req) {
    total+=piece.length;
    check(total<=limit,'large',413);
    chunks.push(piece);
  }
  return Buffer.concat(chunks,total);
}
async function body(req,limit=256*1024) {
  check(/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''),'json',415);
  const bytes=await payload(req,limit);
  let value;
  try { value=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes)); }
  catch { throw new Issue('json'); }
  check(value && typeof value==='object' && !Array.isArray(value),'json');
  return value;
}
// Explicit local file selection uses a length-delimited UTF-8 settings block.
// Keep the prompt out of HTTP headers and accept one bounded PNG only.
async function frameBody(req){
  check(req.headers['content-type']==='application/octet-stream','image_png',415);
  const bytes=await payload(req,4+128*1024+16*1024*1024);
  check(bytes.length>4,'options');
  const size=bytes.readUInt32BE();
  check(size>0&&size<=128*1024&&size+4<bytes.length,'options');
  let data;
  try{data=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(bytes.subarray(4,size+4)));}
  catch{throw new Issue('json');}
  check(data&&typeof data==='object'&&!Array.isArray(data)&&data.confirm===true&&
    Object.keys(data).every(key=>['settings','port','confirm','save','requestId'].includes(key)),'options');
  return {...data,action:'i2vFile',png:bytes.subarray(size+4)};
}
async function imageBody(req){
  check(req.headers['content-type']==='image/png','image_png',415);
  const header=req.headers['x-qz-resize'];
  check(typeof header==='string'&&header.length<=1024,'options');
  let data;
  try{data=JSON.parse(header);}catch{throw new Issue('options');}
  check(data&&typeof data==='object'&&!Array.isArray(data)&&data.confirm===true&&
    Object.keys(data).every(key=>['settings','port','confirm','save','requestId'].includes(key)),'options');
  return {...data,action:'resize',png:await payload(req,16*1024*1024)};
}
function fail(error) {
  const e=error instanceof Issue ? error : new Issue('internal',500);
  return {error:{code:e.code,message:e.code,...(e.upstream ? {upstream:e.upstream} : {})},status:e.status};
}
function auth(header,secret) {
  if (typeof header!=='string' || !secret) return false;
  const actual=Buffer.from(header), expected=Buffer.from('Bearer '+secret);
  return actual.length===expected.length && timingSafeEqual(actual,expected);
}
function runHost({readAsset,fetcher,now=Date.now,timeout,onStop,offline=false,modelsDir='',comfyPort=8188,makeBroker=broker}={}) {
  let origin='',host='',port,relay=null,active=0,stopped=false,specJob=null,checked=0;
  const tabs=new Map(),requests=new Set();
  const weights=manager({offline,fetcher,now,fixed:modelsDir});
  let uploads=0,speaking=false;
  function release(id) {
    for(const ac of tabs.get(id)?.inflight||[])ac.abort();
    tabs.get(id)?.tickets?.close();
    tabs.get(id)?.applications?.close();
    tabs.get(id)?.images?.close();
    tabs.delete(id);
  }
  function controller(id){
    check(!offline,'offline',403);
    const state=tabs.get(id);
    check(state,'origin',403);
    return state.applications??=makeBroker({now});
  }
  function disable() {
    if (!relay) return;
    clearTimeout(relay.timer);
    relay.abort.abort();
    relay=null;
  }
  function expire() { if (relay && relay.until<=now()) disable(); }
  function status(tab) {
    expire();
    if (!relay || relay.owner!==tab) return {enabled:false,busy:!!relay};
    return {enabled:true,until:relay.until,remaining:relay.remaining,provider:relay.cfg?.id||'team',
      model:relay.cfg?.model||'qz-team',base:origin+'/v1',alias:relay.alias,max:relay.max,
      calls:relay.team?.nodes.length||1,concurrency:relay.team?.concurrency||1,cloud:relay.team?.cloud??relay.cfg?.meta.scope==='cloud'};
  }
  function start(cfg,tab,max,team=null,monitor=null) {
    expire();
    check(!relay || relay.owner===tab,'in_use',409);
    check(Number.isInteger(max) && max>=16 && max<=4096,'limit');
    disable();
    const secret='qz-'+token();
    const alias=team?'qz-team':'qz-bridge';
    const remaining=Math.floor(MAX_REQUESTS/(team?.nodes.length||1));
    relay={cfg,owner:tab,secret,remaining,alias,team,monitor:ref(monitor),running:false,max,until:now()+SESSION_MS,abort:new AbortController()};
    relay.timer=setTimeout(disable,SESSION_MS);
    relay.timer.unref();
    return {...status(tab),secret};
  }
  function close() {
    if (stopped) return;
    stopped=true;
    disable();
    for (const ac of requests) ac.abort();
    for(const id of tabs.keys())release(id);
    server.close();
    server.closeAllConnections();
    onStop?.();
  }

  async function serve(req,res) {
    security(res);
    check(!stopped,'closed',503);
    check(req.socket.remoteAddress==='127.0.0.1' && req.headers.host===host,'origin',403);
    const url=req.url;
    const originHeader=req.headers.origin;
    check(!originHeader || originHeader===origin,'origin',403);
    if (req.method==='GET' && KNOWN_FILES.has(url)) {
      const file=KNOWN_FILES.get(url);
      let asset=readAsset(file);
      if (url==='/') {
        const tab=token();
        if (tabs.size>=64) {
          const discard=[...tabs.keys()].find(t=>t!==relay?.owner);
          if (discard) release(discard);
        }
        tabs.set(tab,meter(now));
        asset=asset.replace('__TAB_ID__',tab);
      }
      return write(res,asset,MIME[file.split('.').at(-1)]);
    }
    const ac=new AbortController();
    res.once('close',()=>{if (!res.writableEnded) ac.abort();});
    const opts={signal:ac.signal, fetcher, timeout};
    const tab=req.headers['x-qz-tab'];
    // UI endpoints require both the exact browser origin and a same-page capability.
    const ui=url.startsWith('/ui/');
    if (ui) {
      check(req.method==='POST' && originHeader===origin && tabs.has(tab),'origin',403);
    } else {
      check(url==='/v1/models' || url==='/v1/chat/completions','route',404);
      expire();
      check(relay && auth(req.headers.authorization,relay.secret),'unauthorized',401);
      if (url==='/v1/models') {
        check(req.method==='GET','method',405);
        return write(res,{object:'list',data:[{id:relay.alias,object:'model',created:0,owned_by:'local'}]});
      }
      check(req.method==='POST','method',405);
    }
    if(url==='/ui/resize'||url==='/ui/first-frame'){
      check(uploads<2,'busy',429);uploads++;
      try{
        const data=await (url==='/ui/resize'?imageBody(req):frameBody(req));
        const state=tabs.get(tab);
        check(state&&!ac.signal.aborted,'origin',403);
        const images=state.images??=comfy({fetcher,port,now});
        return write(res,await images.control(data,ac.signal));
      }finally{uploads--;}
    }
    const data=await body(req,['/ui/enable','/ui/comfy'].includes(url)?Flow.maxFile:undefined);
    if (ui) {
      check(tabs.has(tab),'origin',403);
      const owner=tabs.get(tab);
      // Optional spending guard for this page. Enforce it here even if an
      // old form still has a key or a flow was imported while it was on.
      if(url==='/ui/guard'){
        check(typeof data.blocked==='boolean'&&data.confirm===true,'consent',403);
        const stopped=!!(data.blocked&&status(tab).cloud);
        if(stopped)disable();
        owner.blockCloud=data.blocked;
        return write(res,{blocked:owner.blockCloud,stopped});
      }
      if(owner.blockCloud&&['/ui/models','/ui/run','/ui/enable'].includes(url)){
        const cloud=cfg=>typeof cfg?.provider==='string'&&Object.hasOwn(CATALOG,cfg.provider)&&CATALOG[cfg.provider].scope==='cloud';
        check(!cloud(data.config)&&!(url==='/ui/enable'&&data.team&&
          Object.values(data.team.slots||{}).some(cloud)),'cloud_blocked',403);
      }
      if (url==='/ui/metrics') {
        if(data.reset===true)tabs.get(tab).clear();
        const state=status(tab);
        return write(res,{...tabs.get(tab).snapshot(),bridge:state.enabled?
          {remaining:state.remaining,until:state.until,alias:state.alias,calls:state.calls}:null});
      }
      if (url==='/ui/catalog') return write(res,{providers:CATALOG,applications:apps,seeded,bundled,sources,offline,comfyPort});
      // Control requests stay available even with eight active team members.
      if(url==='/ui/decision')return write(res,controller(tab).decision(data));
      if(url==='/ui/checkout'){
        const pool=tabs.get(tab).tickets;
        check(pool,'closed',409);
        return write(res,await pool.control(data,ac.signal));
      }
      if(url==='/ui/weights'||url==='/ui/narration'){
        const inflight=owner.inflight??=new Set();
        check(inflight.size<16,'busy',429);
        inflight.add(ac);
        try{
          if(url==='/ui/weights'){
            const source=owner.weights??={};
            if(data.action!=='prepare'||data.stream!==true)return write(res,await weights.control(source,data,ac.signal));
            // Large files can take hours. Keep one response live. Do not leave
            // a pending request waiting for headers or poll the server per frame.
            res.writeHead(200,{'content-type':'application/x-ndjson; charset=utf-8'});
            res.write('{"stream":true}\n');
            const timer=setInterval(()=>{
              if(!res.destroyed&&!res.writableNeedDrain&&!ac.signal.aborted&&source.progress){
                res.write(JSON.stringify({delta:source.progress})+'\n');
              }
            },500);
            timer.unref();
            try{
              const done=await weights.control(source,data,ac.signal);
              if(!res.destroyed)res.end(JSON.stringify({done})+'\n');
            }catch(e){
              if(!res.destroyed)res.end(JSON.stringify(fail(e))+'\n');
            }finally{clearInterval(timer);}
            return;
          }
          check(!speaking,'busy',429);speaking=true;
          try{return write(res,await narration(data,ac.signal));}finally{speaking=false;}
        }finally{inflight.delete(ac);}
      }
      if(url==='/ui/comfy'){
        check(!['resize','i2vFile'].includes(data.action),'options');
        const state=tabs.get(tab);
        const images=state.images??=comfy({fetcher,port,now});
        check((state.imageActive??0)<3,'busy',429);
        state.imageActive=(state.imageActive??0)+1;
        try{return write(res,await images.control(data,ac.signal));}
        finally{state.imageActive--;}
      }
      if(url==='/ui/applications'&&data.action==='disconnect')return write(res,await controller(tab).control(data,ac.signal));
      if(offline&&['/ui/models','/ui/enable','/ui/run','/ui/specs'].includes(url)&&!(url==='/ui/enable'&&data.team)){
        const id=data.config?.provider;
        check(url!=='/ui/specs'&&typeof id==='string'&&Object.hasOwn(CATALOG,id)&&CATALOG[id].scope==='local','offline',403);
      }
      if (url==='/ui/specs') {
        check(data.publicOnly===true,'consent');
        if (!specJob || now()-checked>=60000) {
          checked=now();
          specJob=checkPublic(fetcher);
        }
        const [records,directory]=await specJob;
        return write(res,{records,directory,checked});
      }
      if (url==='/ui/status') return write(res,status(tab));
      if (url==='/ui/close' || url==='/ui/disable') {
        if (relay?.owner===tab) disable();
        if (url==='/ui/close') release(tab);
        return write(res,{ok:true});
      }
      if (url==='/ui/exit') {
        check(!relay || relay.owner===tab,'in_use',409);
        res.once('finish',()=>setImmediate(close));
        return write(res,{ok:true});
      }
      if (url==='/ui/kit') {
        const via=data.bridge===true;
        if (via) check(status(tab).enabled && relay.remaining>0,'bridge_required',409);
        const cfg=via ? null : configure(data.config,{exporting:true,self:port});
        const max=via ? relay.max : (data.max_tokens??512);
        check(Number.isInteger(max) && max>=16 && max<=4096,'limit');
        const result=kit(cfg,via ? origin+'/v1':null,max,via?relay.alias:undefined);
        return write(res,{...result,archive:archive(result.files).toString('base64')});
      }
      if (url==='/ui/enable') {
        check(data.confirm===true,'consent');
        if(data.team){
          check(!data.config,'options');
          return write(res,start(null,tab,data.max_tokens??1024,prepareTeam(data.team,{self:port,offline})));
        }
        return write(res,start(configure(data.config,{self:port}),tab,data.max_tokens??512,null,data.monitor));
      }
    }
    const teamCall=ui&&url==='/ui/run'&&data.monitor?.channel==='team';
    const weight=!ui&&relay?.team?Math.min(relay.team.concurrency,relay.team.nodes.length):1;
    check(active+weight<=(teamCall||weight>1?Flow.maxParallel:4),'busy',429);
    active+=weight;
    requests.add(ac);
    const inflight=ui?(tabs.get(tab).inflight??=new Set()):null;
    inflight?.add(ac);
    let deferred=false;
    const finish=()=>{active-=weight;requests.delete(ac);inflight?.delete(ac);};
    try {
      if(ui&&url==='/ui/applications')return write(res,await controller(tab).control(data,ac.signal));
      if (ui && url==='/ui/models') {
        const cfg=configure(data.config,{list:true,self:port});
        if (data.detect===true) {
          check(['ollama','lmstudio'].includes(cfg.id) && cfg.base==='http://127.0.0.1:'+cfg.meta.port+cfg.meta.path && !cfg.key,'options');
          opts.timeout=2500;
        }
        return write(res,await listModels(cfg,opts));
      }
      if (ui && url==='/ui/run') {
        const app=isApp(data.config?.provider)?controller(tab):null;
        const cfg=app?app.configure(data.config):configure(data.config,{self:port});
        const request=input(data);
        if(app)check(!request.stream,'options');
        const who={...ref(data.monitor),channel:data.monitor?.channel==='team'?'team':'lab',role:data.monitor?.role};
        const run=options=>tabs.get(tab).track(cfg,request,options,who,app?app.generate:generate);
        if(data.ticket!==undefined){
          check(teamCall&&!request.stream&&Number.isInteger(who.role)&&who.role>=1&&who.role<=Flow.maxRoles,'options');
          const pool=tabs.get(tab).tickets??=tickets({fail});
          pool.start(data.ticket,ac,onReview=>run({...opts,onReview}),finish);
          deferred=true;
          return write(res,{accepted:true},'application/json',202);
        }
        if (!request.stream&&!app) return write(res,await run(opts));
        const emit=obj=>{ if (!res.destroyed) res.write(JSON.stringify(obj)+'\n'); };
        res.writeHead(200,{'content-type':'application/x-ndjson; charset=utf-8'});
        try {
          const result=await run({...opts,onDelta:text=>emit({delta:text}),onReview:request=>emit({review:request})});
          emit({done:result});
        } catch(error) { emit(fail(error)); }
        return res.end();
      }
      if (ui) throw new Issue('route',404);
      // Check the same bearer again after reading the body. The owner might have
      // stopped or switched the upstream while an API request was in flight.
      expire();
      check(relay && auth(req.headers.authorization,relay.secret),'unauthorized',401);
      check(data.model===relay.alias,'model',404);
      const supported=['model','messages','stream','max_tokens','max_completion_tokens'];
      check(Object.keys(data).every(k=>supported.includes(k)) &&
        !(data.max_tokens!=null && data.max_completion_tokens!=null),'options');
      check(Array.isArray(data.messages) && data.messages.every(m=>m && typeof m==='object' &&
        Object.keys(m).every(k=>['role','content'].includes(k))),'messages');
      const request=input({...data,max_tokens:data.max_tokens??data.max_completion_tokens??relay.max});
      check(request.max<=relay.max,'limit');
      const session=relay;
      if(session.team){
        check(!session.running,'busy',429);
        teamRequest(session.team,request);
      }
      check(relay.remaining>0,'quota',429);
      relay.remaining--;
      opts.signal=AbortSignal.any([ac.signal,relay.abort.signal]);
      const answer=async options=>{
        const usage=tabs.get(session.owner);
        if(!session.team)return usage.track(session.cfg,request,options,{...session.monitor,channel:'bridge'},generate);
        session.running=true;
        try{return await teamAnswer(session.team,request,{...options,meter:usage});}
        finally{session.running=false;}
      };
      const meta={id:'chatcmpl-'+randomBytes(10).toString('hex'),created:Math.floor(now()/1000),model:session.alias};
      if (!request.stream) {
        const out=await answer(opts);
        const response={...meta,object:'chat.completion',
          choices:[{index:0,message:{role:'assistant',content:out.text},finish_reason:out.reason}]};
        const {input:i,output:o}=out.usage;
        if (i!=null && o!=null) response.usage={prompt_tokens:i,completion_tokens:o,total_tokens:i+o};
        return write(res,response);
      }
      const emit=obj=>res.write('data: '+JSON.stringify(obj)+'\n\n');
      const event=(delta,reason=null)=>emit({...meta,object:'chat.completion.chunk',choices:[{index:0,delta,finish_reason:reason}]});
      res.writeHead(200,{'content-type':'text/event-stream; charset=utf-8'});
      event({role:'assistant'});
      try {
        const out=await answer({...opts,onDelta:content=>event({content})});
        event({},out.reason);
        res.end('data: [DONE]\n\n');
      } catch (e) { emit(fail(e)); res.end(); }
    } finally {
      if(!deferred)finish();
    }
  }
  const server=http.createServer({maxHeaderSize:16384,headersTimeout:12000,requestTimeout:20000},(req,res)=>{
    serve(req,res).catch(error=>{
      if (res.destroyed) return;
      if (res.headersSent) return res.end();
      const result=fail(error);
      write(res,result,'application/json',result.status);
    });
  });
  server.maxConnections=64;
  server.keepAliveTimeout=2500;
  function listen(preferred=0) {
    return new Promise((resolve,reject)=>{
      server.once('error',reject);
      server.listen(preferred,'127.0.0.1',()=>{
        port=server.address().port;
        host='127.0.0.1:'+port;
        origin='http://'+host;
        resolve(origin);
      });
    });
  }
  return {listen,close};
}

module.exports={runHost};
