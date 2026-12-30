'use strict';
const Staffing=(()=>{
  const roles=[
    ['需求分析','Requirements','釐清要解決的問題、使用者與成功條件。','Identify the problem, user and success criteria.'],
    ['風險分析','Risk review','找出最可能造成失敗的假設，列出反例與減輕措施。','Find the assumption most likely to fail, a counterexample and mitigation.'],
    ['實作規劃','Implementation','列出最小可交付成果、步驟與先後依賴。','Define the smallest useful deliverable and its dependencies.'],
    ['驗收設計','Acceptance','提供可重現案例、操作步驟與預期結果。','Give reproducible acceptance cases with expected results.'],
    ['使用者體驗','User experience','從使用者開始到完成，檢查卡住的位置與補救方法。','Trace the user journey and suggest fixes for points of friction.'],
    ['資源評估','Resources','整理時間、人力、成本及可延後的工作，說明估算依據。','List time, staffing and cost constraints. State assumptions and deferrable work.'],
    ['替代方案','Alternatives','提出兩個可執行的替代做法，說明各自適合的條件。','Offer two actionable alternatives and when each would fit.'],
    ['證據核對','Evidence','區分已知事實與假設，列出最需要補證的主張。','Separate facts from assumptions. Prioritize claims that need evidence.'],
    ['資料品質','Data quality','檢查輸入缺漏、格式與一致性問題，提出檢核方式。','Check missing inputs, formats and consistency. Propose validation.'],
    ['隱私檢查','Privacy','識別資料去向、必要範圍和可移除的敏感內容。','Identify data destinations and sensitive information that can be removed.'],
    ['架構設計','Architecture','拆分責任、介面及最需要隔離的依賴。','Identify responsibilities, interfaces and dependencies to isolate.'],
    ['失敗復原','Recovery','規劃部分失敗時的重試、保留進度與復原方法。','Plan retries, checkpoints and recovery from partial failure.'],
    ['需求取捨','Priorities','比較預期收益與工作量，提出先做、延後和捨棄清單。','Weigh expected value and effort. Rank what to do, defer or drop.'],
    ['邊界案例','Edge cases','列出極端輸入和容易被忽略的例外，說明如何處理。','Describe extreme inputs and overlooked cases and how to handle them.'],
    ['效能檢查','Performance','找出最慢環節，說明如何量測及改善。','Identify bottlenecks, measurements and remedies.'],
    ['可及性','Accessibility','說明不同能力與裝置的使用者可能遇到哪些障礙。','Consider barriers for different abilities and devices.'],
    ['導入準備','Adoption','規劃新使用者首次成功前需要哪些教學與工具。','Outline guidance and tools needed for a first successful use.'],
    ['既有流程','Compatibility','檢查與現有流程整合的障礙和回退條件。','Check compatibility with current workflows and define rollback criteria.'],
    ['品質標準','Quality bar','定義不可接受的結果與具體判斷標準。','Define unacceptable outcomes and measurable thresholds.'],
    ['影響分析','Impact','列出受到影響的對象及各自最在意的結果。','List affected groups and the results each needs.'],
    ['相反觀點','Counterargument','提出最有力的反對理由和能改變判斷的證據。','Make the strongest counterargument and specify what would change it.'],
    ['長期維護','Maintenance','找出日後最費力的維護工作並設計簡化方法。','Identify high-maintenance work and simplify it.'],
    ['量測設計','Metrics','提出有分母與觀察期間的指標，列出無法量測之處。','Define metrics with denominators and time windows. State limitations.'],
    ['流程檢查','Process','找出重複步驟，提出可安全省略的環節。','Find duplicate steps and suggest safe simplifications.'],
    ['溝通說明','Communication','寫出讓首次接觸者能理解的短說明，附限制。','Draft a short first-time explanation with limitations.'],
    ['範例設計','Worked example','用一組具體且可檢查的例子驗證可行性。','Use a concrete, verifiable example to demonstrate feasibility.'],
    ['命名檢查','Terminology','檢查容易引起誤解的用詞，提出具體修訂。','Identify ambiguous terms and propose specific revisions.'],
    ['資源節省','Efficiency','列出能少用時間或運算資源的做法及代價。','Suggest ways to reduce time or compute use and note tradeoffs.'],
    ['擴充情境','Scaling','分析規模放大後的瓶頸與需要改變的條件。','Analyze what breaks at scale and what must change.'],
    ['試行規劃','Pilot','設計最小試行範圍、停止條件與下一步。','Define a small pilot, stop criteria and next steps.'],
    ['事後檢討','Retrospective','假設計畫失敗，倒推三個可提前察覺的原因。','Assume failure and work back to three early warning signs.'],
    ['結論核對','Conclusions','核對結論是否回應原始問題，指出缺漏。','Check that conclusions answer the original question and flag gaps.']
  ];
  function plan(count,mode,language,initial,slots){
    if(!Number.isInteger(count)||count<1||count>roles.length||!['keep','merge','independent','chain'].includes(mode))throw Error('invalid_flow');
    const zh=language==='zh',old=initial.map(r=>({...r,parents:[...r.parents]}));
    const used=[...new Set(slots||[])].filter(id=>id!=='IMG');if(!used.length)used.push('A');
    const final=zh?['整合交付','核對原始任務，整合所有指定成果。解決衝突、指出尚未確定之處，交付使用者可直接採用的完整結果。']:
      ['Final synthesis','Reconcile the assigned outputs against the task. Resolve conflicts, state uncertainties and deliver the complete usable result.'];
    const nodes=[];
    function add(i,parents=[],custom=null,slot=null){
      const row=roles[i];
      const [name,duty]=custom||[row[zh?0:1],row[zh?2:3]+(zh?' 僅依任務與提供的資料，簡明交付與你職責相關的結果。':' Keep the answer concise and grounded in the supplied material.')];
      nodes.push({id:'n'+(i+1),name,duty,slot:slot||used[i%used.length],parents});
    }
    if(mode==='keep'){
      if(old.length===count)return old;
      const last=old.at(-1),join=last?.parents.length&&old.every(r=>r===last||old.some(n=>n.parents.includes(r.id)));
      const previous=join?old.slice(0,-1):old;
      if(count===1&&join)return [{...last,parents:[]}];
      const needed=count-(join?1:0);
      nodes.push(...previous.slice(0,needed));
      const taken=new Set(old.map(n=>n.id));
      for(let i=nodes.length;i<needed;i++){
        let n=1;while(taken.has('n'+n))n++;
        add(i);nodes[i].id='n'+n;taken.add('n'+n);
        if(nodes.slice(0,-1).some(a=>a.name===nodes[i].name))nodes[i].name+=' '+(i+1);
      }
      if(join){
        const valid=new Set(nodes.map(r=>r.id));
        const remain=last.parents.filter(p=>valid.has(p));
        // Include any new or newly exposed leaves in the retained merge.
        for(const r of nodes)if(!remain.includes(r.id)&&!nodes.some(child=>child.parents.includes(r.id)))remain.push(r.id);
        nodes.push({...last,parents:remain});
      }
      return nodes;
    }
    if(count===1){
      add(0,[],zh?['任務負責人','獨立完成任務，核對限制並交付完整成果。']:['Task owner','Complete the task independently. Check constraints and deliver the finished work.']);
    }else if(mode==='merge'){
      // Large teams summarize in groups so a single role need not ingest 31 full answers.
      const summaries=count>9?Math.ceil((count-1)/7):0;
      const experts=count-1-summaries;
      for(let i=0;i<experts;i++)add(i);
      const leads=[];
      for(let j=0;j<summaries;j++){
        const members=nodes.slice(Math.floor(j*experts/summaries),Math.floor((j+1)*experts/summaries));
        add(experts+j,members.map(n=>n.id),zh?['小組彙整 '+(j+1),'整理本組成果的可行建議、分歧和限制，保留關鍵事實及驗收條件，限 350 字。']:
          ['Group synthesis '+(j+1),'Summarize this group’s recommendations, disagreements and limitations. Preserve key facts and acceptance criteria in under 200 words.']);
        leads.push(nodes.at(-1).id);
      }
      add(count-1,summaries?leads:nodes.map(n=>n.id),final,used[0]);
    }else{
      for(let i=0;i<count;i++){
        const chain=mode==='chain';
        add(i,chain&&i?[nodes.at(-1).id]:[],chain&&i===count-1?final:null);
        if(chain&&i>0&&i<count-1)nodes[i].duty+=zh?' 保留前一步重要內容，更新成可交接的完整版本。':' Retain key prior work and hand off an updated complete draft.';
      }
    }
    return nodes;
  }
  // Distribute only the explicitly selected group. A shared slot does not
  // duplicate a credential or change which outputs a role may receive.
  function allocate(nodes,slots,group='all'){
    if(!Array.isArray(nodes)||!nodes.length||nodes.length>32||
      !Array.isArray(slots)||!slots.length||slots.some(k=>typeof k!=='string'||!/^[A-H]$/.test(k))||
      new Set(slots).size!==slots.length||!['all','first','last'].includes(group))throw Error('invalid_flow');
    const sources=new Set(nodes.flatMap(r=>r.parents));
    let index=0;
    return nodes.map(r=>{
      const include=r.slot!=='IMG'&&(group==='all'||(group==='first'?!r.parents.length:!sources.has(r.id)));
      return {...r,parents:[...r.parents],slot:include?slots[index++%slots.length]:r.slot};
    });
  }
  return {plan,allocate};
})();
if(typeof module!=='undefined')module.exports=Staffing;
