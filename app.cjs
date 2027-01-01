#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const sea = require('node:sea');
const {runHost} = require('./lib/server.cjs');
const VERSION = '0.6.0';

function readAsset(name) {
  return sea.isSea() ? sea.getAsset(name,'utf8') : fs.readFileSync(path.join(__dirname,'web',name),'utf8');
}
function openBrowser(url) {
  const [file,args] = process.platform === 'win32' ?
    [path.join(process.env.SystemRoot || 'C:\\Windows','System32','rundll32.exe'),['url.dll,FileProtocolHandler',url]] :
    process.platform === 'darwin' ? ['open',[url]] : ['xdg-open',[url]];
  const child=spawn(file,args,{shell:false,windowsHide:true,stdio:'ignore',detached:true});
  child.once('error',()=>console.log('Open the local URL above in your browser. 請在瀏覽器開啟上方的本機網址。'));
  child.unref();
}
async function main() {
  const args=process.argv.slice(2);
  if (args.includes('--version')) return console.log('QZ ModelBridge '+VERSION);
  if (args.includes('--help')) return console.log([
    'QZ ModelBridge '+VERSION+' · localhost only',
    '  --no-open      Print the URL without opening your default browser.',
    '  --port 8765    Set a fixed port (1024–65535). Default 17852, 17856 with --models-dir.',
    '  --offline      Block app access, public checks, model downloads and direct cloud calls.',
    '  --models-dir PATH  Use this ComfyUI models folder for verified weights.',
    '  --comfy-port N     First port to check for local ComfyUI (default 8188).',
    '  --models-dir PATH  指定本機 ComfyUI 模型資料夾。只用於檢查及下載模型，不會啟動程式。',
    '  --flow FILE    Review a saved local or API-key team offline. App and ComfyUI nodes require the interactive UI.',
    '  --task FILE --run    Execute that flow. Use --task - to read standard input.',
    '  --json         Output the review or individual role results as JSON.',
    '  --tokens N     Override the saved per-role output limit (16–4096).',
    '  --parallel N   Set the maximum simultaneous roles (1–8, default 3).',
    '  --all-stages   Explicitly skip saved review pauses during a CLI run.',
    '  --version      Print the local build version.',
    '  --help         Show this help.',
    '  --offline      封鎖原廠帳號連線、公開資料更新與直接呼叫雲端 API。',
    '  --flow FILE    僅檢查文字模型流程。訂閱版與 ComfyUI 節點請使用圖形介面。',
    '  --task FILE --run    執行文字流程，雲端服務可能收費。'
  ].join('\n'));
  if(args.includes('--flow')){
    process.exitCode=await require('./lib/runner.cjs').run(args);
    return;
  }
  let port=0, launch=true,offline=false,modelsDir='',comfyPort=8188;
  while (args.length) {
    const flag=args.shift();
    if (flag==='--no-open') launch=false;
    else if (flag==='--offline')offline=true;
    else if(flag==='--models-dir'){
      modelsDir=args.shift();
      if(!modelsDir||!path.isAbsolute(modelsDir))throw new Error('args');
    }else if(flag==='--comfy-port'){
      comfyPort=Number(args.shift());
      if(!Number.isInteger(comfyPort)||comfyPort<1024||comfyPort>65535)throw new Error('args');
    }
    else if (flag==='--port') {
      port=Number(args.shift());
      if (!Number.isInteger(port) || port<1024 || port>65535) throw new Error('args');
    } else throw new Error('args');
  }
  const host=runHost({readAsset,offline,modelsDir,comfyPort});
  let origin;
  // Browser preferences are scoped to the port. A dedicated stable origin lets
  // the combined starter coexist with an older workbench without losing opt-in.
  const preferred=modelsDir?17856:17852;
  for(const n of port?[port]:[preferred,preferred+1,0]){
    try{origin=await host.listen(n);break;}
    catch(e){if(port||!n||e.code!=='EADDRINUSE')throw e;}
  }
  const shutdown=()=>host.close();
  process.once('SIGINT',shutdown);
  process.once('SIGTERM',shutdown);
  console.log('QZ ModelBridge '+VERSION+'   ·   '+origin+'/');
  console.log('請保持這個視窗開啟。要結束時，請在工作台按「結束程式」或按 Ctrl+C。\nKeep this window open. To quit, use Exit in the app or press Ctrl+C.');
  if (launch) openBrowser(origin+'/');
}

main().catch(e=>{
  console.error(e.message==='args' ? 'Invalid arguments. Use --help. 參數錯誤，請使用 --help。' :
    e.code==='EADDRINUSE' ? 'Port in use. Start without --port. 連接埠已在使用中，請移除 --port 後再啟動。' : 'Could not start the local app. 無法啟動本機程式。');
  process.exitCode=1;
});
