#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const sea = require('node:sea');
const {runHost} = require('./lib/server.cjs');
const VERSION = '0.3.0';

function readAsset(name) {
  return sea.isSea() ? sea.getAsset(name,'utf8') : fs.readFileSync(path.join(__dirname,'web',name),'utf8');
}
function openBrowser(url) {
  const [file,args] = process.platform === 'win32' ?
    [path.join(process.env.SystemRoot || 'C:\\Windows','System32','rundll32.exe'),['url.dll,FileProtocolHandler',url]] :
    process.platform === 'darwin' ? ['open',[url]] : ['xdg-open',[url]];
  const child=spawn(file,args,{shell:false,windowsHide:true,stdio:'ignore',detached:true});
  child.once('error',()=>console.log('Open the local URL above in your browser.'));
  child.unref();
}
async function main() {
  const args=process.argv.slice(2);
  if (args.includes('--version')) return console.log('QZ ModelBridge '+VERSION);
  if (args.includes('--help')) return console.log([
    'QZ ModelBridge '+VERSION+' · localhost only',
    '  --no-open      Print the URL without opening your default browser.',
    '  --port 8765    Choose a port (1024–65535). Default 17852, random if busy.',
    '  --offline      Block app access, public checks and direct cloud calls.',
    '  --flow FILE    Review a saved local or API-key team offline. App roles need the UI.',
    '  --task FILE --run    Execute that flow. Use --task - to read standard input.',
    '  --json         Output the review or individual role results as JSON.',
    '  --tokens N     Override the saved per-role output limit (16–4096).',
    '  --parallel N   Set the maximum simultaneous roles (1–8, default 3).',
    '  --all-stages   Explicitly skip saved review pauses during a CLI run.',
    '  --version      Print the local build version.',
    '  --help         Show this help.'
  ].join('\n'));
  if(args.includes('--flow')){
    process.exitCode=await require('./lib/runner.cjs').run(args);
    return;
  }
  let port=0, launch=true,offline=false;
  while (args.length) {
    const flag=args.shift();
    if (flag==='--no-open') launch=false;
    else if (flag==='--offline')offline=true;
    else if (flag==='--port') {
      port=Number(args.shift());
      if (!Number.isInteger(port) || port<1024 || port>65535) throw new Error('args');
    } else throw new Error('args');
  }
  const host=runHost({readAsset,offline});
  let origin;
  try { origin=await host.listen(port || 17852); }
  catch (e) { if (port || e.code!=='EADDRINUSE') throw e; origin=await host.listen(0); }
  const shutdown=()=>host.close();
  process.once('SIGINT',shutdown);
  process.once('SIGTERM',shutdown);
  console.log('QZ ModelBridge '+VERSION+'   ·   '+origin+'/');
  console.log('Keep this window open. To quit, use Exit in the app or press Ctrl+C.');
  if (launch) openBrowser(origin+'/');
}

main().catch(e=>{
  console.error(e.message==='args' ? 'Invalid arguments. Use --help.' :
    e.code==='EADDRINUSE' ? 'Port in use. Start without --port.' : 'Could not start the local app.');
  process.exitCode=1;
});
