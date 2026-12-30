'use strict';

const {plan,check} = require('./catalog.cjs');

function design(cfg, bridge, max=512,alias='qz-bridge') {
  const marker = '__QZ_PROMPT__';
  const meta = bridge ? {name:'QZ ModelBridge',protocol:'chat',env:'QZ_BRIDGE_KEY',scope:'bridge'} : cfg.meta;
  const model = bridge ? alias : cfg.model;
  check(model !== marker,'model');
  const base = bridge || cfg.base;
  const result = plan({meta,model},{messages:[{role:'user',content:marker}],max,stream:false});
  const auth = meta.protocol === 'claude' && meta.version === '2023-06-01' ? 'x-api-key' : meta.protocol === 'gemini' ? 'x-goog-api-key' : 'Authorization';
  const prefix = auth === 'Authorization' ? 'Bearer ' : '';
  return {meta,model,base,path:result.path,url:base+result.path,body:result.body,auth,prefix,
    required:meta.scope==='cloud' || meta.scope==='bridge', marker};
}

function nodeSource(d) {
  const lines = [
    '// QZ ModelBridge · Node.js 22+ · no npm dependencies',
    "import { readFile } from 'node:fs/promises';",
    "import { pathToFileURL } from 'node:url';",
    '',
    'export async function ask(prompt) {',
    "  if (!prompt?.trim()) throw new Error('A prompt is required');",
    "  const headers = { 'content-type': 'application/json' };"
  ];
  if (d.meta.env) {
    lines.push('  const key = process.env.' + d.meta.env + ';');
    if (d.required) lines.push("  if (!key) throw new Error('Set " + d.meta.env + " first');");
    lines.push("  if (key) headers['"+d.auth+"'] = '"+d.prefix+"' + key;");
  }
  if (d.meta.protocol==='claude') lines.push("  headers['anthropic-version'] = '"+d.meta.version+"';");
  lines.push('  const body = ' + JSON.stringify(d.body,null,2).replace(JSON.stringify(d.marker),'prompt').replaceAll('\n','\n  ') + ';',
    '  const response = await fetch(' + JSON.stringify(d.url) + ', {',
    "    method: 'POST', headers, body: JSON.stringify(body), redirect: 'error',",
    '    signal: AbortSignal.timeout(125000)',
    '  });',
    "  if (!response.ok) throw new Error('HTTP ' + response.status);",
    '  const data = await response.json();',
    "  if (data.error || data.choices?.[0]?.error) throw new Error('Upstream error');");
  lines.push(...({
    chat:[
      '  const choice = data.choices?.[0];',
      "  if (choice?.finish_reason === 'length') throw new Error('Output truncated');",
      "  if (choice?.message?.refusal || (choice?.finish_reason && choice.finish_reason !== 'stop')) throw new Error('Incomplete response');",
      '  const value = choice?.message?.content;',
      "  const text = Array.isArray(value) ? value.filter(p => p.type === 'text').map(p=>p.text).join('') : value;"],
    ollama:[
      "  if (data.done === false || data.done_reason === 'length') throw new Error('Incomplete response');",
      '  const text = data.message?.content;'],
    gemini:[
      '  const candidate = data.candidates?.[0];',
      "  if (data.promptFeedback?.blockReason || (candidate?.finishReason && candidate.finishReason !== 'STOP')) throw new Error('Incomplete response');",
      "  const text = candidate?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('');"],
    claude:[
      "  if (data.stop_reason && !['end_turn','stop_sequence'].includes(data.stop_reason)) throw new Error('Incomplete response');",
      "  const text = data.content?.filter(p => p.type === 'text').map(p => p.text).join('');"],
    responses:[
      "  if (data.status !== 'completed') throw new Error('Incomplete response');",
      "  const text = data.output?.filter(m => m.type === 'message').flatMap(m => m.content)",
      "    .filter(p => p.type === 'output_text').map(p => p.text).join('');"]
  })[d.meta.protocol]);
  lines.push("  if (typeof text !== 'string' || !text.trim()) throw new Error('No text returned');",
    '  return text;', '}','',
    'if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {',
    '  try {',
    "    const question = process.argv[2] === '--file' ? await readFile(process.argv[3], 'utf8') :",
    '      process.argv.slice(2).join(" ");',
    "    if (!question.trim()) throw new Error('A prompt is required');",
    '    console.log(await ask(question));',
    '  } catch (error) {',
    "    const known = /^(?:Set [A-Z_]+ first|HTTP [0-9]{3}|Upstream error|Incomplete response|Output truncated|No text returned|A prompt is required)$/;",
    "    console.error(known.test(error.message) ? error.message : 'Request failed. Check the endpoint, file and key.');",
    '    process.exitCode = 1;', '  }', '}', '');
  return lines.join('\n');
}
function pythonSource(d) {
  // Generate values structurally so model IDs such as "false" stay strings.
  function py(x, indent=4) {
    if (x === d.marker) return 'prompt';
    if (x === false || x === true) return x ? 'True':'False';
    if (x === null) return 'None';
    if (typeof x !== 'object') return JSON.stringify(x);
    if (Array.isArray(x)) return '['+x.map(v=>py(v,indent)).join(', ')+']';
    return '{\n' + Object.entries(x).map(([k,v])=>' '.repeat(indent+4)+JSON.stringify(k)+': '+py(v,indent+4)).join(',\n') + '\n'+' '.repeat(indent)+'}';
  }
  const lines = [
    '# QZ ModelBridge · Python 3.10+ · standard library only',
    'import json','import os','import sys','import urllib.error','import urllib.request',
    'from pathlib import Path','','',
    'class NoRedirect(urllib.request.HTTPRedirectHandler):',
    '    def redirect_request(self, *args, **kwargs):',
    '        return None','','',
    'def ask(prompt):',
    '    if not prompt.strip():',
    '        raise ValueError("A prompt is required")',
    '    headers = {"Content-Type": "application/json"}'
  ];
  if (d.meta.env) {
    lines.push('    key = os.environ.get("'+d.meta.env+'")');
    if (d.required) lines.push('    if not key:','        raise RuntimeError("Set '+d.meta.env+' first")');
    lines.push('    if key:', '        headers["'+d.auth+'"] = "'+d.prefix+'" + key');
  }
  if (d.meta.protocol === 'claude') lines.push('    headers["anthropic-version"] = "'+d.meta.version+'"');
  lines.push('    body = ' + py(d.body),
    '    request = urllib.request.Request(',
    '        '+JSON.stringify(d.url)+',',
    '        data=json.dumps(body).encode("utf-8"), headers=headers, method="POST")',
    '    client = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())',
    '    with client.open(request, timeout=125) as response:',
    '        data = json.loads(response.read(8 * 1024 * 1024))',
    '    if data.get("error"):', '        raise RuntimeError("Upstream error")');
  lines.push(...({
    chat:['    choice = data["choices"][0]',
      '    if choice.get("error") or choice["message"].get("refusal") or choice.get("finish_reason") not in (None, "stop"):',
      '        raise RuntimeError("Incomplete response")',
      '    text = choice["message"]["content"]',
      '    if isinstance(text, list):',
      '        text = "".join(p["text"] for p in text if p.get("type") == "text")'],
    ollama:['    if data.get("done") is False or data.get("done_reason") == "length":',
      '        raise RuntimeError("Incomplete response")',
      '    text = data["message"]["content"]'],
    gemini:['    candidate = data["candidates"][0]',
      '    if data.get("promptFeedback", {}).get("blockReason") or candidate.get("finishReason", "STOP") != "STOP":', '        raise RuntimeError("Incomplete response")',
      '    text = "".join(p.get("text", "") for p in candidate["content"]["parts"] if not p.get("thought"))'],
    claude:['    if data.get("stop_reason") not in (None, "end_turn", "stop_sequence"):','        raise RuntimeError("Incomplete response")',
      '    text = "".join(p["text"] for p in data["content"] if p["type"] == "text")'],
    responses:['    if data.get("status") != "completed":', '        raise RuntimeError("Incomplete response")',
      '    text = "".join(p["text"] for m in data["output"] if m["type"] == "message"',
      '                   for p in m["content"] if p["type"] == "output_text")']
  })[d.meta.protocol]);
  lines.push('    if not isinstance(text, str) or not text.strip():','        raise RuntimeError("No text returned")',
    '    return text','','',
    'if __name__ == "__main__":',
    '    try:',
    '        if sys.argv[1:2] == ["--file"]:',
    '            question = Path(sys.argv[2]).read_text(encoding="utf-8-sig")',
    '        else:',
    '            question = " ".join(sys.argv[1:])',
    '        if not question.strip():',
    '            sys.exit("Supply a question or --file PATH")',
    '        print(ask(question))',
    '    except urllib.error.HTTPError as error:',
    '        sys.exit("HTTP " + str(error.code))',
    '    except RuntimeError as error:',
    '        sys.exit(str(error))',
    '    except Exception:',
    '        sys.exit("Request failed. Check the endpoint, file and key.")','');
  return lines.join('\n');
}

