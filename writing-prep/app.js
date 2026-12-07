(() => {
  const app = document.getElementById('app');
  const adminShell = document.getElementById('adminShell');
  const documentApp = document.getElementById('documentApp');
  const storageKey = 'teacherWritingPreparationV2';
  const schoolTopicsKey = 'teacherWritingSchoolTopicsV1';
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const topics = Array.isArray(window.compositionBankTopics) ? window.compositionBankTopics : [];
  const seed = [];
  let records = readRecords();
  let schoolTopics = readSchoolTopics();
  let selectedTopic = null, query = '', sourceFilter = '', currentId = null;
  let pendingExitTarget = '#/list';
  let pendingDeleteId = null;
  document.body.dataset.prototypeVersion='draft-exit-20261203';
  document.body.insertAdjacentHTML('beforeend', '<dialog class="exit-dialog" id="exitDialog" aria-labelledby="exitTitle"><h2 id="exitTitle">保存為草稿？</h2><p>目前的備課進度會保存在列表中，稍後可繼續。</p><div class="exit-actions"><button class="button" type="button" id="keepPreparing">繼續備課</button><button class="button primary" type="button" id="saveAndLeave">保存為草稿並返回</button></div><p class="error" id="exitError" role="alert" hidden></p></dialog>');
  document.body.insertAdjacentHTML('beforeend', '<dialog class="exit-dialog delete-dialog" id="deleteDialog" aria-labelledby="deleteTitle"><h2 id="deleteTitle">刪除寫作備課？</h2><p id="deleteDescription">刪除後，這份備課記錄及寫前指導結果將無法恢復。</p><div class="exit-actions"><button class="button" type="button" id="cancelDelete">取消</button><button class="button danger primary" type="button" id="confirmDelete">刪除</button></div><p class="error" id="deleteError" role="alert" hidden></p></dialog>');
  const exitDialog = document.getElementById('exitDialog');
  const deleteDialog = document.getElementById('deleteDialog');
  function readRecords() {
    try { const saved = JSON.parse(localStorage.getItem(storageKey)); return Array.isArray(saved) ? saved.map(row => row.source === '自行輸入' ? {...row,source:'校本庫'} : row) : [...seed]; }
    catch { return [...seed]; }
  }
  function saveRecords() {
    try { localStorage.setItem(storageKey, JSON.stringify(records)); return true; }
    catch { return false; }
  }
  function schoolTopic(row) { return {id:'SCHOOL-'+row.id, title:row.title || row.topic.slice(0,35), displayTitle:row.topic, requirement:row.topic, library:'校本庫', questionForm:'', writingGenre:'', category:''}; }
  function readSchoolTopics() {
    let saved=[];
    try { const value=JSON.parse(localStorage.getItem(schoolTopicsKey)); if(Array.isArray(value))saved=value.filter(item=>item?.displayTitle && item.library==='校本庫'); } catch {}
    const known=new Set(saved.map(item=>item.displayTitle.trim()));
    for(const row of records){if(row.source==='校本庫' && row.topic && !known.has(row.topic.trim())){saved.push(schoolTopic(row));known.add(row.topic.trim());}}
    return saved;
  }
  function saveSchoolTopics() {try {localStorage.setItem(schoolTopicsKey,JSON.stringify(schoolTopics));return true;}catch{return false;}}
  saveSchoolTopics();
  function now() { return new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeStyle:'short'}).format(new Date()).replace(',',''); }
  function route() { return location.hash || '#/list'; }
  function go(path) { if(location.hash === path) render(); else location.hash = path; }
  function header(title, subtitle='', actions='', backTarget='') { return `<header class="page-head${backTarget?' has-back':''}">${backTarget?`<a class="page-back" href="${backTarget}"><svg class="icon"><use href="#icon-arrow"/></svg>返回列表</a>`:''}<div class="page-head-main"><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>${actions}</header>`; }
  function renderList() {
    currentId = null;
    const visible = records.filter(row => (!query || [row.topic,row.title].join(' ').includes(query)) && (!sourceFilter || row.source===sourceFilter)).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    app.innerHTML = header('寫作備課','查看備課記錄與當次寫前指導結果。','<a class="button primary" href="#/new">＋ 新增寫作備課</a>') +
      `<section class="card"><form class="filters" id="searchForm"><input id="searchInput" type="search" aria-label="搜尋作文題目" placeholder="搜尋作文題目" value="${escapeHtml(query)}"><select id="sourceFilter" aria-label="題目來源"><option value="">全部來源</option><option value="公共庫" ${sourceFilter==='公共庫'?'selected':''}>公共庫</option><option value="校本庫" ${sourceFilter==='校本庫'?'selected':''}>校本庫</option></select><button class="button primary" type="submit">查詢</button><button class="button" id="resetSearch" type="button">重置</button></form><div class="table-wrap"><table><thead><tr><th>作文題目</th><th>題目來源</th><th>最近更新</th><th>狀態</th><th>操作</th></tr></thead><tbody>${visible.length ? visible.map(row=>`<tr><td class="topic-title">${escapeHtml(row.title||row.topic)}</td><td>${escapeHtml(row.source)}</td><td>${escapeHtml(row.updatedAt)}</td><td>${escapeHtml(row.status)}</td><td><div class="row-actions"><a class="button" href="#/${row.status==='已完成'?'result':'compose'}/${encodeURIComponent(row.id)}">${row.status==='已完成'?'查看結果':'繼續備課'}</a><button class="button danger" type="button" data-delete-id="${escapeHtml(row.id)}">刪除</button></div></td></tr>`).join('') : `<tr><td class="empty" colspan="5"><strong>${records.length?'沒有符合條件的備課記錄':'尚無備課記錄'}</strong>${records.length?'請調整搜尋條件。':'點選「新增寫作備課」開始。'}</td></tr>`}</tbody></table></div><div class="count">共 ${visible.length} 項記錄</div></section>`;
    app.querySelector('#searchForm').addEventListener('submit',event=>{event.preventDefault();query=app.querySelector('#searchInput').value.trim();sourceFilter=app.querySelector('#sourceFilter').value;renderList();});
    app.querySelector('#resetSearch').addEventListener('click',()=>{query='';sourceFilter='';renderList();});
    app.querySelectorAll('[data-delete-id]').forEach(button=>button.addEventListener('click',()=>{
      const row=records.find(item=>item.id===button.dataset.deleteId);if(!row)return;
      pendingDeleteId=row.id;
      document.getElementById('deleteDescription').textContent=`確定刪除「${row.title||row.topic}」？刪除後，這份備課記錄及寫前指導結果將無法恢復。`;
      document.getElementById('deleteError').hidden=true;
      deleteDialog.showModal();
    }));
  }
  function renderNew() {
    currentId = null;
    window.renderNewPrep({ app, header, topics:[...topics,...schoolTopics], escapeHtml, onStart: ({topic,title,source,requirement,wordCount,wordUnit,grade,fromBank}) => {
      const row={id:'PREP'+Date.now().toString(36),topic,title,source,requirement,wordCount,wordUnit,grade,updatedAt:now(),status:'草稿',draft:null,result:null};
      records.unshift(row);
      if(!saveRecords()){records.shift();return '未能保存備課草稿，請檢查瀏覽器儲存設定。';}
      if(!fromBank && !schoolTopics.some(item=>item.displayTitle.trim()===topic)){
        schoolTopics.push(schoolTopic(row));
        if(!saveSchoolTopics()){schoolTopics.pop();records.shift();saveRecords();return '未能保存校本庫題目，請檢查瀏覽器儲存設定。';}
      }
      go(`#/compose/${encodeURIComponent(row.id)}`);
      return '';
    }});
  }
  function guideFrame(row,mode) {
    const frame=document.createElement('iframe');frame.className='guide-frame is-pending';frame.id='guideFrame';frame.title=mode==='result'?'作文寫前藍圖':'作文寫前指導五步流程';
    frame.src=`./essay-prewriting-guide/?teacher=1&session=${encodeURIComponent(row.id)}#/`;
    return frame;
  }
  function renderCompose(id) {
    const row=records.find(item=>item.id===id);if(!row){renderMissing();return;}currentId=id;
    if(row.draft?.mode==='manual') {row.previousManual={draft:row.draft,result:row.result};row.draft=null;row.result=null;row.status='草稿';delete row.guideMode;saveRecords();}
    if(row.draft && !row.draft.reading) {row.previousGuide={draft:row.draft,result:row.result};row.draft=null;row.result=null;row.status='草稿';saveRecords();}
    app.innerHTML=header('寫作備課',escapeHtml(row.title),'','#/list')+'<section class="guide-shell card" id="guideHost"><div class="guide-loading">正在載入寫前指導…</div></section>';
    app.querySelector('#guideHost').append(guideFrame(row,'compose'));
  }
  function renderResult(id) {
    const row=records.find(item=>item.id===id);if(!row){renderMissing();return;}if(!row.result){go(`#/compose/${encodeURIComponent(id)}`);return;}currentId=id;
    app.innerHTML=header('作文寫前藍圖',escapeHtml(row.title),'','#/list')+`<div class="detail-meta"><span>題目來源：${escapeHtml(row.source)}</span>${row.grade?`<span>適用年級：${escapeHtml(row.grade)}</span>`:""}${row.wordCount?`<span>字數要求：${escapeHtml(row.wordCount+(row.wordUnit||"字或以上"))}</span>`:""}</div><section class="guide-shell card" id="guideHost"><div class="guide-loading">正在載入作文寫前藍圖…</div></section>`;
    app.querySelector('#guideHost').append(guideFrame(row,'result'));
  }
  function renderMissing(){app.innerHTML=header('找不到這份備課記錄','','','#/list')+'<section class="card">請返回列表重新選擇。</section>';}
  function render(){const [page,id]=route().slice(2).split('/');const doc=page==='flow'||page==='prd';adminShell.hidden=doc;documentApp.hidden=!doc;document.querySelectorAll('.preview-tab').forEach(tab=>{const active=tab.dataset.tab===(doc?page:'backend');tab.classList.toggle('active',active);if(active)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');});document.body.classList.toggle('guide-mode',page==='compose'||page==='result');if(doc){currentId=null;documentApp.innerHTML=window.writingPrepDocs?.[page]||'';if(id)requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}));}else if(page==='new')renderNew();else if(page==='compose')renderCompose(decodeURIComponent(id||''));else if(page==='result')renderResult(decodeURIComponent(id||''));else renderList();if(!doc||!id)window.scrollTo(0,0);}
  function requestExit(target) {
    const row=records.find(item=>item.id===currentId);
    if(!/^#\/(compose|result)\//.test(route())||row?.status==='已完成'){leaveTo(target);return;}
    pendingExitTarget=target||'#/list';
    exitDialog.dataset.exitTarget=pendingExitTarget;
    document.getElementById('exitError').hidden=true;
    exitDialog.showModal();
  }
  function leaveTo(target) {
    const destination=new URL(target,location.href);
    const indexPath=new URL('./index.html',location.href).pathname;
    if(destination.origin===location.origin&&(destination.pathname===location.pathname||destination.pathname===indexPath)){
      history.pushState(null,'',destination.hash||'#/list');
      render();
    }
    else window.location.assign(destination.href);
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if(!link||!currentId||!/^#\/(compose|result)\//.test(route()))return;
    event.preventDefault();
    requestExit(link.href);
  },true);
  document.getElementById('keepPreparing').addEventListener('click',()=>exitDialog.close());
  document.getElementById('cancelDelete').addEventListener('click',()=>deleteDialog.close());
  deleteDialog.addEventListener('close',()=>{pendingDeleteId=null;});
  document.getElementById('confirmDelete').addEventListener('click',()=>{
    const index=records.findIndex(item=>item.id===pendingDeleteId);if(index<0){deleteDialog.close();return;}
    const [removed]=records.splice(index,1);
    if(!saveRecords()){records.splice(index,0,removed);const error=document.getElementById('deleteError');error.hidden=false;error.textContent='刪除失敗，請重試。';return;}
    deleteDialog.close();renderList();
  });
  document.getElementById('saveAndLeave').addEventListener('click',()=>{
    if(!saveRecords()){const error=document.getElementById('exitError');error.hidden=false;error.textContent='草稿保存失敗，請重試。';return;}
    const target=pendingExitTarget||'#/list';
    exitDialog.close();
    leaveTo(target);
  });
  window.addEventListener('message',event=>{
    const frame=document.getElementById('guideFrame');
    if(!frame||event.source!==frame.contentWindow||!currentId)return;
    const row=records.find(item=>item.id===currentId);if(!row)return;
    if(event.data?.type==='teacher-guide-ready'){
      frame.contentWindow.postMessage({type:'teacher-guide-init',topic:row.topic,draft:row.draft||null,result:row.result||null,view:route().startsWith('#/result/')?'result':'compose'},location.origin);
    } else if(event.data?.type==='teacher-guide-display'){
      frame.classList.remove('is-pending');
      app.querySelector('#guideHost .guide-loading')?.remove();
    } else if(event.data?.type==='teacher-guide-unavailable'){
      frame.classList.remove('is-pending');
      app.querySelector('#guideHost').innerHTML='<div class="guide-unavailable"><h2>暫未有此題目的寫前指導</h2><p>請返回列表，選擇其他題目。</p></div>';
    } else if(event.data?.type==='teacher-guide-state'){
      if(event.data.topic!==row.topic||!event.data.draft)return;
      const stage=event.data.draft.stage;
      row.draft=event.data.draft;
      if(stage==='result'||stage==='comic'){
        row.result={topic:row.topic,blueprint:event.data.blueprint||null};
        row.status='已完成';
      } else if(!['result','comic'].includes(event.data.draft.furthest)) {
        row.result=null;
        row.status='草稿';
      }
      row.updatedAt=now();
      saveRecords();
    } else if(event.data?.type==='teacher-guide-exit'||event.data?.type==='teacher-guide-close')requestExit(new URL('./index.html#/list',location.href).href);
  });
  document.getElementById('toggleMenu').addEventListener('click',event=>{document.body.classList.toggle('collapsed');event.currentTarget.setAttribute('aria-expanded',String(!document.body.classList.contains('collapsed')));});
  window.addEventListener('hashchange',render);if(!location.hash)location.hash='#/list';else render();
})();
