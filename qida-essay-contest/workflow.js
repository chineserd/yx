// 同一活動的期次、投稿、評審與賽果在這裏保持聯動。
const originalEntriesView = renderEntries;
const originalJudgingView = renderJudging;
labels.periods = '活動期次';
labels.entries = '參賽管理';
labels.report = '作文報告';
labels.judging = '評審管理';
labels.results = '賽果發佈';
state.reportTab = 'comments';
state.periods.forEach(function (p) {
  p.title = '啟答・雙月DSE寫作摘星計劃';
  if (p.name === '2027 年 1 月期') p.name = '2027 年 1–2 月期';
  p.stage = p.stage || (p.published ? state.stage : 'planning');
  p.winners = p.winners || [];
  p.reviewed = p.reviewed || [];
});
state.stage = period().stage;
state.winners = period().winners;
state.reviewed = period().reviewed;

persist = function () {
  const p = period();
  p.stage = state.stage;
  p.winners = state.winners;
  p.reviewed = state.reviewed;
  localStorage.setItem(STORE, JSON.stringify({
    periods: state.periods, periodId: state.periodId, stage: state.stage,
    entryId: state.entryId, role: state.role,
    winners: state.winners, reviewed: state.reviewed
  }));
};

function statusFor(p) {
  const stage = p === period() ? state.stage : p.stage;
  if (p.resultPublished || stage === 'announced') return '已公佈';
  if (!p.published) return '草稿';
  return {submitting:'投稿中',reviewing:'終評中',planning:'已發佈'}[stage] || '已發佈';
}

renderPeriods = function () {
  const p = period();
  const rows = state.periods.map(function (item) {
    return '<tr><td><strong>' + escapeHTML(item.name) + '</strong></td><td>' +
      escapeHTML(item.topic || '—') + '</td><td>' +
      (item.open && item.close ? escapeHTML(item.open) + ' 至 ' + escapeHTML(item.close) : '—') +
      '</td><td>' + tag(statusFor(item), item.published ? 'blue' : '') +
      '</td><td><button class="text-btn" data-action="select-period" data-id="' +
      escapeHTML(item.id) + '">查看期次</button></td></tr>';
  }).join('');
  return head('活動期次', '管理每期題目、投稿時間及發佈狀態。',
    button('新增期次', 'new-period', 'primary', state.role === 'teacher' ? 'disabled' : '')) +
    '<div class="card"><div class="table-scroll"><table class="data-table"><thead><tr>' +
    '<th>期次</th><th>作文題目</th><th>投稿時間</th><th>狀態</th><th>操作</th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
    '<div class="card"><div class="period-detail-title"><h2>' + escapeHTML(p.name) +
    '</h2>' + tag(statusFor(p), p.published ? 'blue' : '') + '</div>' +
    '<dl class="kv"><dt>活動名稱</dt><dd>' + escapeHTML(p.title) +
    '</dd><dt>活動口號</dt><dd>' + escapeHTML(p.slogan) +
    '</dd><dt>參賽對象</dt><dd>中四至中六個人學生，不分年級' +
    '</dd><dt>當期題目</dt><dd>' + escapeHTML(p.topic || '—') +
    '</dd><dt>寫作要求</dt><dd>' + escapeHTML(p.requirements || '—') +
    '</dd><dt>投稿時間</dt><dd>' + (p.open && p.close ? escapeHTML(p.open) + ' 至 ' + escapeHTML(p.close) : '—') +
    '</dd><dt>賽果公佈</dt><dd>' + escapeHTML(p.resultDate || '—') +
    '</dd></dl><div class="separator"></div><div class="head-actions">' +
    button('編輯期次', 'edit-period', '', p.published || state.role === 'teacher' ? 'disabled' : '') +
    button('發佈比賽', 'publish-period', 'primary', p.published || state.role === 'teacher' ? 'disabled' : '') +
    button('查看活動網頁', 'open-campaign') + '</div></div>';
};

renderEntries = function () {
  let html = originalEntriesView().replace('<h1>參賽列表</h1>', '<h1>參賽管理</h1>');
  const action = state.stage === 'submitting' && state.role === 'ops'
    ? button('結束投稿並開始終評', 'start-review', 'primary') : '';
  html = html.replace('<div class="head-actions"></div>', '<div class="head-actions">' + action + '</div>');
  return html;
};

