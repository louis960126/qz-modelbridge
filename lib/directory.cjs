'use strict';
// Treat all external content as data. Accept only model IDs and never take a
// URL, credentials, executable code or routing decision from a response.
const {validate}=require('./catalog.cjs');
const {publicReader,refresh}=require('./specs.cjs');
const sources=Object.freeze({
  openai:'https://raw.githubusercontent.com/openai/openai-openapi/main/openapi.json',
  anthropic:'https://raw.githubusercontent.com/anthropics/anthropic-sdk-typescript/main/src/resources/messages/messages.ts',
  openrouter:'https://openrouter.ai/api/v1/models'
});
const specialized=/(?:^|[-./_])(?:tts|whisper|audio|ocr|transcribe|transcription|image|realtime|guard|safeguard|orpheus|moderation|embed(?:ding)?s?|live|search|computer-use|safety|voxtral|omni-moderation|sora|veo|video|music|dall-e|rerank|deprecated)(?:[-./_]|$)/i;
function inspect(id,text) {
  let ids=[];
  switch (id) {
    case 'openai': {
      const doc=JSON.parse(text);
      if(!doc.servers?.some(s=>s.url==='https://api.openai.com/v1'))throw new Error('changed');
      const types=doc.components?.schemas?.ModelIdsShared?.anyOf;
      if(!Array.isArray(types))throw new Error('changed');
      ids=types.flatMap(x=>Array.isArray(x?.enum)?x.enum:[])
        .filter(v=>typeof v==='string'&&/^(?:gpt-|chat-|o\d)[a-z0-9.-]+$/.test(v));
      break;
    }
    case 'anthropic': {
      const types=text.match(/^export type Model =([^;]+);/m)?.[1]||'';
      ids=Array.from(types.matchAll(/^\s*\|\s*['"](claude-[a-z0-9.-]+)['"]\s*$/gm),m=>m[1]);
      break;
    }
    case 'openrouter': {
      const data=JSON.parse(text).data;
      if(!Array.isArray(data))throw new Error('changed');
      ids=data.filter(row=>Array.isArray(row?.architecture?.input_modalities) &&
          row.architecture.input_modalities.includes('text') &&
          Array.isArray(row.architecture.output_modalities) && row.architecture.output_modalities.includes('text'))
        .map(row=>row.id);
      break;
    }
    default:throw new Error('changed');
  }
  const models=[...new Set(ids.filter(s=>validate(s)&&!specialized.test(s)&&!(id==='openai'&&s.startsWith('gpt-oss-'))))];
  if (!models.length || models.length>2000) throw new Error('changed');
  return models;
}
async function refreshDirectory(fetcher=fetch,read=publicReader(fetcher)) {
  const rows=await Promise.all(Object.entries(sources).map(async([id,url])=>{
    try {
      const text=await read(url,id==='openrouter'?'application/json':undefined);
      return [id,{models:inspect(id,text)}];
    }catch(e){return [id,{error:(e.message==='changed'||e instanceof SyntaxError)?'changed':'unavailable'}];}
  }));
  return Object.fromEntries(rows);
}
async function checkPublic(fetcher=fetch) {
  const read=publicReader(fetcher);
  return Promise.all([refresh(fetcher,read),refreshDirectory(fetcher,read)]);
}
module.exports={sources,inspect,refreshDirectory,checkPublic};
