'use strict';

const CATALOG = Object.freeze({
  ollama: {name:'Ollama', protocol:'ollama', port:11434, path:'', scope:'local', docs:'https://docs.ollama.com/quickstart'},
  lmstudio: {name:'LM Studio', versions:['chat','responses'], protocol:'chat', port:1234, path:'/v1', env:'LM_STUDIO_API_KEY', scope:'local',
    docs:'https://lmstudio.ai/docs/developer/openai-compat'},
  compatible: {name:'Local OpenAI-compatible', versions:['chat','responses'], protocol:'chat', port:8080, path:'/v1', env:'LOCAL_API_KEY', scope:'local',
    docs:'https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create'},
  openai: {terms:'https://openai.com/policies/services-agreement/',
    eligibility:{zh:'限使用自己的 API 金鑰。ChatGPT 訂閱與 API 分開計費。',en:'Use your own key. The API is billed separately from ChatGPT.'},
    name:'OpenAI', versions:['responses','chat'], protocol:'responses', base:'https://api.openai.com/v1', env:'OPENAI_API_KEY', scope:'cloud',
    docs:'https://developers.openai.com/api/docs/guides/text'},
  gemini: {terms:'https://aistudio.google.com/docs/terms',
    eligibility:{zh:'限年滿 18 歲的專業或商務開發者與開放地區，不可提供給未成年人。歐洲經濟區、英國、瑞士僅用付費服務。免費額度請勿傳個資或機密，包含其他角色的回覆。',en:'For professional or business developers aged 18+ in supported regions. No use by minors. Use paid services in the EEA, UK and Switzerland. Keep personal or confidential data, including upstream replies, out of unpaid services.'},
    name:'Google Gemini', versions:['v1beta','v1'], protocol:'gemini', base:'https://generativelanguage.googleapis.com/v1beta', env:'GEMINI_API_KEY', scope:'cloud',
    docs:'https://aistudio.google.com/api-reference/generate-content/generate-content'},
  anthropic: {terms:'https://www.anthropic.com/legal/commercial-terms',
    eligibility:{zh:'限支援地區的自備 API 金鑰。請另行查證生成內容。',en:'Use your own API key in a supported region. Verify factual claims independently.'},
    name:'Anthropic Claude', versions:['2026-10-21','2023-06-01'], protocol:'claude', base:'https://api.anthropic.com/v1', env:'ANTHROPIC_API_KEY', scope:'cloud',
    docs:'https://platform.claude.com/docs/en/api/messages/create'},
  openrouter: {terms:'https://openrouter.ai/terms',
    eligibility:{zh:'限年滿 18 歲。請確認模型和實際處理資料的服務商及其條款。',en:'Age 18+. Check which provider will process your data and review its terms and the model terms.'},
    name:'OpenRouter', versions:['chat','responses'], protocol:'chat', base:'https://openrouter.ai/api/v1', env:'OPENROUTER_API_KEY', scope:'cloud',
    docs:'https://openrouter.ai/docs/api/reference/overview'},
  groq: {terms:'https://console.groq.com/docs/legal/services-agreement',
    eligibility:{zh:'限年滿 18 歲，須另遵守所選模型的授權與使用條件。',en:'Age 18+. Check the license and use policy for the selected model.'},
    name:'Groq', versions:['chat','responses'], protocol:'chat', base:'https://api.groq.com/openai/v1', env:'GROQ_API_KEY', scope:'cloud',
    docs:'https://console.groq.com/docs/openai'},
  mistral: {terms:'https://legal.mistral.ai/terms/commercial-terms-of-service/',
    eligibility:{zh:'API 限商務客戶使用。請核對組織權限及適用地區。',en:'Business customers only. Check your organization’s permissions and region.'},
    name:'Mistral AI', protocol:'chat', base:'https://api.mistral.ai/v1', env:'MISTRAL_API_KEY', scope:'cloud',
    docs:'https://docs.mistral.ai/api/endpoint/chat'}
});

class Issue extends Error {
  constructor(code, status=400, upstream) {
    super(code);
    this.code = code;
    this.status = status;
    this.upstream = upstream;
  }
}

function check(condition, code, status, upstream) {
  if (!condition) throw new Issue(code, status, upstream);
}

function validate(model) {
  return typeof model === 'string' && /^[A-Za-z0-9_][A-Za-z0-9.:@_+\/-]{0,190}$/.test(model) &&
    !/(?:^|\/)(?:sk-[\w-]{16,}|AIza[\w-]{30,}|gsk_[\w-]{20,}|qz-[a-f0-9]{64})/.test(model) &&
    !model.includes('..') && !model.includes('//') && !model.endsWith('/');
}

