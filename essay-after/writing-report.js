// 学生作文报告：按任务配置展示写前指导、作文批改与写后指导入口。
const reportText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const writingRevisionParagraphs=text=>text.split(/\r?\n[\t ]*\r?\n/);
const writingRevisionWordCount=text=>Array.from(text.replace(/\s/gu,'')).length;
const reportPercent=(score,max)=>Math.round(score/max*100);
const reportSectionLabels={guidance:'寫前指導',grading:'作文批改报告',post:'寫後指導'};
const reportGenreLabel=value=>['記敍文','記敘文','記敘抒情','记叙文'].includes(value)?'記敍抒情':['議論文','议论文'].includes(value)?'論說文':value;
// 寫後結果以最終保存的全文及逐條記錄為準。
// 省略號引文使用實際原文錨點。修改後優先用保存的句子定位。
function reportAnnotations(essay, revision) {
 const original = window.PostGuidanceStore?.notes() || [];
 const text = revision?.previewText || essay.paragraphs.join('\n\n');
 return (revision?.notes || essay.notes).map((note,index)=>{
  const source = note.anchor || original.find(entry=>entry.index===index)?.anchor || note.quote;
  const quote = revision?.decisions[index]?.text || source;
  const clause = quote.split(/[，。；]/).find(part=>part.length>=6 && text.includes(part));
  const anchor = text.includes(quote) ? quote : clause;
  return {...note,quote,anchor,status:note.good?'praise':'correction'};
 });
}
function postGuidanceEssayMarkup(paragraphs,decisions){
 const placed = new Set();
 return paragraphs.map(paragraph=>{
  const anchors=[];
  decisions.forEach((item,index)=>{
   if(placed.has(index))return;
   const shown=item.status==='modified'?item.revised:item.anchor;
   const start=shown?paragraph.indexOf(shown):-1;
   if(start<0)return;
   anchors.push({item,index,start,end:start+shown.length});
   placed.add(index);
  });
  anchors.sort((a,b)=>a.start-b.start||a.end-b.end);
  let position=0,content='';
  for(let i=0;i<anchors.length;i++){
   const {item,index,start,end}=anchors[i];
   // 同一句兼有賞析和建議時各保留一個可點選的定位點。
   const next=anchors[i+1];
   const stop=next && next.start>start ? Math.min(end,next.start) : end;
   const from=Math.max(position,start);
   content+=reportText(paragraph.slice(position,from));
   const label=['modified','ignored'].includes(item.status)?(item.status==='modified'?'已修改':'已忽略'):item.good?'佳句賞析':'優化建議';
   content+=`<span role="button" tabindex="0" class="writing-report-post-mark ${item.status}" data-post-mark="${index}" aria-label="第 ${index+1} 條意見，${label}">${reportText(paragraph.slice(from,stop))}<sup>${index+1}</sup></span>`;
   position=Math.max(position,stop);
  }
  return `<p>${content+reportText(paragraph.slice(position))}</p>`;
 }).join('');
}
function writingPostTabsMarkup(selected='revision'){
 return `<nav class="writing-report-post-tabs" role="group" aria-label="寫後指導內容">${[
  ['revision','修改後文章'],['regrading','作文批改报告（二次批改）']
 ].map(([key,label])=>`<button type="button" data-post-tab="${key}" aria-pressed="${selected===key}">${label}</button>`).join('')}</nav>`;
}
function postGuidanceMarkup(result){
 const store=window.PostGuidanceStore;
 const saved=result.compactStudent?store?.load(result.id):result.postRevision;
 if(!saved?.saved||!saved.previewText?.trim()){
  return '<div class="writing-report-guidance-empty writing-report-post-empty"><h3>寫後指導尚未完成</h3><p>學生保存修改稿後，便可在此查看全文和逐條修改記錄。</p><button type="button" data-post-open-grading>查看作文批改報告</button></div>';
 }
 const forStudent=Boolean(result.compactStudent);
 const decisions=(saved.notes||store.notes()).flatMap(note=>{
  const decision=saved.decisions[note.index];
  if(!['modified','ignored'].includes(decision?.status))return [];
  return [{...note,status:decision.status,revised:decision.text||''}];
 });
 const changed=decisions.filter(item=>item.status==='modified').length;
 const notes=decisions.map((item,index)=>{
  const modified=item.status==='modified';
  const dispositionLabel=modified?(forStudent?'我的修改':'修改後內容'):(forStudent?'我的選擇':'處理結果');
  const disposition=modified?item.revised:(forStudent?'我略過了這條建議。':'已忽略這條建議。');
  return `<button type="button" class="writing-report-post-note" data-post-select="${index}" aria-pressed="false"><span class="writing-report-post-note-head"><span class="writing-report-post-number">${String(index+1).padStart(2,'0')}</span><span class="writing-report-post-note-type">優化建議</span><span class="writing-report-post-note-category">${reportText(item.category)}</span><span class="writing-report-post-status ${item.status}">${modified?'已修改':'已忽略'}</span></span><span class="writing-report-post-note-body"><span class="writing-report-post-quote"><b>原文</b>${reportText(item.anchor)}</span><span><b>批改建議</b>${reportText(item.comment)}</span><span><b>${dispositionLabel}</b>${reportText(disposition)}</span></span></button>`;
 }).join('');
 const title=forStudent?'我的修改記錄':'批改建議與修改記錄';
 return `<div class="writing-report-post-workspace"><svg class="writing-report-post-links" aria-hidden="true"></svg><section class="writing-report-post-essay" aria-label="修改後文章"><div class="writing-report-post-heading"><div><h3>修改後文章</h3>${forStudent?'':'<p>學生保存的全文</p>'}</div><span>已修改 ${changed} 條 · 已忽略 ${decisions.length-changed} 條</span></div><div class="writing-report-post-essay-text">${postGuidanceEssayMarkup(writingRevisionParagraphs(saved.previewText),decisions)}</div><footer class="writing-report-post-legend"><span><i class="modified"></i>已修改片段</span><span><i class="ignored"></i>保留原文</span></footer></section><aside class="writing-report-post-review" aria-label="${title}"><div class="writing-report-post-heading"><div><h3>${title}</h3>${forStudent?'':`<p>共 ${decisions.length} 條建議；點選卡片可查看對應片段。</p>`}</div></div><div class="writing-report-post-notes">${notes}</div></aside></div>`;
}
const reportGuidanceSteps=result=>[
 {title:'審題立意',label:reportGenreLabel(result.genre)||'命題作文',body:[result.stance,result.keywords,result.thesis].filter(Boolean)},
 {title:'選材構思',label:'核心材料',body:result.materials||[]},
 {title:'結構表達',label:'文章結構',body:result.outline||[]},
 {title:'完整指導',label:'表達策略與下一步',body:[...(result.techniques||[]),'完成修改後，再次核對題意、事例詳略與結尾回扣。']}
];
function reportNoteMarkup(note,index){
 const kind=note.good?'praise':'correction';
 return `<article class="writing-report-note ${kind}" data-note-card="${index}"><button type="button" data-report-note="${index}"><span class="writing-report-note-number">${index+1}</span><span><b>${reportText(note.category)}</b><small>${note.unlocated?'暫無對應位置':'原文批註'}</small></span></button><p>${reportText(note.comment)}</p><blockquote>「${reportText(note.quote)}」</blockquote></article>`;
}
// 原稿有跨行、重疊批註。每條取一行作為引線起點，另補兩條跨段建議的起句。
function reportImageAnchors(page, pageIndex, essay) {
 const anchors = new Map();
 for (const mark of page.marks) {
  const match = /^annotation-(\d+)$/.exec(mark.anchor);
  if (!match) continue;
  const index = Number(match[1]);
  if (!anchors.has(index)) anchors.set(index, mark.style);
 }
 if (pageIndex === 0 && typeof essayData !== 'undefined' && essay === essayData) {
  anchors.set(0, 'left:30%;top:26%;width:38.8%;height:4.3%');
  anchors.set(1, 'left:11%;top:30.4%;width:79%;height:4.3%');
  anchors.set(6, 'left:18%;top:57.6%;width:69%;height:4.2%');
  anchors.set(7, 'left:18%;top:85.5%;width:44%;height:4.2%');
 }
 return [...anchors].map(([index,style])=>`<button type="button" class="report-image-anchor ${essay.notes[index]?.good?'praise':'correction'}" data-post-mark="${index}" style="${reportText(style)}" aria-label="查看批註 ${index+1}"><span>${index+1}</span></button>`).join('');
}
function reportPageMarkup(page,pageIndex,essay,gradingOnly){
 const marks=page.marks.map(mark=>{
  const noteIndex=Number(String(mark.anchor||'').split('-')[1]);
  if(!Number.isFinite(noteIndex))return '';
  const type=mark.className.includes('highlight')?'praise':'correction';
  return `<button type="button" class="writing-report-mark ${type}" data-report-note="${noteIndex}" style="${reportText(mark.style)}" aria-label="查看批註 ${noteIndex+1}">${noteIndex+1}</button>`;
 }).join('');
 const typos=(page.typos??[]).map(typo=>`<span class="writing-report-typo" role="img" aria-label="${reportText(typo.label)}" title="${reportText(typo.label)}" style="${reportText(typo.style)}"></span>`).join('');
 const src=page.src??`report-assets/lin-junxi-${pageIndex+1}.jpg`;
 return `<article class="writing-report-page"><div class="writing-report-page-meta"><span>第 ${pageIndex+1} 頁 / 共 ${essay.pages.length} 頁</span><span>${reportText(page.name||essay.student)}</span></div><div class="writing-report-image-wrap">${src?`<img src="${reportText(src)}" alt="${reportText(essay.student)}作文原稿第${pageIndex+1}頁">`:''}${typos}${gradingOnly?marks:reportImageAnchors(page,pageIndex,essay)}</div></article>`;
}
function guidanceCardsMarkup(result){
 return '<div class="writing-report-guidance-blueprint-frame"><img class="writing-report-guidance-blueprint" src="report-assets/作文寫前藍圖.png" alt="作文寫前藍圖"><span class="writing-report-blueprint-label-mask mask-analysis" aria-hidden="true"></span><span class="writing-report-blueprint-label-mask mask-thesis" aria-hidden="true"></span><span class="writing-report-blueprint-label-mask mask-materials" aria-hidden="true"></span><span class="writing-report-blueprint-label-mask mask-structure" aria-hidden="true"></span></div>';
}
function writingReportMarkup(result,initialSection,essay,scores,gradingOnly){
 const activeSection=['guidance','grading','post'].includes(initialSection)?initialSection:'grading';
 const overall=gradingOnly?scores.overall:scores.overall.replace(/\d+\s*$/,'').trim();
 const total=scores.dimensions.reduce((sum,item)=>sum+item.score,0);
 const scoreRows=scores.dimensions.map(item=>`<article class="writing-report-score-row"><div class="writing-report-score-heading"><b>${reportText(item.label)}</b><span><strong>${item.score}</strong> / ${item.max}</span><button type="button" data-report-score="${scores.dimensions.indexOf(item)}" aria-expanded="false" aria-label="${reportText(item.label)}評語">⌄</button></div><div class="writing-report-score-track"><i style="width:${reportPercent(item.score,item.max)}%"></i></div><p hidden>${reportText(item.comment)}</p></article>`).join('');
 const activeClass=name=>activeSection===name?'active':'';
 const hidden=name=>activeSection===name?'':' hidden';
 return `<div class="writing-report-shell"><header class="writing-report-header"><div class="writing-report-heading-main"><a class="writing-report-back" href="#/backend/tasks/${encodeURIComponent(result.taskId||'T001')}?section=students" aria-label="返回學生答題情況" title="返回學生答題情況">←</a><div><h2>學習作文報告</h2><p><span>命題作文</span>《${reportText(result.topicTitle||essay.essayTitle)}》</p></div></div><div class="writing-report-header-actions"><span>提交編號：${reportText(result.id)}</span><button type="button" class="admin-button" hidden data-report-print>打印報告</button></div></header><nav class="writing-report-section-tabs" role="tablist" aria-label="學習作文報告內容"><button type="button" class="${activeClass('guidance')}" data-report-section="guidance" role="tab" aria-selected="${activeSection==='guidance'}">${reportSectionLabels.guidance}</button><button type="button" class="${activeClass('grading')}" data-report-section="grading" role="tab" aria-selected="${activeSection==='grading'}">${reportSectionLabels.grading}</button><button type="button" class="${activeClass('post')}" data-report-section="post" role="tab" aria-selected="${activeSection==='post'}">${reportSectionLabels.post}</button></nav><section class="writing-report-section-pane writing-report-guidance-view" data-report-section-pane="guidance"${hidden('guidance')}>${result.guidanceEnabled?guidanceCardsMarkup(result):'<div class="writing-report-guidance-empty">此任務未開啟寫前指導，暫無寫前指導內容。</div>'}</section><section class="writing-report-section-pane" data-report-section-pane="grading"${hidden('grading')}><div class="writing-report-workspace"><section class="writing-report-original"><div class="writing-report-toolbar"><div class="writing-report-segmented" role="tablist" aria-label="作文版本"><button type="button" role="tab" aria-selected="true" class="selected" data-report-view="image">▧ 圖片</button><button type="button" role="tab" aria-selected="false" data-report-view="text">▤ 文字</button></div>${essay.wordCount!=null || essay.typoCount!=null ? `<div class="writing-report-counts" data-report-counts>${essay.wordCount!=null?`總字數 <b>${reportText(essay.wordCount)}</b> 字`:''}${essay.wordCount!=null && essay.typoCount!=null?' <i>｜</i> ':''}${essay.typoCount!=null?`疑似錯別字 <strong>${reportText(essay.typoCount)}</strong> 字`:''}</div>`:''}</div><div class="writing-report-pages" data-report-pages>${(essay.pages.length ? essay.pages.map((page,index)=>reportPageMarkup(page,index,essay,gradingOnly)).join('') : '<p class="writing-report-empty">暫無原稿</p>')}</div><article class="writing-report-text" hidden data-report-text>${(essay.paragraphs.length ? essay.paragraphs.map(p=>`<p>${reportText(p)}</p>`).join('') : '<p class="writing-report-empty">暫無作文文字</p>')}</article><footer class="writing-report-legend"><span>ⓘ 點擊原文標記可查看批註</span><span><i class="legend-praise"></i>佳句賞析 <i class="legend-correction"></i>優化建議${essay.pages.some(page=>page.typos?.length)?' <i class="legend-typo"></i>疑似錯別字':''}</span></footer></section><aside class="writing-report-review"><div class="writing-report-review-tabs" role="tablist" aria-label="作文批改報告內容"><button type="button" class="active" data-report-pane="score" role="tab" aria-selected="true">評分與評語</button><button type="button" data-report-pane="notes" role="tab" aria-selected="false">批改信息</button></div><section class="writing-report-score-pane" data-report-score-pane><div class="writing-report-summary"><div class="writing-report-summary-copy"><h3>總評</h3><p class="writing-report-overall">${reportText(overall)}</p></div><div class="writing-report-total" aria-label="作文總評 ${total} 分"><div><strong>${total}</strong><small>/100</small></div><b>等級：5</b></div></div><div class="writing-report-score-list">${scoreRows}</div><section class="writing-report-insights"><h3>整體優點</h3><ul>${scores.strengths.map(item=>`<li>${reportText(item)}</li>`).join('')}</ul></section><section class="writing-report-insights"><h3>整體改善建議</h3><ol>${scores.suggestions.map(item=>`<li>${reportText(item)}</li>`).join('')}</ol></section></section><section class="writing-report-notes-pane" data-report-notes-pane hidden><p class="writing-report-note-count">${essay.notes.length ? `共 ${essay.notes.length} 條批改 · 原文與評語雙向聯動` : '暫無批註'}</p>${essay.notes.map(reportNoteMarkup).join('')}</section></aside></div></section><section class="writing-report-section-pane writing-report-post-view" data-report-section-pane="post"${hidden('post')}>${gradingOnly?'':result.postRevision?`${writingPostTabsMarkup()}<div data-post-revision>${postGuidanceMarkup(result)}</div><div data-post-regrading hidden></div>`:postGuidanceMarkup(result)}</section></div>`;
}
function renderWritingReport(student,result,initialSection='guidance',options={}){
 const panel=options.panel??document.getElementById('studentWritingReport');
 const gradingOnly=Boolean(options.panel);
 const readOnly=Boolean(options.readOnly);
 if(!panel||!student||!result)return;
 panel._postLinkCleanup?.();
 const essay=options.essay??essayData;
 const scores=options.scores??scoreSource;
 const requestedSection=['guidance','grading','post'].includes(initialSection)?initialSection:'grading';
 const activeSection=requestedSection==='post'&&!result.postGuidanceEnabled||requestedSection==='guidance'&&!result.guidanceEnabled?'grading':requestedSection;
 panel.innerHTML=writingReportMarkup(result,activeSection,essay,scores,gradingOnly);
 if(gradingOnly){
  panel.querySelector('.writing-report-section-tabs').remove();
  panel.querySelector('.writing-report-header h2').textContent='作文批改報告';
  if(!essay.pages.some(page=>page.marks.length))panel.querySelector('.writing-report-legend').remove();
  panel.querySelectorAll('.writing-report-insights').forEach(section=>{if(!section.querySelector('li'))section.remove();});
 }
 if(!result.guidanceEnabled){
  panel.querySelector('[data-report-section="guidance"]')?.remove();
  panel.querySelector('[data-report-section-pane="guidance"]')?.remove();
 }
 if(!result.postGuidanceEnabled){
  panel.querySelector('[data-report-section="post"]')?.remove();
  panel.querySelector('[data-report-section-pane="post"]')?.remove();
 }
 const scoreKey=`writingReportScore:${result.taskId||'T001'}:${student.id||result.id}`;
 const defaultScore={scores:scores.dimensions.map(item=>item.score),overall:gradingOnly?scores.overall:scores.overall.replace(/\d+\s*$/,'').trim()};
 let savedScore=defaultScore;
 if(!gradingOnly)try{const stored=JSON.parse(localStorage.getItem(scoreKey));if(Array.isArray(stored?.scores)&&stored.scores.length===scores.dimensions.length&&stored.scores.every((value,index)=>Number.isFinite(value)&&value>=0&&value<=scores.dimensions[index].max)&&typeof stored.overall==='string')savedScore=stored;}catch(error){}
 let scoreDraft={scores:[...savedScore.scores],overall:savedScore.overall},scoreMode='overall',scoreDirty=false;
 const gradeNames=['未達品第','下下','下中','下上','中下','中中（下）','中中（上）','中上','上下','上中','上上'];
 const gradeName=score=>gradeNames[Math.max(0,Math.min(10,Math.round(score/10)))];
 const totalScore=()=>Math.round(scoreDraft.scores.reduce((sum,value)=>sum+value,0)*10)/10;
 const headerActions=panel.querySelector('.writing-report-header-actions');
 headerActions.innerHTML=`<span class="writing-report-current-student">${reportText(student.name)}</span><button type="button" class="writing-report-student-nav" data-report-nav="${reportText(result.prevHref||'')}" ${result.prevHref?'':'disabled'}>‹ 上一位</button><button type="button" class="writing-report-student-nav" data-report-nav="${reportText(result.nextHref||'')}" ${result.nextHref?'':'disabled'}>下一位 ›</button><button type="button" class="writing-report-save" data-report-save>確認修改</button><span class="writing-report-save-status" role="status" hidden></span>`;
 const syncSectionActions=section=>{panel.querySelector('[data-report-save]').hidden=readOnly||section==='post';};
 if(readOnly)headerActions.querySelectorAll('[data-report-nav]').forEach(button=>button.remove());
 syncSectionActions(activeSection);
 const reviewTabs=panel.querySelector('.writing-report-review-tabs');
 if(!gradingOnly)reviewTabs.insertAdjacentHTML('beforeend','<div class="writing-report-score-modes" role="group" aria-label="評分方式"><button type="button" data-report-score-mode="overall" aria-pressed="true">整體評分</button><button type="button" data-report-score-mode="grade" aria-pressed="false">品第評分</button></div>');
 const scoreRows=[...panel.querySelectorAll('.writing-report-score-row')];
 scoreRows.forEach((row,index)=>{row.querySelector('.writing-report-score-heading>span').innerHTML=`<input type="number" data-report-score-input="${index}" aria-label="${reportText(scores.dimensions[index].label)}分數" ${readOnly?"readonly":gradingOnly?"required":""}><small data-report-score-limit></small><span class="writing-report-dimension-grade" data-report-dimension-grade></span>`;});
 const overallParagraph=panel.querySelector('.writing-report-overall');overallParagraph.textContent=scoreDraft.overall||(gradingOnly?'暫無總評':'');
 const overallEditor=document.createElement('textarea');overallEditor.className='writing-report-overall-editor';overallEditor.setAttribute('aria-label','編輯總評');overallEditor.hidden=true;overallParagraph.after(overallEditor);
 const overallEdit=document.createElement('button');overallEdit.type='button';overallEdit.className='writing-report-overall-edit';overallEdit.setAttribute('aria-label','編輯總評');overallEdit.textContent='✎';if(!readOnly)overallParagraph.after(overallEdit);
 const markDirty=()=>{scoreDirty=true;const status=panel.querySelector('.writing-report-save-status');status.hidden=false;status.textContent='尚未保存';};
 const syncScoreView=()=>{
  panel.querySelectorAll('[data-report-score-mode]').forEach(button=>{const active=button.dataset.reportScoreMode===scoreMode;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});
  scoreRows.forEach((row,index)=>{const dimension=scores.dimensions[index],input=row.querySelector('[data-report-score-input]'),grade=scoreMode==='grade',value=grade?Math.round(scoreDraft.scores[index]/dimension.max*10):scoreDraft.scores[index];input.max=String(grade?10:dimension.max);input.min='0';input.step=grade?'1':'0.1';input.value=String(value);row.querySelector('[data-report-score-limit]').textContent=`/${grade?10:dimension.max}`;row.querySelector('[data-report-dimension-grade]').textContent=grade?gradeNames[value]:'';row.querySelector('.writing-report-score-track i').style.width=`${scoreDraft.scores[index]/dimension.max*100}%`;});
  const total=totalScore(),badge=panel.querySelector('.writing-report-total');badge.querySelector('strong').textContent=String(total);badge.querySelector('b').textContent=`品第：${gradeName(total)}`;badge.setAttribute('aria-label',`作文總評 ${total} 分，${gradeName(total)}`);
 };
 syncScoreView();
 panel.querySelectorAll('[data-report-score-mode]').forEach(button=>button.addEventListener('click',()=>{if(button.dataset.reportScoreMode===scoreMode)return;const invalid=panel.querySelector('[data-report-score-input]:invalid');if(invalid){invalid.focus();return;}scoreMode=button.dataset.reportScoreMode;syncScoreView();}));
 panel.querySelectorAll('[data-report-score-input]').forEach(input=>input.addEventListener('input',()=>{const index=Number(input.dataset.reportScoreInput),value=Number(input.value),dimension=scores.dimensions[index];if(input.value===''||!input.checkValidity()||!Number.isFinite(value))return;scoreDraft.scores[index]=scoreMode==='grade'?value*dimension.max/10:value;markDirty();const total=totalScore(),badge=panel.querySelector('.writing-report-total');badge.querySelector('strong').textContent=String(total);badge.querySelector('b').textContent=`品第：${gradeName(total)}`;badge.setAttribute('aria-label',`作文總評 ${total} 分，${gradeName(total)}`);input.closest('.writing-report-score-row').querySelector('.writing-report-score-track i').style.width=`${scoreDraft.scores[index]/dimension.max*100}%`;input.closest('.writing-report-score-row').querySelector('[data-report-dimension-grade]').textContent=scoreMode==='grade'?gradeNames[value]:'';}));
 overallEdit.addEventListener('click',()=>{overallEditor.value=scoreDraft.overall;overallParagraph.hidden=true;overallEdit.hidden=true;overallEditor.hidden=false;overallEditor.focus();});
 overallEditor.addEventListener('input',()=>{scoreDraft.overall=overallEditor.value;markDirty();});
 panel.querySelector('[data-report-save]').addEventListener('click',()=>{const invalid=panel.querySelector('[data-report-score-input]:invalid');if(invalid){invalid.focus();return;}if(!gradingOnly&&!scoreDraft.overall.trim()){overallEditor.hidden=false;overallEditor.focus();return;}try{if(gradingOnly)options.onSave?.(scoreDraft);else localStorage.setItem(scoreKey,JSON.stringify(scoreDraft));savedScore={scores:[...scoreDraft.scores],overall:scoreDraft.overall};scoreDirty=false;overallParagraph.textContent=scoreDraft.overall||(gradingOnly?'暫無總評':'');overallParagraph.hidden=false;overallEdit.hidden=false;overallEditor.hidden=true;const status=panel.querySelector('.writing-report-save-status');status.hidden=false;status.textContent='修改已保存';}catch(error){const status=panel.querySelector('.writing-report-save-status');status.hidden=false;status.textContent='保存失敗，請重試';}});
 panel.querySelectorAll('[data-report-nav]').forEach(button=>button.addEventListener('click',()=>{const href=button.dataset.reportNav;if(!href)return;if(scoreDirty&&!window.confirm('修改尚未保存，確定放棄並切換學生？'))return;if(gradingOnly)options.onNavigate?.(href);else location.hash=href;}));
 if(!gradingOnly)document.querySelector('.admin-title')?.setAttribute('hidden','');
 const breadcrumb=gradingOnly?null:document.getElementById('writingBreadcrumb');
 if(breadcrumb){breadcrumb.hidden=false;breadcrumb.innerHTML=`<span>任務管理</span><span aria-hidden="true">/</span><a href="#/backend/tasks/${encodeURIComponent(result.taskId||'T001')}">學生答題情況</a><span aria-hidden="true">/</span><span aria-current="page">學習作文報告</span>`;}
 const back=panel.querySelector('.writing-report-back');
 if(gradingOnly){
  back.href='#';
  back.setAttribute('aria-label',options.backLabel);
  back.title=options.backLabel;
 }
 back.addEventListener('click',event=>{
  if(gradingOnly)event.preventDefault();
  if(scoreDirty&&!window.confirm(gradingOnly?'修改尚未保存，確定放棄並返回？':'修改尚未保存，確定放棄並返回任務詳情？')){
   event.preventDefault();
   return;
  }
  if(gradingOnly)options.onBack?.();
 });
 const gradingPane=panel.querySelector('[data-report-section-pane="grading"]');
 if(gradingPane){
  gradingPane.querySelector('.writing-report-legend span')?.replaceChildren(document.createTextNode('点选原文标记可查看批注'));
 }
 const cleanupRevision=window.bindStudentScorePost?.(panel);
 const postTabs=[...panel.querySelectorAll('[data-post-tab]')];
 const gradingWorkspace=gradingPane?.querySelector('.writing-report-workspace');
 const regradingPane=panel.querySelector('[data-post-regrading]');
 const gradeNotes=panel.querySelector('[data-report-notes-pane]');
 let cleanupGrading;
 const pages=gradingWorkspace.querySelector('[data-report-pages]');
 const textView=gradingWorkspace.querySelector('[data-report-text]');
 if(!gradingOnly){
  gradingWorkspace.insertAdjacentHTML('afterbegin','<svg class="writing-report-post-links" aria-hidden="true"></svg>');
  const initial=document.createElement('div');
  initial.className='initial-notes';
  initial.append(...gradeNotes.childNodes);
  gradeNotes.append(initial);
  initial.querySelectorAll('[data-note-card]').forEach(card=>{
   card.dataset.postSelect=card.dataset.noteCard;
   card.querySelector('small').textContent='原文批註';
  });
  if(essay.paragraphs.length)textView.innerHTML=postGuidanceEssayMarkup(essay.paragraphs,reportAnnotations(essay));
 }
 function syncGradingLinks(){
  if(gradingOnly)return;
  cleanupGrading?.();
  gradingWorkspace.querySelector('.writing-report-post-links').replaceChildren();
  const secondary=gradingWorkspace.parentElement===regradingPane;
  if(gradeNotes.hidden || (!secondary && gradingPane.hidden))return;
  const left=secondary?gradingWorkspace.querySelector('.writing-report-regrading-copy'):pages.hidden?textView:pages;
  const cards=gradeNotes.querySelector(secondary?'.regrading-notes':'.initial-notes');
  cleanupGrading=window.bindReportLinks(gradingWorkspace,left,gradeNotes,cards);
 }
 gradingWorkspace.addEventListener('click',event=>{
  if(!gradingOnly && gradeNotes.hidden && event.target.closest('[data-post-mark]')){
   panel.querySelector('[data-report-pane="notes"]').click();
  }
 },true);
 if(regradingPane){
  const finalText=result.postRevision.previewText;
  const annotations=reportAnnotations(essay,result.postRevision);
  const paragraphs=writingRevisionParagraphs(finalText);
  gradingWorkspace.querySelector('.writing-report-original').insertAdjacentHTML('beforeend',
   `<article class="writing-report-text writing-report-regrading-copy" aria-label="修改後文章"><header class="writing-report-regrading-heading"><h3>修改後文章</h3><span>總字數 <b>${writingRevisionWordCount(finalText)}</b> 字</span></header>${postGuidanceEssayMarkup(paragraphs,annotations)}</article>`);
  gradeNotes.insertAdjacentHTML('beforeend',`<div class="regrading-notes"><p class="writing-report-note-count">共 ${annotations.length} 條批改 · 點選卡片查看修改稿片段</p>${annotations.map((note,index)=>
   `<button type="button" class="writing-report-post-note ${note.good?'praise':'correction'}" data-post-select="${index}" aria-pressed="false"><span class="writing-report-post-note-head"><span class="writing-report-post-number">${String(index+1).padStart(2,'0')}</span><span class="writing-report-post-note-type">${note.good?'佳句賞析':'優化建議'}</span><span class="writing-report-post-note-category">${reportText(note.category)}</span></span><span class="writing-report-post-note-body"><span class="writing-report-post-quote">${reportText(note.quote)}</span><span>${reportText(note.comment)}</span></span></button>`).join('')}</div>`);
 }
 panel._postLinkCleanup=()=>{cleanupRevision?.();cleanupGrading?.();};
 let postTab=new URLSearchParams(location.hash.split('?')[1]).get('postTab')==='regrading'?'regrading':'revision';
 function syncPostTab(section){
  if(!regradingPane)return syncGradingLinks();
  const secondary=section==='post'&&postTab==='regrading';
  postTabs.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.postTab===postTab)));
  panel.querySelector('[data-post-revision]').hidden=secondary;
  regradingPane.hidden=!secondary;
  const target=secondary?regradingPane:gradingPane;
  if(gradingWorkspace.parentElement!==target){
   target.append(gradingWorkspace);
   gradeNotes.scrollTop=0;
  }
  scoreRows.forEach(row=>{row.querySelector('input').readOnly=secondary||readOnly;});
  overallParagraph.hidden=!secondary&&!overallEditor.hidden&&overallEdit.hidden;
  if(secondary){overallEditor.hidden=true;overallEdit.hidden=true;}
  else if(overallEditor.hidden)overallEdit.hidden=readOnly;
  syncGradingLinks();
 }
 function setSectionLocation(section){
  const [route,search]=location.hash.split('?');
  const params=new URLSearchParams(search);
  params.set('tab',section);
  if(section==='post'&&postTab==='regrading')params.set('postTab',postTab);
  else params.delete('postTab');
  history.replaceState(history.state,'',`${route}?${params}`);
  panel.querySelectorAll('[data-report-nav]').forEach(nav=>{
   if(!nav.dataset.reportNav)return;
   const [target,query]=nav.dataset.reportNav.split('?');
   const navParams=new URLSearchParams(query);
   navParams.set('tab',section);
   if(section==='post'&&postTab==='regrading')navParams.set('postTab',postTab);
   else navParams.delete('postTab');
   nav.dataset.reportNav=`${target}?${navParams}`;
  });
 }
 postTabs.forEach(button=>button.addEventListener('click',()=>{
  postTab=button.dataset.postTab;
  syncPostTab('post');
  setSectionLocation('post');

 }));
 syncPostTab(activeSection);
 if(!gradingOnly&&activeSection==='post')setSectionLocation(activeSection);
 panel.querySelector('[data-post-open-grading]')?.addEventListener('click',()=>{
  const gradingTab=panel.querySelector('[data-report-section="grading"]');
  gradingTab?.click();
  gradingTab?.focus();
 });
 panel.querySelector('[data-report-print]')?.addEventListener('click',()=>window.print());
 panel.querySelectorAll('[data-report-section]').forEach(button=>button.addEventListener('click',()=>{
  const section=button.dataset.reportSection;
  panel.querySelectorAll('[data-report-section]').forEach(item=>{const selected=item===button;item.classList.toggle('active',selected);item.setAttribute('aria-selected',String(selected));});
  panel.querySelectorAll('[data-report-section-pane]').forEach(item=>{item.hidden=item.dataset.reportSectionPane!==section;});
  syncSectionActions(section);
  syncPostTab(section);
  setSectionLocation(section);

 }));
 panel.querySelectorAll('[data-report-view]').forEach(button=>button.addEventListener('click',()=>{
  const image=button.dataset.reportView==='image';
  panel.querySelectorAll('[data-report-view]').forEach(item=>{const selected=item===button;item.classList.toggle('selected',selected);item.setAttribute('aria-selected',String(selected));});
  panel.querySelector('[data-report-pages]').hidden=!image;
  panel.querySelector('[data-report-text]').hidden=image;
  syncGradingLinks();
 }));
 if(gradingOnly && !essay.pages.length && essay.paragraphs.length)panel.querySelector('[data-report-view="text"]').click();
 panel.querySelectorAll('[data-report-pane]').forEach(button=>button.addEventListener('click',()=>{
  const score=button.dataset.reportPane==='score';
  panel.querySelectorAll('[data-report-pane]').forEach(item=>{const selected=item===button;item.classList.toggle('active',selected);item.setAttribute('aria-selected',String(selected));});
  panel.querySelector('[data-report-score-pane]').hidden=!score;
  panel.querySelector('[data-report-notes-pane]').hidden=score;
  const scoreModes=panel.querySelector('.writing-report-score-modes');
  if(scoreModes)scoreModes.hidden=!score;
  syncGradingLinks();
 }));
 panel.querySelectorAll('[data-report-note]').forEach(button=>button.addEventListener('click',()=>{
  if(!gradingOnly)return;
  const index=button.dataset.reportNote;
  panel.querySelectorAll('[data-note-card]').forEach(card=>card.classList.toggle('is-active',card.dataset.noteCard===index));
  const card=panel.querySelector(`[data-note-card="${index}"]`);
  if(gradingOnly && button.classList.contains('writing-report-mark')){
   panel.querySelector('[data-report-pane="notes"]').click();
  }
  const mark=panel.querySelector(`.writing-report-mark[data-report-note="${index}"]`);
  if(gradingOnly && !button.classList.contains('writing-report-mark') && mark){
   panel.querySelector('[data-report-view="image"]').click();
   mark.scrollIntoView({block:'nearest'});
  }else card?.scrollIntoView({block:'nearest'});
 }));
 panel.querySelectorAll('[data-report-score]').forEach(button=>button.addEventListener('click',()=>{
  const row=button.closest('.writing-report-score-row'),comment=row.querySelector('p'),expanded=button.getAttribute('aria-expanded')==='true';
  button.setAttribute('aria-expanded',String(!expanded));button.textContent=expanded?'⌄':'⌃';comment.hidden=expanded;
 }));
 return ()=>{panel._postLinkCleanup?.();panel.replaceChildren();};
}

// The standalone preview mounts the same teacher report with its current submission.
window.mountWritingReport=renderWritingReport;
