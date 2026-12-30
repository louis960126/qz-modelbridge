'use strict';
// The UI receives a page-bound reference, never an official app's credential.
function createApplications(){
  const zh=()=>lang==='zh', say=(z,e)=>zh()?z:e;
  const state=Object.create(null),selection=Object.create(null),assigned=Object.create(null);
  const errors={
    app_missing:['找不到原廠命令列，請先安裝後重新偵測。','Install the official CLI and scan again.'],
    app_private:['內容中可能有金鑰，請移除後再繼續。','Remove possible credentials before sharing this content.'],
    app_platform:['目前只有 Windows 版提供原廠應用程式控制。','Native app control currently requires Windows.'],
    app_verify:['找不到有效的原廠數位簽章。請用官方版本重新偵測。','Publisher verification failed. Install an official build and scan again.'],
    app_launch:['無法啟動原廠程式。請更新後重新偵測。','Could not start the app. Update it and scan again.'],
    app_protocol:['這個版本未提供所需的控制功能，請檢查原廠程式版本及登入。','Check the official app version and sign-in. The required controls are unavailable.'],
    app_isolation:['無法確認隔離設定，未送出任務。請更新原廠程式。','Could not verify isolation. The task was withheld. Update the official app.'],
    app_closed:['原廠程式中斷，請重新連線。','The app disconnected. Reconnect to continue.'],
    app_login:['尚未登入或登入已過期。請在原廠程式完成登入後再連線。','Finish signing in with the official app and reconnect.'],
    app_billing:['偵測到 API 金鑰或其他計費方式。已停止，不會切換帳戶或代用金鑰。','An API key or another billing method was detected. No account or key was switched.'],
    app_changed:['原廠程式或用量來源已變更，請重新確認連線。','The app or plan changed. Check the connection again.'],
    app_unconfirmed:['無法確認用量來源。先在原廠程式確認方案與額外計費設定。','Verify the plan and extra usage settings in the official app first.'],
    app_model:['這個模型目前無法使用，請重新連線並親自選擇。','The selected model is unavailable. Reconnect and choose a model.'],
    app_stale:['本頁授權未連接或已過期。請在應用程式授權頁重新連線。','This tab needs a fresh connection. Go to App access and reconnect.'],
    app_failed:['原廠執行失敗。請檢查服務、登入及額度，未切換到其他服務。','The app failed. Check service, login and quota. No fallback was used.'],
    app_quota:['原廠額度或頻率受限。請稍後再試，沒有改用付費 API。','The official app reported a limit. Try later. No API fallback was used.'],
    app_tools:['這項工作要求額外工具權限，已拒絕。請改成只處理提供的文字。','Extra tool access was denied. Provide a text-only task.'],
    app_denied:['你已拒絕本次交付，成果未交給後續角色。','You declined this handoff. Nothing was forwarded.'],
    app_expired:['核准時間已到，未交給後續角色。請重新執行這個角色。','Review timed out. Nothing was forwarded. Rerun the role.'],
    app_proxy:['原廠帳戶只能在此頁核准使用，無法轉成 API、範例程式或無人值守流程。','App sessions require manual approval here and cannot be exported as an API, starter kit or unattended workflow.']
  };
  function localize(){
    for(const [code,pair] of Object.entries(errors))t.errors[code]=say(...pair);
  }
  let library={},inventory=null,scanning=false,working='',loginAbort,scanError='',expiryTimer;
  const deskId='claudeDesktop',desk={billing:'manual',models:['desktop-choice'],defaultModel:'desktop-choice',checked:0};
  let manualTeam=false;
  selection[deskId]=desk.defaultModel;
  const app=id=>Object.hasOwn(library,id);
  const connected=id=>id===deskId?desk:state[id]?.session&&state[id].until>Date.now()?state[id]:null;
  const choices=()=>Object.keys(library).filter(id=>id!==deskId);
  const isSlot=id=>app(slots[id]?.provider);
  function expiry(){
    clearTimeout(expiryTimer);
    const times=Object.values(state).filter(x=>x.session&&Number.isFinite(x.until)).map(x=>x.until);
    if(!times.length)return;
    expiryTimer=setTimeout(()=>{
      for(const [id,record] of Object.entries(state)){
        if(record.session&&record.until<=Date.now()){
          state[id]={error:'app_stale'};
          for(const slot of ids().filter(k=>slots[k].provider===id))sync(slot);
        }
      }
      if(current==='applications')paint();
      if(current==='versions')showVersions();
      if(!busy&&!pending&&['lab','agents'].includes(current))redrawConnections();
      monitor.paint();expiry();
    },Math.max(100,Math.min(...times)-Date.now()+50));
  }
  const labels={
    manual:['手動，免費版可用','Manual, Free supported'],
    cloud:['API 金鑰計費','Metered API key'],local:['本機服務','Local service'],
    subscription:['訂閱版','Subscription'],free:['免費方案','Free plan'],
    unconfirmed:['訂閱狀態待確認','Plan unverified'],account:['原廠帳戶，方案待確認','Account, plan unverified']
  };
  function billing(id,kind){
    if(!kind&&app(id)&&!connected(id)){
      if(state[id]?.error==='app_billing')return say('計費來源不符，已阻擋','Billing mismatch, blocked');
      if(state[id]?.error==='app_unconfirmed')return say('訂閱狀態待確認','Plan unverified');
      if(id==='copilot')return say('預覽，訂閱待確認','Preview, plan unverified');
      return say('可用原廠訂閱，方案待確認','Subscription option · plan unverified');
    }
    const key=kind||connected(id)?.billing||providers[id]?.scope;
    return say(...(labels[key]||labels.unconfirmed));
  }
  const name=id=>metaName(id)+' · '+billing(id);
  function source(id){
    const link=connected(id);
    return name(id)+(link?.plan?' · '+link.plan:'');
  }
  function badge(id){
    const kind=connected(id)?.billing||providers[id].scope;
    return html('span',billing(id),'badge '+(['account','unconfirmed'].includes(kind)?'warning':kind==='subscription'?'application':kind));
  }
  function descriptor(id){
    if(id===deskId)return say('在 Claude 桌面版選模型。複製任務、貼回回覆後，親自核准交付。','Choose a model in Claude Desktop. Copy the task, paste the reply and approve it.');
    const a=connected(id);
    return a?(a.plan?a.plan+' · ':'')+(a.aliases?say('原廠別名','Official aliases'):a.models.length+' '+say('個模型選項','model options'))+
      ' · '+say('交付前核准','Review before release'):say('先連線核對帳戶。此選項不使用 API 金鑰。','Connect to check your account. This option does not take an API key.');
  }
  function configure(s){
    const a=connected(s.provider);
    if(!a)throw error('app_stale');
    return {provider:s.provider,version:s.version,model:s.model,consent:s.provider,
      billing:a.billing,session:a.session,...(a.ack?{acknowledge:s.provider}:{})};
  }
  function valid(s,exporting){
    if(exporting)throw error('app_proxy');
    if(offline)throw error('offline');
    const a=connected(s.provider);
    if(!a)throw error('app_stale');
    if(!a.models.includes(s.model))throw error('app_model');
    if(['unconfirmed','account'].includes(a.billing)&&!a.ack)throw error('app_unconfirmed');
  }
  function sync(slot){
    const s=slots[slot],a=connected(s.provider);
    s.models=a?[...a.models]:[];s.when=a?a.checked:0;
    if(!s.model&&a)s.model=selection[s.provider]||a.defaultModel;
    s.key='';s.authorized=false;s.note='';
  }
  function mark(id){
    if(ended())return;
    for(const slot of ids().filter(k=>slots[k].provider===id)){
      const model=slots[slot].model;
      sync(slot);
      // A renewed grant or an explicit disconnect does not change model
      // inputs. Keep already approved text available for a local download.
      if(slots[slot].model!==model)dirty(slot);
      else{slots[slot].verified=false;monitor.changed(slot);}
    }
  }
  function changed(id,reason){
    if(ended())return;
    if(!['app_login','app_verify','app_changed','app_stale','app_billing','app_unconfirmed'].includes(reason))return;
    state[id]={error:reason};
  }
  async function scan(){
    if(offline||scanning||working)return;
    scanError='';scanning=true;paint();
    try{inventory=await api('applications',{action:'scan'});}
    catch(e){scanError=message(e);}
    finally{scanning=false;paint();}
  }
  const action=(id,type,signal)=>api('applications',{action:type,provider:id,consent:id},signal);
  async function connect(id,mode='connect'){
    if(working||pending||busy||offline)return;
    const login=mode==='login',disconnect=mode==='disconnect';
    const notice=login?say('將開啟原廠登入。只在原廠視窗驗證，請勿把密碼或驗證碼貼到這裡。','Sign in only in the official window. Never paste a password or code here.'):
      say('啟動本機原廠程式，確認登入、用量來源與模型。程式可能連上原廠，這一步不送出任務。','Start the official local client and check sign-in, plan and models. The client may contact its service. No task will be sent.');
    if(!disconnect&&!await confirmAction((login?say('開啟登入','Open sign-in'):say('檢查連線','Check connection'))+' · '+metaName(id),notice))return;
    working=id;pending++;loginAbort=new AbortController();lock();paint();
    try{
      const out=await action(id,mode,loginAbort.signal);
      if(disconnect){delete state[id];delete selection[id];}
      else if(out.external)state[id]={external:true};
      else {
        state[id]={...out,checked:Date.now()};
        if(!out.models.includes(selection[id]))selection[id]=out.defaultModel;
      }
      mark(id);
    }catch(e){if(!ended()){state[id]={error:e.code};mark(id);}}
    finally{
      working='';pending--;loginAbort=null;lock();paint();if(!ended())expiry();
      if(current==='lab'||current==='agents')redrawConnections();
      if(current==='versions')showVersions();
      $('status-'+id)?.focus();
    }
  }
  function openFor(slot){
    if(offline){toast(t.errors.offline);return;}
    const id=slots[slot]?.provider;
    if(app(id))assigned[id]=slot;
    showPage('applications');
    if(app(id))$('status-'+id)?.focus();
  }
  async function use(id){
    const slot=assigned[id]||'A',model=selection[id],a=connected(id);
    if(!a||!model)return;
    if(slots[slot]&&(slots[slot].key||slots[slot].model)&&!await confirmAction(
      say('替換連線','Replace connection')+' '+slot,say('舊金鑰會從這個連線移除，相關結果也會清除。','The previous key and related results will be cleared.')+'\n\n'+source(id)+' / '+model))return;
    slots[slot]={...blank(id),model};sync(slot);dirty(slot);
    if(slot==='B')$('compare').checked=true;
    if(slot!=='A'&&slot!=='B')$('teamConnections').open=true;
    showPage(slot==='A'||slot==='B'?'lab':'agents');$('model-'+slot)?.focus();
  }
  function usable(){
    const list=choices().filter(id=>connected(id)&&(!['unconfirmed','account'].includes(connected(id).billing)||state[id].ack));
    if(manualTeam)list.splice(1,0,deskId);
    return list;
  }
  async function setup(){
    const list=usable();if(!list.length)return;
    const routing=[list[0],list[1]||list[0],list[2]||list[0]];
    const nodes=fromTemplate(1);
    const lines=nodes.map((n,i)=>n.name+' → '+source(routing[i])+' / '+modelLabel({provider:routing[i],model:selection[routing[i]]}));
    if(!await confirmAction(say('建立三人團隊','Set up a team of three'),
      say('使用兩位分析者與一位整合者。會替換目前角色和對應連線，清除舊結果。任務保留，確認後仍需手動執行。','Two analysts report to one integrator. Replaces current roles and assigned slots, clearing their previous results. Your task stays. Run it when ready.')+'\n\n'+lines.join('\n')))return;
    for(const [i,n] of nodes.entries()){
      const id=routing[i];n.slot='ABC'[i];
      slots[n.slot]={...blank(id),model:selection[id]};sync(n.slot);monitor.changed(n.slot);
    }
    team=nodes;selectedRole='n1';flowPhase='';results.clear();responses={};resetResize();
    $('pause').checked=false;$('teamConnections').open=false;$('compare').checked=false;
    showPage('agents');$('task').focus({preventScroll:true});
  }
  const duration=q=>q.minutes?q.minutes%1440===0?q.minutes/1440+say(' 天',' d'):q.minutes%60===0?q.minutes/60+say(' 小時',' h'):q.minutes+' min':say('原廠','Official');
  function quotaFor(s){
    const a=connected(s.provider);
    if(!a?.quota?.length)return '';
    const pool=/^(claude|gpt)/i.test(s.model)?'Claude / GPT':'Gemini';
    const windows=a.quota.filter(w=>!w.pool||w.pool===pool);
    if(!windows.length)return '';
    return say('額度快照已用 ','Usage snapshot ')+windows.map(w=>duration(w)+' '+w.used+'%').join(' · ')+
      ' · '+fmtTime(a.quotaAt||a.checked);
  }
  function showQuota(a){
    const box=group('app-quota');
    for(const q of a.quota||[]){
      const limit=duration(q);
      const bar=html('progress');bar.max=100;bar.value=q.used;
      const note=(q.pool?q.pool+' · ':'')+limit+' · '+say('已用 ','Used ')+q.used+'%';
      bar.setAttribute('aria-label',note);
      box.append(group('row spread',html('small',note),html('small',q.reset?say('重設 ','Reset ')+fmtTime(q.reset):'')),bar);
    }
    if(a.quota?.length)box.append(html('small',say('原廠快照，呼叫前或重新連線時查詢。','Provider snapshot at connection or before dispatch.')+' '+fmtTime(a.quotaAt||a.checked)));
    return box;
  }
  function card(id){
    const a=connected(id),s=state[id]||{},ready=inventory?.installed?.[id],waiting=working===id;
    const notes={
      codex:say('使用本機 Codex 的 ChatGPT 登入。限個人互動，逐份核准文字，勿用於商業或託管服務。','Use your local Codex session to review each reply. No commercial or hosted service use of this sign-in.'),
      antigravity:say('使用 Google 原廠 agy 的規劃模式。這裡的 Claude 模型使用 Google 方案，可能另有額度限制。','Use Google’s agy CLI in plan mode. Claude models here use Google’s plan and may have a separate limit.'),
      copilot:say('預覽功能，需官方 Copilot CLI。ACP 不一定回報用量來源，請另核對自備金鑰設定。','Preview with Copilot CLI. ACP may omit plan details. Check for a custom provider or key.')
    };
    const status=html('p',null,'app-state');status.id='status-'+id;status.tabIndex=-1;status.setAttribute('role','status');
    const level=a?say('已連線','Connected'):ready?say('已偵測','Found'):inventory?say('未偵測到','Not found'):say('偵測中','Checking');
    const logo=group('app-logo app-'+id,icon(({codex:'terminal',antigravity:'route',copilot:'box'})[id]));
    const stage=html('span',level,'badge '+(a?'local':ready?'cloud':'gray'));
    const row=group('row spread',group('row',logo,html('h2',metaName(id))),stage);
    const wrap=group('card app-entry',row,group('row app-tags',badge(id),html('strong',a?.plan||'')),html('p',notes[id],'caption'));
    wrap.id='app-'+id;
    if(waiting)status.textContent=say('正在等待原廠回應…','Waiting for the official app…');
    else if(s.error){status.textContent=message({code:s.error});status.classList.add('bad');}
    else if(s.external)status.textContent=say('等原廠終端機顯示 CLI SIGN-IN COMPLETE，再點「檢查連線」。','Wait for CLI SIGN-IN COMPLETE in the terminal, then select Check connection.');
    else if(a)status.textContent=(a.version?'CLI '+a.version+' · ':'')+(a.aliases?say('可選別名','Aliases'):say('模型選項','Models'))+
      ' '+a.models.length+' · '+say('本頁連線至 ','Tab access until ')+fmtTime(a.until);
    else if(s.session)status.textContent=t.errors.app_stale;
    else if(!ready&&inventory)status.textContent=say('請先安裝官方命令列。','Install the official CLI first.');
    else status.textContent=say('連線後才會核對原廠方案。','Connect to check the plan.');
    wrap.append(status);
    const actions=group('row app-actions');
    if(a&&!waiting){
      if(a.quota?.length)wrap.append(showQuota(a));
      const model=select(a.models.map(x=>[x,x]),selection[id],metaName(id)+' '+t.model);
      model.id='app-model-'+id;model.onchange=()=>selection[id]=model.value;
      const slot=select([...'ABCDEFGH'].map(x=>[x,x]),assigned[id]||'A',t.connect);
      slot.id='app-slot-'+id;slot.onchange=()=>assigned[id]=slot.value;
      const useButton=button(say('套用','Use'),'primary',()=>use(id),'arrow');useButton.id='app-use-'+id;
      if(['unconfirmed','account'].includes(a.billing)){
        const ack=inp(null,'checkbox');ack.checked=a.ack===true;
        const label=html('label',null,'check uncertain');
        label.append(ack,say('我已在原廠確認用量來源與額外費用，沒有啟用自備金鑰。','I checked billing and extra usage in the app and have no custom key active.'));
        ack.onchange=()=>{a.ack=ack.checked;paint();};wrap.append(label);useButton.disabled=!a.ack;
      }
      wrap.append(group('row app-models',field(t.model,model),field(t.connect,slot),useButton));
      const unlink=button(say('中斷本頁連線','Disconnect tab'),'text red',()=>connect(id,'disconnect'));
      unlink.id='app-disconnect-'+id;actions.append(unlink);
    }
    if(waiting)actions.append(button(t.cancel,'secondary',()=>loginAbort?.abort(),'stop'));
    else if(ready||a){
      if(s.error==='app_login'){
        const login=button(id==='codex'?say('登入 ChatGPT','Sign in with ChatGPT'):say('開啟原廠登入','Open official sign-in'),'primary',()=>connect(id,'login'),'key');
        login.id='app-login-'+id;actions.append(login);
      }
      const check=button(a?say('重新連線','Reconnect'):say('檢查連線','Check connection'),'secondary',()=>connect(id),'refresh');
      check.id='app-check-'+id;actions.append(check);
    }
    actions.append(learnLink(library[id].docs,say('官方說明','Official guide')));
    wrap.append(actions);
    if(working&&!waiting)wrap.querySelectorAll('button,select,input').forEach(n=>n.disabled=true);
    return wrap;
  }
  function manualCard(){
    const wrap=group('card app-entry app-manual');
    const label=html('label',null,'check');
    const enabled=inp(null,'checkbox');enabled.checked=manualTeam;enabled.id='manualTeam';
    enabled.onchange=()=>{manualTeam=enabled.checked;paint();$('manualTeam')?.focus({preventScroll:true});};
    label.append(enabled,say('建立三人團隊時加入手動角色','Include a manual role in Team of three'));
    const slot=select([...'ABCDEFGH'].map(k=>[k,k]),assigned[deskId]||'A',t.connect);
    slot.onchange=()=>assigned[deskId]=slot.value;
    slot.id='app-slot-'+deskId;
    const add=button(say('套用','Use'),'secondary',()=>use(deskId),'arrow');add.id='app-use-'+deskId;
    const status=html('small',inventory?.desktop?say('已偵測桌面版','Desktop detected'):say('自備桌面版','Desktop required'),'caption');
    status.id='status-'+deskId;status.tabIndex=-1;
    wrap.append(group('row spread app-tags',group('row',html('h2',metaName(deskId)),badge(deskId)),status),
      html('p',descriptor(deskId)+' '+say('免費及付費方案都需自行操作。工作台不讀取桌面對話。','All plans require manual use. This app cannot read your chats.'),'caption'),
      group('row spread app-tags',label,group('row manual-target',slot,add,learnLink(library[deskId].docs,t.docs))));
    if(working)wrap.querySelectorAll('button,input,select').forEach(n=>n.disabled=true);
    return wrap;
  }
  function paint(){
    if(current!=='applications')return;
    const box=$('appHub');
    if(offline){box.replaceChildren(group('card area',html('p',t.errors.offline)));return;}
    const scanButton=button(scanning?say('偵測中','Scanning'):say('重新偵測','Scan again'),'secondary',scan,'scan');
    scanButton.id='scanApps';scanButton.disabled=!!working||scanning;
    const preset=button(say('建立三人團隊','Team of three'),'primary',setup,'tree');preset.id='app-team';preset.disabled=!!working||!usable().length;
    const head=group('app-head card row spread',group('app-head-copy',
      html('h2',say('連接自己的原廠帳戶','Connect your own account')),
      html('p',say('連線 → 選模型 → 逐份核准。1–32 個角色，最多 8 個並行。','Connect, pick a model and review each handoff. 1–32 roles, up to 8 at a time.'),'caption')),
      group('row app-controls',scanButton,preset));
    const policy=group('app-policy row',icon('lock'),html('p',say('不會自動改用 API。方案可能有額度限制或額外用量費，請先核對原廠設定。中斷連線不會登出原廠帳戶。','No API fallback. Check the provider’s limits and paid overages. Disconnecting leaves the native account signed in.')));
    const guard=button(blockCloud?t.guardAllow:t.guardBlock,'text',changeGuard,'lock');
    guard.id='appGuard';guard.disabled=!!working||!!busy||pending>0;policy.append(guard);
    box.replaceChildren(head,policy);
    if(scanError)box.append(html('p',scanError,'warning-message'));
    if(inventory&&!inventory.platform)box.append(html('p',t.errors.app_platform,'warning-message'));
    if(inventory?.platform!==false)box.append(group('app-grid',...choices().map(card)));
    if(library[deskId])box.append(manualCard());
    const detail=html('details',null,'card area app-detail');
    detail.append(html('summary',say('權限、資料與匯出限制','Permissions, data and export limits')),
      html('p',say('每份工作使用獨立的暫存目錄。Codex 採隔離工具，Antigravity 與 Copilot 依原廠沙箱和本機政策運作，工作台拒絕額外工具請求。僅提供必要文字，原廠程式可能保留歷程與診斷記錄。','Each job uses a temporary folder. Codex uses isolated tools. Antigravity and Copilot follow native sandbox and local policies. The workbench declines extra tool requests. Supply only necessary text. Native clients may retain history and diagnostics.')),
      html('p',t.errors.app_proxy+' '+say('30 分鐘未使用就須重新確認連線。儲存的團隊只保留角色、程式與模型選擇。','Reconnect after 30 minutes of inactivity. Saved teams retain roles and selections only.')));
    box.append(detail);
  }
  function show(){paint();if(!inventory&&!offline&&!scanning)scan();}
  const queue=[];let ticking;
  const reviewLabel=kind=>({
    manual:say('Claude 桌面版手動交接','Claude Desktop manual handoff'),
    'codex-tool':say('Codex 工具核准','Codex tool approval'),handoff:say('文字交付核准','Text release'),
    waiting:say('等候核准','Awaiting approval'),denied:say('已拒絕','Declined'),
    expired:say('已逾時','Expired'),closed:say('已中止','Stopped')
  }[kind]||'');
  function applyReview(){
    clearInterval(ticking);
    const box=$('approval'),p=queue[0];
    if(!p){
      if(box.open)box.close();
      $('approvalText').textContent='';$('manualReply').value='';$('manualInput').hidden=true;return;
    }
    const {item,config,who}=p;
    const n=who.role?team[who.role-1]:null;
    const destinations=n?team.filter(x=>x.parents.includes(n.id)):[];
    $('approvalSource').textContent=reviewLabel(item.kind)+' · '+billing(config.provider,config.billing);
    $('approvalHeading').textContent=(n?.name||who.slot)+' · '+metaName(config.provider)+' / '+modelLabel(config);
    $('approvalRoute').textContent=destinations.length?say('核准後交給 ','Release to ')+destinations.map(x=>x.name+' ('+(x.slot==='IMG'?'ComfyUI':name(slots[x.slot].provider))+')').join('、'):
      say('核准後顯示在本頁，可自行下載。','Approved text appears in this tab for download.');
    $('approvalRoute').scrollTop=0;
    $('approvalText').textContent=item.text;$('approvalText').scrollTop=0;
    const manual=item.kind==='manual';
    $('manualInput').hidden=!manual;$('manualReply').value=p.draft||'';$('manualWarning').textContent='';
    $('manualLabel').textContent=say('貼回 Claude 回覆，確認後交付','Paste the Claude reply to review');
    $('manualCopy').replaceChildren(icon('copy'),say('複製任務','Copy assignment'));
    $('manualCopy').onclick=async()=>{
      if(queue[0]!==p)return;
      try{await navigator.clipboard.writeText(item.text);$('manualWarning').textContent=say('已複製。請自行貼到 Claude 桌面版。','Copied. Paste the assignment in Claude Desktop.');}
      catch{$('manualWarning').textContent=t.failedCopy;}
    };
    $('approvalNotice').textContent=say('內容由模型產生。僅核准這份文字，不授予檔案、命令或帳戶權限。拒絕不會退還已使用的原廠額度。','Model output. Approve only this text. No files, commands or account permissions are granted. Declining does not refund usage.');
    $('reject').textContent=say('拒絕這份','Decline');$('accept').textContent=say('核准這份','Approve once');$('stopAll').textContent=say('全部停止','Stop all');
    if(manual){
      $('approvalNotice').textContent=say('工作台不會操作桌面程式。只會交付你貼回並核准的文字，請先移除密碼、金鑰與個資。','Use Claude Desktop yourself. Only the reply you paste and approve will be released. Remove secrets and personal data.');
      $('accept').textContent=say('核准貼回內容','Approve pasted text');
    }
    for(const id of ['reject','accept'])$(id).disabled=p.sending===true;
    function tick(){
      const left=Math.max(0,Math.ceil((item.until-Date.now())/1000));
      $('approvalClock').textContent=queue.length+say(' 份待審',' pending')+' · '+left+' s';
      const other=queue[1];
      $('nextApproval').hidden=!other;
      $('nextApproval').disabled=p.sending===true;
      if(other){
        const next=Math.max(0,Math.ceil((other.item.until-Date.now())/1000));
        $('nextApproval').textContent=say('切換待審，保留草稿','Switch review, keep draft')+' · '+metaName(other.config.provider)+' · '+next+' s';
      }
      if(!left)$('accept').disabled=true;
    }
    tick();ticking=setInterval(tick,500);
    if(!box.open)box.showModal();
    box.scrollTop=0;
    $('approvalRoute').tabIndex=$('approvalRoute').scrollHeight>$('approvalRoute').clientHeight?0:-1;
    $('reject').focus({preventScroll:true});
  }
  function enqueue(item,who,config,signal){
    if(ended())return;
    const p={item,who,config};
    const remove=()=>{
      const index=queue.indexOf(p);
      if(index<0)return;
      queue.splice(index,1);signal?.removeEventListener('abort',remove);
      p.draft='';p.item.text='';
      if(!index)applyReview();
    };
    p.remove=remove;
    if(!signal?.aborted){
      queue.push(p);signal?.addEventListener('abort',remove,{once:true});
      if(queue.length>2&&queue[1].item.until>item.until)queue.splice(1,0,queue.pop());
      if(queue.length===1)applyReview();
    }
    return remove;
  }
  async function decide(allow){
    const p=queue[0];if(!p||p.sending)return;
    const manual=p.item.kind==='manual',text=manual&&allow?$('manualReply').value:undefined;
    if(manual&&allow){
      if(!text.trim()||size(text)>65536||ids().some(k=>slots[k].key.trim()&&text.includes(slots[k].key.trim()))){
        $('manualWarning').textContent=!text.trim()?t.errors.empty:size(text)>65536?t.errors.large:t.errors.app_private;
        $('manualReply').focus();return;
      }
    }
    p.sending=true;$('reject').disabled=true;$('accept').disabled=true;
    try{await api('decision',{id:p.item.id,allow,text});}
    catch(e){
      if(manual&&queue.includes(p)&&['app_private','empty','large'].includes(e.code)){
        $('manualWarning').textContent=message(e);
        p.sending=false;$('reject').disabled=false;$('accept').disabled=false;return;
      }
      if(queue.includes(p)){toast(message(e));busy?.controller.abort();}
    }
    p.remove();
  }
  function stop(){busy?.controller.abort();for(const p of [...queue])p.remove();}
  $('nextApproval').onclick=()=>{
    const p=queue[0];
    if(!p||p.sending||queue.length<2)return;
    if(p.item.kind==='manual')p.draft=$('manualReply').value;
    queue.push(queue.shift());applyReview();
  };
  $('approval').oncancel=e=>{e.preventDefault();decide(false);};
  $('reject').onclick=()=>decide(false);$('accept').onclick=()=>decide(true);$('stopAll').onclick=stop;
  $('openApps').onclick=$('manageApps').onclick=()=>showPage('applications');
  function nativeNotice(n){
    return say('將派出 '+n+' 份工作。文字角色會收到任務和你勾選的前一步成果。原廠程式使用各自的方案與限制，輸出長度為建議值。每份原廠成果須逐次核准。','Dispatch '+n+' jobs. Each receives the task and selected parent text. Native clients use their own plan and limits. Length is a target. Each app result needs approval.')+
      (current==='agents'&&team.some(n=>slots[n.slot]?.provider===deskId)?' '+say('同一階段先完成自動角色，再逐份處理手動交接。','Within a stage, automated roles finish before manual handoffs begin.'):'');
  }
  function steps(id){
    return [
      id===deskId?say('輸入問題後按「送出」，複製任務到 Claude 桌面版。','Enter a question, select Send and copy the assignment to Claude Desktop.'):
        say('在應用程式授權頁確認用量來源和模型。','Check the plan and model in App access.'),
      id===deskId?say('把回覆貼回來，檢查內容並核准這份交付。','Paste the reply back, check it and approve the handoff.'):
        say('送出文字任務，逐份檢查並核准回覆。','Send a text task, then review and approve each reply.'),
      say('可下載已核准文字或帶到 ComfyUI。原廠帳戶無法轉成本機 API。','Download approved text or open it in ComfyUI. App accounts cannot be exposed through the local API.')
    ];
  }
  async function mixed(list){
    if(!list.some(isSlot)||!list.some(k=>scope(slots[k])==='cloud'))return true;
    return confirmAction(say('這次也會使用付費 API','This run also uses metered APIs'),
      say('以下連線將使用 API 金鑰，與訂閱方案分開計費。取消即可返回修改。','These connections use API keys billed separately from subscriptions. Cancel to change them.')+
      '\n\n'+[...new Set(list)].filter(k=>scope(slots[k])==='cloud').map(k=>slotName(k)).join('\n'));
  }
  function teamNote(n){
    $('agentAppsInfo').textContent=n?say('原廠成果逐份核准。拒絕後，依賴這份成果的角色會暫停。','Approve each app result. Declining blocks its dependents.'):
      say('使用自己的訂閱方案，組合不同原廠的代理人。','Combine agents using your own app subscriptions.');
    $('agentApps').hidden=offline||team.every(r=>r.slot==='IMG');
    $('teamBridge').hidden=!!n;
    $('teamBridge').title=n?t.errors.app_proxy:'';
  }
  function approvalActions(r,id){
    const tag=html('span',say('已核准','Approved')+' · '+reviewLabel(r.approval),'badge application');
    const download=button(say('下載文字','Save text'),'text',()=>save('modelbridge-'+id+'.txt',r.text),'download');
    return group('row approved-actions',tag,download);
  }
  function touched(config,until,availability){
    if(ended())return;
    const a=state[config?.provider];
    if(a?.session&&a.session===config.session&&Number.isFinite(until)){
      a.until=Math.max(a.until,until);
      if(availability?.at>=(a.quotaAt||a.checked)){
        a.quotaAt=availability.at;a.quota=availability.windows;
      }
      expiry();
    }
  }
  function dispose(){
    stop();clearInterval(ticking);clearTimeout(expiryTimer);
    loginAbort?.abort();
    for(const item of [state,selection,assigned])for(const key of Object.keys(item))delete item[key];
    inventory=null;
  }
  return {load:apps=>library=apps,localize,app,connected,isSlot,source,name,billing,badge,descriptor,configure,valid,sync,changed,touched,openFor,show,enqueue,reviewLabel,
    mixed,nativeNotice,teamNote,approvalActions,stop,dispose,quotaFor,steps,
    length:()=>say('目標長度','Target length'),
    workHint:()=>say('原廠帳戶，逐份核准。長度為建議值。','Native account. Review each result. Length is a target.'),
    safeHint:()=>say('原廠帳戶請回工作台執行。此處僅提供本機服務或 API 金鑰連線。','Run native accounts in the workbench. Only local services and API-key connections are available here.')};
}