// The UI can select a provider and a local port. It cannot supply a host,
// a destination path, an arbitrary header or separate credentials for redirects.
function configure(data, {list=false, exporting=false, self=0}={}) {
  check(data && typeof data === 'object' && typeof data.provider === 'string' &&
    Object.hasOwn(CATALOG,data.provider),'provider');
  const id = data.provider, meta = {...CATALOG[id]};
  const version = data.version || meta.versions?.[0] || meta.protocol;
  check((meta.versions || [meta.protocol]).includes(version),'options');
  meta.version=version;
  if (version==='responses'||version==='chat') meta.protocol=version;
  if (id==='groq') meta.omitStore=true;
  if (id==='gemini' && version==='v1') meta.base='https://generativelanguage.googleapis.com/v1';
  if (id==='openai' || id==='groq') meta.completionLimit=true;
  let model = typeof data.model === 'string' ? data.model.trim() : '';
  if (id === 'gemini') model = model.replace(/^models\//, '');
  if (list) model = '';
  else {
    check(validate(model),'model');
    if (id === 'gemini') check(/^[\w.-]+$/.test(model),'model');
  }
  const key = !exporting && meta.env && typeof data.key === 'string' ? data.key.trim() : '';
  check(key.length <= 4096 && (!key || /^[\x21-\x7e]+$/.test(key)), 'key');
  if (key && model.includes(key)) throw new Issue('model');
  if (meta.scope === 'cloud' && !exporting) {
    check(data.consent === id, 'consent');
    check(key, 'missing_key', 401);
  }
  let base = meta.base;
  if (meta.scope === 'local') {
    const port = Number(data.port ?? meta.port);
    check(Number.isSafeInteger(port) && port >= 1024 && port <= 65535 && port !== self, 'port');
    base = 'http://127.0.0.1:' + port + meta.path;
  }
  return {id,meta,base,model,key};
}

function input(data) {
  check(Array.isArray(data?.messages) && data.messages.length && data.messages.length <= 40,'messages');
  let total = 0;
  const messages = data.messages.map(m => {
    check(m && ['system','user','assistant'].includes(m.role) &&
      typeof m.content === 'string' && m.content.trim(), 'messages');
    total += Buffer.byteLength(m.content);
    return {role:m.role, content:m.content};
  });
  check(total <= 65536,'large',413);
  check(messages.at(-1).role === 'user' && !messages.slice(1).some(m => m.role === 'system'),'messages');
  const max = data.max_tokens ?? 512;
  check(Number.isInteger(max) && max >= 1 && max <= 4096,'limit');
  check(data.stream == null || typeof data.stream === 'boolean','options');
  return {messages, max, stream:data.stream === true};
}

function headers(cfg) {
  const h = {'content-type':'application/json'};
  if (cfg.meta.protocol === 'claude') {
    h['anthropic-version'] = cfg.meta.version;
    if (cfg.meta.version==='2023-06-01') h['x-api-key'] = cfg.key;
    else h.authorization='Bearer '+cfg.key;
  } else if (cfg.meta.protocol === 'gemini') h['x-goog-api-key'] = cfg.key;
  else if (cfg.key) h.authorization = 'Bearer ' + cfg.key;
  return h;
}

function plan(cfg, request) {
  const {model,meta} = cfg;
  const {messages,max,stream} = request;
  const system = messages[0].role === 'system' ? messages[0].content : '';
  const chat = system ? messages.slice(1) : messages;
  switch (meta.protocol) {
    case 'ollama':
      return {path:'/api/chat', body:{model,messages,stream,options:{num_predict:max}}};
    case 'chat':
      return {path:'/chat/completions', body:{model,messages,stream,
        ...(stream&&cfg.id==='openai'?{stream_options:{include_usage:true}}:{}),
        [meta.completionLimit ? 'max_completion_tokens':'max_tokens']:max}};
    case 'responses':
      check(max >= 16, 'limit');
      return {path:'/responses', body:{model,input:chat,...(system ? {instructions:system} : {}),
        ...(!meta.omitStore?{store:false}:{}),stream,max_output_tokens:max}};
    case 'claude':
      return {path:'/messages', body:{model,messages:chat,...(system ? {system} : {}),max_tokens:max,stream}};
    case 'gemini':
      return {
        path:'/models/' + model + (stream ? ':streamGenerateContent?alt=sse' : ':generateContent'),
        body:{contents:chat.map(m=>({role:m.role === 'assistant' ? 'model':'user',parts:[{text:m.content}]})),
          ...(system ? {systemInstruction:{parts:[{text:system}]}} : {}),generationConfig:{maxOutputTokens:max}}
      };
    default: throw new Issue('provider');
  }
}

module.exports = {CATALOG, Issue, check, validate, configure, input, headers, plan};
