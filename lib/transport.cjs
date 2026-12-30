'use strict';

const {Issue, check, headers, plan, validate} = require('./catalog.cjs');

function httpError(status) {
  const code = ({400:'bad_request',401:'unauthorized',402:'billing',403:'permission',404:'not_found',
    408:'timeout',413:'large',422:'bad_request',429:'rate',503:'busy',504:'timeout'})[status];
  return new Issue(code || (status >= 300 && status < 400 ? 'redirect' : 'upstream'),502,status);
}

async function connected(task, ms, signal) {
  const timeout = AbortSignal.timeout(ms);
  try { return await task(signal ? AbortSignal.any([signal,timeout]) : timeout); }
  catch (error) {
    if (error instanceof Issue) throw error;
    if (signal?.aborted) throw new Issue('cancelled',499);
    if (timeout.aborted) throw new Issue('timeout',504);
    throw new Issue('connect',502);
  }
}

async function send(cfg, path, body, {fetcher=fetch, signal}) {
  const r = await fetcher(cfg.base + path, {method:body ? 'POST':'GET',
    headers:headers(cfg), ...(body ? {body:JSON.stringify(body)} : {}), signal,
    redirect:'manual', credentials:'omit', cache:'no-store'});
  if (!r.ok) {
    await r.body?.cancel().catch(()=>{});
    throw httpError(r.status);
  }
  check(r.body,'empty',502);
  return r;
}

async function *chunks(response, max) {
  let bytes=0;
  const decoder = new TextDecoder();
  for await (const part of response.body) {
    bytes += part.byteLength;
    check(bytes <= max, 'too_large',502);
    yield decoder.decode(part,{stream:true});
  }
  yield decoder.decode();
}
function json(text) {
  try { return JSON.parse(text); }
  catch { throw new Issue('bad_json',502); }
}

function validateResult(obj) {
  check(obj && typeof obj === 'object','bad_json',502);
  const err = obj.error || obj.choices?.[0]?.error || (obj.type === 'error' && obj);
  if (err) {
    const status = Number(err.code);
    if (status >= 400 && status <= 599) throw httpError(status);
    throw new Issue('upstream',502);
  }
}
async function bodyJSON(response,max) {
  let raw = '';
  for await (const chunk of chunks(response,max)) raw += chunk;
  const obj = json(raw);
  validateResult(obj);
  return obj;
}