renderReport = function () {
  const e = visibleEntries().find(function (item) { return item.id === state.entryId; });
  if (!e) return head('作文報告', '查看參賽作品的初審及終評報告。') +
    '<div class="card empty">尚未有可查看的作文報告。</div>';
  const isFinal = state.reportVersion === 'final';
  const exists = !isFinal || hasFinal(e);
  const version = '<div class="pill-tabs report-version">' +
    '<button class="' + (!isFinal ? 'active' : '') + '" data-action="version-initial">初稿・AI 初審</button>' +
    '<button class="' + (isFinal ? 'active' : '') + '" data-action="version-final">定稿・AI 終評</button></div>';
  const sourceTabs = '<div class="pill-tabs compact">' +
    '<button class="' + (state.reportMode === 'image' ? 'active' : '') + '" data-action="mode-image">▧ 圖片</button>' +
    '<button class="' + (state.reportMode === 'text' ? 'active' : '') + '" data-action="mode-text">▤ 文字</button></div>';
  const essayText = '<div class="paper"><h3>' + escapeHTML(period().topic || '當期作文題目') +
    '</h3><p>成長往往始於一次重新嘗試。面對困難時，我學會整理思緒、聆聽建議，再把想法寫得更清楚。</p>' +
    '<p>這次修改讓文章的事例與主題連結更緊密。我也發現，一篇文章值得反覆推敲。從選材、段落到用字，每一步都能讓觀點更有力量。</p></div>';
  const source = state.reportMode === 'image'
    ? '<div class="report-image"><div class="report-page-label">第 1 頁 / 共 1 頁</div><img src="sample-essay.svg" alt="作文原稿"></div>'
    : essayText;
  const feedbackTabs = '<div class="report-feedback-tabs"><button class="' +
    (state.reportTab === 'comments' ? 'active' : '') +
    '" data-action="feedback-comments">評語</button><button class="' +
    (state.reportTab === 'marks' ? 'active' : '') +
    '" data-action="feedback-marks">批改信息</button></div>';
  const comments = '<div class="report-feedback-body"><h3>總評</h3>' +
    '<p>文章主題清晰，能以個人經驗支撐觀點。修改後事例與主題的連結更緊密，段落之間仍可加強承接。</p>' +
    '<div class="report-accordions"><details><summary>內容</summary><p>事例具體，立意與題目相符。</p></details>' +
    '<details><summary>表達</summary><p>句意大致準確，部分用字可更凝練。</p></details>' +
    '<details><summary>結構</summary><p>開首與結尾呼應，中段過渡仍可改善。</p></details>' +
    '<details><summary>標點字體</summary><p>標點運用大致恰當，個別字形需要核對。</p></details></div>' +
    '<h3>整體優點</h3><ul><li>主旨明確，能圍繞題目展開。</li><li>事例與個人感受相互呼應。</li></ul>' +
    '<h3>整體改善建議</h3><ul><li>補充具體場景，讓論述更有說服力。</li><li>精簡重複語句，理順段落過渡。</li></ul></div>';
  const marks = '<div class="report-feedback-body"><h3>佳句賞析</h3><p>「一篇文章值得反覆推敲」點出修改的價值。</p>' +
    '<h3>優化建議</h3><p>可在第二段加入更具體的經歷，說明重新嘗試帶來的改變。</p>' +
    '<h3>疑似錯別字</h3><p>可逐字核對原稿與文字轉寫。</p></div>';
  return '<div class="report-titlebar"><div>' + button('← 返回參賽管理', 'entries') +
    '<h1>作文報告</h1><p>' + escapeHTML(period().topic || '當期作文題目') + ' · ' +
    escapeHTML(e.name) + ' · ' + escapeHTML(e.grade) + '</p></div><span>' +
    tag(isFinal ? '定稿終評' : '初稿初審', 'blue') + '</span></div>' + version +
    (exists ? '<div class="report-legacy"><div class="report-source"><div class="report-source-top">' +
    sourceTabs + '<span>總字數 590 字　｜　疑似錯別字 4 字</span></div>' + source +
    '</div><div class="report-feedback">' + feedbackTabs +
    (state.reportTab === 'marks' ? marks : comments) +
    '</div></div>' : '<div class="card empty">學生尚未提交定稿。</div>');
};

