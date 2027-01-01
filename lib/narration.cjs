'use strict';
// Plain text goes through stdin, never command arguments or SSML. Only the
// installed Windows desktop voice is used. No audio file or cloud fallback.
const path=require('node:path');
const {execFile}=require('node:child_process');
const {check,Issue}=require('./catalog.cjs');
const ImageFlow=require('../web/image-flow.js');
const core=[
  "$ErrorActionPreference='Stop'",
  "Add-Type -AssemblyName System.Runtime.WindowsRuntime",
  "$voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::new()",
  "$type=[Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]",
  "$method=[System.WindowsRuntimeSystemExtensions].GetMethods()|Where-Object {$_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetGenericArguments().Count -eq 1 -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation' + [char]96 + '1'} |Select-Object -First 1",
  "try{",
  " $json=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd()))|ConvertFrom-Json",
  " $voices=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices|Where-Object {$_.Language -eq 'zh-TW' -and $_.DisplayName -in @('Microsoft Zhiwei','Microsoft Yating')}",
  " if($json.action -eq 'voices'){foreach($v in $voices){[Console]::Out.WriteLine($v.DisplayName.Split(' ')[1])};exit 0}",
  " $chosen=$voices|Where-Object {$_.DisplayName -eq ('Microsoft '+$json.speaker)}|Select-Object -First 1",
  " if(!$chosen){exit 3}",
  " $voice.Voice=$chosen",
  " foreach($line in $json.lines){",
  " $output=$method.MakeGenericMethod($type).Invoke($null,@($voice.SynthesizeTextToStreamAsync([string]$line))).GetAwaiter().GetResult()",
  " $stream=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($output)",
  " $mem=New-Object IO.MemoryStream",
  " try{$stream.CopyTo($mem);[Console]::Out.WriteLine([Convert]::ToBase64String($mem.ToArray()))}finally{$mem.Dispose();$stream.Dispose();$output.Dispose()}",
  " }",
  "}finally{$voice.Dispose()}"
].join('\r\n');
const script=[
  "$ErrorActionPreference='Stop'",
  "Add-Type -AssemblyName System.Speech",
  "$json=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd()))|ConvertFrom-Json",
  "$voice=New-Object System.Speech.Synthesis.SpeechSynthesizer",
  "try {",
  "$choice=$voice.GetInstalledVoices()|Where-Object {$_.Enabled -and $_.VoiceInfo.Culture.Name -eq $json.locale}|Select-Object -First 1",
  "if(!$choice){exit 3}",
  "$voice.SelectVoice($choice.VoiceInfo.Name)",
  "$voice.Rate=0",
  "foreach($line in $json.lines){",
  "$mem=New-Object IO.MemoryStream",
  "try{$voice.SetOutputToWaveStream($mem);$voice.Speak([string]$line);$voice.SetOutputToNull();[Console]::Out.WriteLine([Convert]::ToBase64String($mem.ToArray()))}finally{$mem.Dispose()}",
  "}",
  "}finally{$voice.Dispose()}"
].join('\r\n');
function validateNarration(data){
  check(data.confirm===true,'consent',403);
  if(data.action==='voices')return {action:'voices'};
  check(data.speaker===undefined||(data.locale==='zh-TW'&&['Zhiwei','Yating'].includes(data.speaker)),'film_voice');
  check(['zh-TW','en-US'].includes(data.locale)&&Array.isArray(data.lines)&&data.lines.length>=1&&data.lines.length<=4&&
    data.lines.every(s=>typeof s==='string'&&s.trim()&&s.length<=96&&!/[\x00-\x1f\x7f<>]/.test(s)&&!ImageFlow.looksPrivate(s)),'film_script');
  return {locale:data.locale,lines:data.lines,...(data.speaker?{speaker:data.speaker}:{})};
}
async function narration(data,signal){
  const input=validateNarration(data);
  check(process.platform==='win32','film_voice');
  check(!signal?.aborted,'cancelled');
  const system=process.env.SystemRoot||'C:\\Windows';
  const file=path.join(system,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const output=await new Promise((resolve,reject)=>{
    const cmd=input.speaker||input.action==='voices'?core:script;
    const child=execFile(file,['-NoLogo','-NonInteractive','-NoProfile','-Command',cmd],
      {signal,windowsHide:true,shell:false,timeout:25000,encoding:'ascii',maxBuffer:8*1024**2,cwd:path.dirname(file),
        env:{SystemRoot:system,windir:system,TEMP:process.env.TEMP,TMP:process.env.TMP,USERPROFILE:process.env.USERPROFILE,
          PATH:path.join(system,'System32'),PSModulePath:path.join(path.dirname(file),'Modules')}},
      (err,stdout)=>err?reject(new Issue(signal?.aborted?'cancelled':'film_voice')):resolve(stdout));
    child.stdin.on('error',()=>{});
    child.stdin.end(Buffer.from(JSON.stringify(input)).toString('base64'));
  });
  const audio=output.trim().split(/\r?\n/);
  if(input.action==='voices')return {voices:[...new Set(audio.filter(s=>['Zhiwei','Yating'].includes(s)))]};
  check(audio.length===input.lines.length&&audio.every(s=>/^UklGR[a-zA-Z0-9+/=]+$/.test(s)&&s.length>1500),'film_voice');
  return {audio};
}
module.exports={narration,validateNarration};
