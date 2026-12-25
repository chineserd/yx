(() => {
  const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const percent = (score, max) => Math.round(score / max * 100);
  const getData = () => { try { return { essay: essayData, score: scoreSource }; } catch { return null; } };
  let view = 'image';
  let pane = 'score';
  let selectedNote = 0;
  let reportTab = 'grading';
  let postTab = 'revision';

  function paragraphMarkup(paragraph, quote) {
    const text = String(paragraph);
    const needle = String(quote || '').slice(0, 12);
    const index = needle ? text.indexOf(needle) : -1;
    if (index < 0) return escapeText(text);
    return `${escapeText(text.slice(0, index))}<mark>${escapeText(text.slice(index, index + needle.length))}</mark>${escapeText(text.slice(index + needle.length))}`;
  }

  function render() {
    const root = document.getElementById('studentScoreReportApp');
    root?._studentPostCleanup?.();
    const data = getData();
    if (!root || !data) return;
    const { essay, score } = data;
    const writingId = location.hash.split('/')[2]?.split('?')[0] || 'W001';
    const revision = window.PostGuidanceStore?.load(writingId);
    const hasRevision = Boolean(revision?.saved && revision.previewText);
    const postVisible = reportTab === 'post' && hasRevision;
    const showGrading = reportTab === 'grading' || (postVisible && postTab === 'regrading');
    const overall = score.overall.replace(/\d+\s*$/, '').trim();
    const total = score.dimensions.reduce((sum, item) => sum + item.score, 0);
    const note = essay.notes[selectedNote] || essay.notes[0];
    root.innerHTML = `<div class="student-score-report-shell">
      <header class="student-score-report-header"><a class="student-score-back" href="#/student-module/essay-correction">‹ 返回</a><h1>作文評分報告</h1></header>
      <nav class="student-score-primary-tabs" role="tablist" aria-label="作文報告階段"><button type="button" role="tab" data-score-report-tab="pre" aria-selected="${reportTab === 'pre'}" class="${reportTab === 'pre' ? 'is-active' : ''}">寫前指導</button><button type="button" role="tab" data-score-report-tab="grading" aria-selected="${reportTab === 'grading'}" class="${reportTab === 'grading' ? 'is-active' : ''}">作文批改报告</button><button type="button" role="tab" data-score-report-tab="post" aria-selected="${reportTab === 'post'}" class="${reportTab === 'post' ? 'is-active' : ''}">寫後指導</button></nav>
      ${postVisible ? writingPostTabsMarkup(postTab) : ''}
      ${showGrading ? `<div class="student-score-layout">
        <section class="student-score-original" aria-label="作文原稿">
          <div class="student-score-toolbar"><div class="student-score-switch" role="tablist" aria-label="作文內容"><button class="${view === 'image' ? 'is-active' : ''}" type="button" data-student-score-view="image" aria-selected="${view === 'image'}">▧ 圖片</button><button class="${view === 'text' ? 'is-active' : ''}" type="button" data-student-score-view="text" aria-selected="${view === 'text'}">文 文字</button></div><div class="student-score-count">總字數 <b>${escapeText(essay.wordCount)}</b> 字</div></div>
          <div class="student-score-pages" data-student-score-pages ${view === 'image' ? '' : 'hidden'}>${essay.pages.map((page,index) => `<article class="student-score-page"><div class="student-score-page-meta"><span>第 ${index + 1} 頁</span></div><img class="student-score-image" src="report-assets/lin-junxi-${index + 1}.jpg" alt="作文原稿第${index + 1}頁"></article>`).join('')}</div>
          <article class="student-score-text" data-student-score-text ${view === 'text' ? '' : 'hidden'}>${essay.paragraphs.map(paragraph => `<p>${paragraphMarkup(paragraph, pane === 'notes' ? note?.quote : '')}</p>`).join('')}</article>
          <footer class="student-score-legend"><span><i class="good"></i>佳句賞析</span><span><i class="improve"></i>優化建議</span><span><i class="custom"></i>自定義批註</span><span><i class="typo"></i>疑似錯別字</span></footer>
        </section>
        <aside class="student-score-review" aria-label="作文報告內容"><div class="student-score-tabs" role="tablist" aria-label="作文報告內容"><button class="${pane === 'score' ? 'is-active' : ''}" type="button" data-student-score-pane="score" aria-selected="${pane === 'score'}">評分與評語</button><button class="${pane === 'notes' ? 'is-active' : ''}" type="button" data-student-score-pane="notes" aria-selected="${pane === 'notes'}">批改信息</button></div>
          <section class="student-score-review-panel" data-student-score-panel="score" ${pane === 'score' ? '' : 'hidden'}><div class="student-score-total"><div><strong>${total}</strong><small>/100</small><b>等級 3</b></div></div><h2>總評</h2><p class="student-score-overall">${escapeText(overall)}</p>${score.dimensions.map(item => `<article class="student-score-dimension"><header><b>${escapeText(item.label)}</b><span><strong>${item.score}</strong>/${item.max}</span><div class="student-score-track"><i style="width:${percent(item.score,item.max)}%"></i></div></header><p>${escapeText(item.comment)}</p></article>`).join('')}</section>
          <section class="student-score-notes" data-student-score-panel="notes" ${pane === 'notes' ? '' : 'hidden'}><p class="student-score-note-count">共 ${essay.notes.length} 條批改 · 選擇卡片查看對應原文</p>${essay.notes.map((item,index) => `<button type="button" class="student-score-note ${item.good ? 'good' : 'improve'} ${selectedNote === index ? 'is-active' : ''}" data-student-score-note="${index}" aria-pressed="${selectedNote === index}"><span class="student-score-note-heading"><span>${String(index + 1).padStart(2,'0')}</span><strong>${item.good ? '佳句賞析' : '優化建議'}</strong><em>${escapeText(item.category)}</em></span><span class="student-score-note-quote">${escapeText(item.quote)}</span><span class="student-score-note-comment">${escapeText(item.comment)}</span></button>`).join('')}</section>
        </aside>
      </div>` : reportTab === 'pre' ? `<section class="student-score-pre" aria-label="寫前指導"><div class="student-score-pre-image"><img src="report-assets/作文寫前藍圖.png" alt="作文寫前藍圖"></div></section>` : hasRevision ? postGuidanceMarkup({ id: writingId, compactStudent: true }) : `<section class="student-score-post-empty" aria-label="尚未修改的寫後指導"><h2>尚未有修改後文章</h2><p>逐條處理批改意見後，可預覽並保存修改後的文章。</p><a href="#/student-after-guidance/${encodeURIComponent(writingId)}">開始逐條修改 →</a></section>`}
    </div>`;
    root.querySelectorAll('[data-score-report-tab]').forEach(button => button.addEventListener('click', () => { const next = button.dataset.scoreReportTab; if (next !== reportTab) location.hash = `#/student-score-report/${encodeURIComponent(writingId)}?tab=${next}`; }));
    root.querySelectorAll('[data-post-tab]').forEach(button => button.addEventListener('click', () => {
      const next = button.dataset.postTab;
      if (next !== postTab) location.hash = `#/student-score-report/${encodeURIComponent(writingId)}?tab=post${next === 'regrading' ? '&postTab=regrading' : ''}`;
    }));
    root.querySelectorAll('[data-student-score-view]').forEach(button => button.addEventListener('click', () => { view = button.dataset.studentScoreView; render(); }));
    if (postVisible && postTab === 'revision') root._studentPostCleanup = window.bindStudentScorePost?.(root);
    root.querySelectorAll('[data-student-score-pane]').forEach(button => button.addEventListener('click', () => { pane = button.dataset.studentScorePane; render(); }));
    root.querySelectorAll('[data-student-score-note]').forEach(button => button.addEventListener('click', () => {
      const notesPanel = root.querySelector('.student-score-notes');
      const previousScroll = notesPanel?.scrollTop || 0;
      selectedNote = Number(button.dataset.studentScoreNote);
      view = 'text';
      render();
      const nextPanel = root.querySelector('.student-score-notes');
      if (nextPanel) nextPanel.scrollTop = previousScroll;
    }));
  }
  window.addEventListener('previewview', event => { if (event.detail === 'student-score-report') { const query = new URLSearchParams(location.hash.split('?')[1] || ''); reportTab = ['pre', 'grading', 'post'].includes(query.get('tab')) ? query.get('tab') : query.get('version') === 'revision' ? 'post' : 'grading'; postTab = query.get('postTab') === 'regrading' ? 'regrading' : 'revision'; render(); } });
  window.addEventListener('postguidancechange', () => { if (location.hash.startsWith('#/student-score-report/')) render(); });
})();