renderJudging = function () {
  return originalJudgingView()
    .replace('<h1>評審與賽果</h1>', '<h1>評審管理</h1>')
    .replace(/<div class="head-actions">[\s\S]*?<\/div>/, '<div class="head-actions"></div>')
    .replace(/<div class="note">[^<]*<\/div>/, '')
    .replace(/<div class="warning">[^<]*<\/div>$/, '');
};

function renderResults() {
  const candidates = state.stage === 'reviewing' || state.stage === 'announced' ? shortlist() : [];
  const reviewed = candidates.length > 0 && candidates.every(function (e) { return state.reviewed.includes(e.id); });
  const canPublish = state.stage === 'reviewing' && reviewed && state.winners.length > 0 && state.role === 'ops';
  const rows = candidates.filter(function (e) { return state.winners.includes(e.id); })
    .map(function (e) {
      return '<tr><td>' + escapeHTML(e.name) + '</td><td>' + escapeHTML(e.grade) +
        '</td><td>' + e.score + '</td><td>' + tag(state.stage === 'announced' ? '已公佈' : '待公佈',
        state.stage === 'announced' ? 'green' : 'gold') + '</td></tr>';
    }).join('');
  return head('賽果發佈', '核對得獎作品並公佈當期賽果。',
    button('公佈賽果', 'publish-results', 'primary', canPublish ? '' : 'disabled')) +
    '<div class="card"><h2>' + escapeHTML(period().name) + '　' +
    tag(state.stage === 'announced' ? '已公佈' : state.stage === 'reviewing' ? '待公佈' : '未進入賽果階段') +
    '</h2><div class="table-scroll"><table class="data-table"><thead><tr>' +
    '<th>得獎者</th><th>年級</th><th>終評原始分</th><th>狀態</th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table>' +
    (rows ? '' : '<div class="empty">評審老師選出得獎作品後，名單會顯示在此。</div>') +
    '</div></div>';
}

render = function () {
  document.querySelector('#scenario').value = state.stage;
  document.querySelector('#role').value = state.role;
  const role = state.role === 'teacher' ? '評審老師' : '營運管理員';
  document.querySelector('.work-top span:last-child').textContent = role;
  document.querySelector('.side-user strong').textContent = role;
  document.querySelectorAll('.side-link').forEach(function (b) {
    b.classList.toggle('selected', b.dataset.page === state.page ||
      (state.page === 'report' && b.dataset.page === 'entries'));
  });
  document.querySelector('#breadcrumb').textContent = '活動管理 / ' +
    (state.page === 'report' ? '參賽管理 / 作文報告' : labels[state.page] || labels.periods);
  document.querySelector('#page-content').innerHTML =
    ({periods:renderPeriods, entries:renderEntries, report:renderReport,
      judging:renderJudging, results:renderResults}[state.page] || renderPeriods)();
  renderModal();
  persist();
};

document.addEventListener('change', function (e) {
  if (e.target.id === 'period-filter') {
    const p = state.periods.find(function (item) { return item.id === e.target.value; });
    if (p) {
      state.periodId = p.id;
      state.stage = p.stage || 'planning';
      state.winners = p.winners || [];
      state.reviewed = p.reviewed || [];
    }
  }
  if (e.target.id === 'scenario' && e.target.value !== 'planning') period().published = true;
}, true);

document.addEventListener('click', function (e) {
  const t = e.target.closest('[data-action]');
  if (!t) return;
  if (t.dataset.action === 'publish-period' && period().published && state.stage === 'planning') {
    state.stage = 'submitting';
    period().stage = 'submitting';
    render();
  }
  if (t.dataset.action === 'start-review' && state.stage === 'submitting' && state.role === 'ops') {
    state.stage = 'reviewing';
    state.winners = [];
    state.reviewed = [];
    go('judging');
  }
  if (t.dataset.action === 'select-period') {
    const p = state.periods.find(function (item) { return item.id === t.dataset.id; });
    if (!p) return;
    state.periodId = p.id;
    state.stage = p.stage || 'planning';
    state.winners = p.winners || [];
    state.reviewed = p.reviewed || [];
    render();
  }
  if (t.dataset.action === 'feedback-comments' || t.dataset.action === 'feedback-marks') {
    state.reportTab = t.dataset.action === 'feedback-marks' ? 'marks' : 'comments';
    render();
  }
});

render();