async function listModels(cfg, options={}) {
  return connected(async signal => {
    const protocol = cfg.meta.protocol;
    const models = new Set(), seen = new Set();
    let url = protocol === 'ollama' ? '/api/tags' : '/models';
    for (let page=0; url && page<8 && models.size<2000; page++) {
      seen.add(url);
      const r = await send(cfg,url,null,{...options,signal});
      const obj = await bodyJSON(r,12*1024*1024);
      const rows = cfg.id==='mistral' && Array.isArray(obj) ? obj :
        ['gemini','ollama'].includes(protocol) ? obj.models : obj.data;
      check(Array.isArray(rows),'bad_json',502);
      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        if (row.archived===true || row.capabilities?.completion_chat===false || row.lifecycle==='retired') continue;
        if (protocol === 'gemini' && Array.isArray(row.supportedGenerationMethods) &&
            !row.supportedGenerationMethods.includes('generateContent')) continue;
        const id = protocol === 'gemini' ? (typeof row.name === 'string' ? row.name.replace(/^models\//,'') : '') :
          protocol === 'ollama' ? row.name || row.model : row.id;
        if (validate(id) && (!cfg.key || !id.includes(cfg.key))) models.add(id);
      }
      url = '';
      if (protocol === 'gemini' && typeof obj.nextPageToken === 'string' && obj.nextPageToken) {
        url = '/models?pageToken=' + encodeURIComponent(obj.nextPageToken.slice(0,2048));
      } else if (['claude','responses'].includes(protocol) && obj.has_more && validate(obj.last_id)) {
        url = '/models?' + (protocol === 'claude' ? 'after_id=' : 'after=') + encodeURIComponent(obj.last_id);
      }
      if (seen.has(url)) break;
    }
    return {models:[...models].slice(0,2000),more:!!url || models.size>2000};
  }, options.timeout || 20000, options.signal);
}

// Decode SSE frames across byte boundaries. Ollama returns newline-delimited JSON.
// Do not turn a broken stream into a successful completion.
async function *frames(r, ndjson) {
  let buffer = '', data = [];
  function line(s) {
    if (ndjson) return s.trim() || null;
    if (s === '') {
      if (!data.length) return null;
      const frame = data.join('\n');
      data = [];
      return frame;
    }
    if (s.startsWith('data:')) data.push(s.slice(5).replace(/^ /,''));
    return null;
  }
  for await (const part of chunks(r,8*1024*1024)) {
    buffer += part;
    let from=0, end;
    while ((end=buffer.indexOf('\n',from))>=0) {
      const event = line(buffer.slice(from,end).replace(/\r$/,''));
      from = end+1;
      if (event != null) yield event;
    }
    buffer=buffer.slice(from);
    check(buffer.length <= 1048576,'too_large',502);
  }
  if (buffer) {
    const event = line(buffer.replace(/\r$/,''));
    if (event != null) yield event;
  }
  const last = line('');
  if (last != null) yield last;
}

function count(x) { return Number.isSafeInteger(x) && x >= 0 ? x : undefined; }
function usage(state, data) {
  const u = data.usage || data.x_groq?.usage || data.usageMetadata || data;
  state.usage.input = count(u.input_tokens ?? u.prompt_tokens ?? u.promptTokenCount ?? u.prompt_eval_count) ?? state.usage.input;
  state.usage.output = count(u.output_tokens ?? u.completion_tokens ?? u.candidatesTokenCount ?? u.eval_count) ?? state.usage.output;
}
function finish(state, reason) {
  if (['length','max_tokens','max_output_tokens','MAX_TOKENS','model_context_window_exceeded'].includes(reason)) state.reason = 'length';
  if (['content_filter','SAFETY','BLOCKLIST','RECITATION','PROHIBITED_CONTENT','SPII','refusal'].includes(reason)) throw new Issue('blocked',422);
  if (['tool_calls','tool_use','function_call','MALFORMED_FUNCTION_CALL','UNEXPECTED_TOOL_CALL'].includes(reason)) throw new Issue('tools',422);
  if (reason==='pause_turn') throw new Issue('incomplete',502);
}

function textParts(list,type) {
  return (Array.isArray(list)?list:[]).filter(p=>p && (!type || p.type === type) && !p.thought && typeof p.text === 'string')
    .map(p=>p.text).join('');
}
function parseFrame(protocol, data, stream, state) {
  validateResult(data);
  const reported=data.modelVersion??data.response?.model??data.message?.model??data.model;
  if(validate(reported))state.reportedModel=reported;
  let result = '';
  switch (protocol) {
    case 'ollama':
      result = data.message?.content;
      if (data.done) state.ended = true;
      finish(state, data.done_reason);
      usage(state, data);
      break;
    case 'chat': {
      const choice = data.choices?.[0];
      const message = stream ? choice?.delta : choice?.message;
      if (message?.refusal) throw new Issue('blocked',422);
      result = Array.isArray(message?.content) ? textParts(message.content,'text') : message?.content;
      finish(state, choice?.finish_reason);
      if (choice?.finish_reason) state.ended = true;
      usage(state,data);
      break;
    }
    case 'responses': {
      const obj = data.response || data;
      usage(state,obj);
      if (obj.status === 'failed' || data.type === 'response.failed' || obj.error) throw new Issue('upstream',502);
      if (data.type === 'response.refusal.delta') throw new Issue('blocked',422);
      if (data.type === 'response.output_text.delta') result = data.delta;
      if (!stream || ['response.completed','response.incomplete'].includes(data.type)) {
        finish(state,obj.incomplete_details?.reason);
        if (obj.status === 'incomplete' && state.reason !== 'length') throw new Issue('incomplete',502);
        if (obj.status && !['completed','incomplete'].includes(obj.status)) throw new Issue('incomplete',502);
        state.ended = true;
        const messages = Array.isArray(obj.output) ? obj.output.filter(x=>x?.type==='message') : [];
        if (messages.some(x=>x.content?.some?.(p=>p?.type==='refusal'))) throw new Issue('blocked',422);
        if (!state.text) result = messages.map(m=>textParts(m.content,'output_text')).join('\n');
      }
      break;
    }
    case 'claude':
      if (!stream) result = textParts(data.content,'text');
      else if (data.type==='content_block_delta' && data.delta?.type==='text_delta') result = data.delta.text;
      else if (data.type==='message_stop') state.ended = true;
      finish(state,data.stop_reason || data.delta?.stop_reason);
      usage(state,data.message || data);
      break;
    case 'gemini': {
      if (data.promptFeedback?.blockReason) throw new Issue('blocked',422);
      const candidate = data.candidates?.[0];
      result = textParts(candidate?.content?.parts);
      finish(state,candidate?.finishReason);
      if(candidate?.finishReason&&!['STOP','MAX_TOKENS'].includes(candidate.finishReason))throw new Issue('incomplete',502);
      if (candidate?.finishReason) state.ended = true;
      usage(state,data);
      break;
    }
  }
  return typeof result === 'string' ? result : '';
}

async function generate(cfg, request, options={}) {
  const started = performance.now();
  const state = {text:'',usage:{input:null,output:null},reason:'stop',ended:false,source:'provider'};
  let first = null;
  function append(text) {
    if (!text) return;
    if (first == null) first = Math.round(performance.now()-started);
    state.text += text;
    check(state.text.length <= 524288,'too_large',502);
    options.onDelta?.(text);
  }
  try {
    const {path,body} = plan(cfg,request);
    const protocol = cfg.meta.protocol;
    await connected(async signal=>{
      const r = await send(cfg,path,body,{...options,signal});
      if (request.stream) {
        for await (const frame of frames(r,protocol==='ollama')) {
          if (frame.trim()==='[DONE]') {
            if (protocol === 'chat') state.ended=true;
            break;
          }
          append(parseFrame(protocol,json(frame),true,state));
        }
        check(state.ended,'incomplete',502);
      } else {
        const obj = await bodyJSON(r,8*1024*1024);
        append(parseFrame(protocol,obj,false,state));
        if (protocol === 'ollama' && obj.done === false) throw new Issue('incomplete',502);
      }
      check(state.text.trim(),state.reason==='length'?'no_budget':'empty',502);
    },options.timeout||120000,options.signal);
  } finally {
    // A rejected or incomplete generation can still consume reported tokens.
    options.onUsage?.(state.usage);
  }
  return {text:state.text, usage:state.usage, reason:state.reason,source:state.source,
    reportedModel:state.reportedModel&&(!cfg.key||!state.reportedModel.includes(cfg.key))?state.reportedModel:null,
    ms:Math.round(performance.now()-started), firstMs:request.stream ? first : null};
}

module.exports = {listModels, generate, parseFrame, frames};