function kit(cfg,bridge,max=512,alias='qz-bridge') {
  const d = design(cfg,bridge,max,alias);
  const meta = d.meta;
  const readme = [
    '# QZ ModelBridge · ' + meta.name, '',
    'Model ID · ' + d.model, '', 'Destination · ' + d.url, '',
    'This is a one-turn text client. Choose Python 3.10+ or Node.js 22+. No packages are needed.',
    '這是單輪文字用戶端。選用 Python 3.10 以上或 Node.js 22 以上，無需安裝其他套件。', '',
    ...(meta.eligibility ? [meta.eligibility.en,meta.eligibility.zh,meta.terms,''] : []),
    ...(bridge ? ['For your own use on this computer only. Never share the bridge or its key.',
      '限同一人在這台電腦上使用，請勿共用本機 API 或金鑰。',
      'Keep the current bridge active. Its address and access key are temporary.',
      '請保持本次本機 API 啟用。重開軟體後請重新匯出，金鑰更新後重新設定。',''] : []),
    ...(bridge&&alias==='qz-team' ? ['Each question runs the entire active team. Several providers may receive the task and charge separately. Only the final answer returns.',
      '每個問題會執行整個團隊。多家服務可能收到文字並分別計費，只回傳最後一個角色的答案。',''] : []),
    ...(meta.env ? [(d.required ? 'Set the environment variable ' : 'Optional environment variable ') + meta.env + ' before running.',
      (d.required ? '執行前請設定環境變數 ' : '本機伺服器啟用認證時請設定環境變數 ') + meta.env + '，切勿把金鑰貼進程式碼。',''] : []),
    '    python ask.py "Hello"','    node ask.mjs "Hello"',
    '    python ask.py --file question.txt','    node ask.mjs --file question.txt','',
    'Each run sends the prompt or the selected UTF-8 text file to the destination. Cloud use may incur charges.',
    '每次執行都會傳送問題或整份指定的 UTF-8 檔案。雲端服務可能計費。本機伺服器亦可能轉送資料。不要傳送敏感資訊。',
    'The examples contain no prior requests, documents, history, system instruction or credential.',
    '範例不會帶入先前的提問、知識文件、對話、系統提示或金鑰。',''
  ].join('\n');
  return {name:meta.name,model:d.model,env:meta.env||'',required:d.required,url:d.url,
    files:{'ask.py':pythonSource(d),'ask.mjs':nodeSource(d),'README.md':readme,
      'question.txt':'Please reply with a short greeting in Traditional Chinese.\n',
      '.gitignore':'.env\n.env.*\n__pycache__/\n'}};
}
module.exports={kit};
