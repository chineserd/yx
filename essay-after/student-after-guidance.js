(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
  const store = window.PostGuidanceStore;
  let writingId = 'W001';
  let state = store.load(writingId);
  let selected = 0;
  let mode = 'steps';
  let message = '';

  const stepsHref = index => `#/student-after-guidance/${encodeURIComponent(writingId)}${Number.isInteger(index) ? `?note=${index + 1}` : ''}`;
  const editHref = index => `#/student-after-guidance/${encodeURIComponent(writingId)}?step=edit&note=${index + 1}`;
  const previewHref = () => `#/student-after-guidance/${encodeURIComponent(writingId)}?step=preview`;
  const savedHref = () => `#/student-after-guidance/${encodeURIComponent(writingId)}?step=saved`;
  const reportHref = () => `#/student-score-report/${encodeURIComponent(writingId)}?tab=post`;
  const notes = () => store.notes();

  function persist() {
    try { store.save(writingId, state); message = ''; return true; }
    catch { message = '保存失敗，請重試；目前內容仍留在此頁。'; return false; }
  }
  function canReplacePreview() {
    return !state.previewText || state.previewText === store.compose(state) || window.confirm('重新處理建議會重新合成全文，預覽時的全文修改將被覆蓋。確定繼續？');
  }
  function nextPending(from) {
    const list = notes();
    for (let offset = 1; offset <= list.length; offset++) {
      const index = (from + offset) % list.length;
      if (!state.decisions[list[index].index]) return index;
    }
    return -1;
  }
  function commit(note, value) {
    if (!canReplacePreview()) return false;
    state.decisions[note.index] = value;
    state.previewText = '';
    if (state.editDrafts) delete state.editDrafts[note.index];
    return persist();
  }
  function continueAfterDecision() {
    const next = nextPending(selected);
    if (next >= 0) { location.hash = editHref(next); return; }
    const count = store.counts(state);
    if (!count.modified) {
      message = '至少修改一條建議才能預覽全文。請點上方序號，選擇一條重新修改。';
      render();
      return;
    }
    state.previewText = state.previewText || store.compose(state);
    if (persist()) location.hash = previewHref();
    else render();
  }
  function stepper(current) {
    const labels = ['逐條修改', '修改內容', '修改稿預覽', '保存結果'];
    return `<nav class="after-student-stepper" aria-label="寫後指導步驟">${labels.map((label, index) => `<span class="${current === index + 1 ? 'is-current' : ''}"><b>${String(index + 1).padStart(2, '0')}</b>${label}</span>`).join('<i aria-hidden="true">›</i>')}</nav>`;
  }
  function renderPreview(root, count, ready, progress) {
    const next = nextPending(-1);
    const correctionHref = editHref(next < 0 ? 0 : next);
    if (!ready) {
      root.innerHTML = `<div class="after-student-shell"><header class="after-student-header"><a href="${correctionHref}">‹ 返回修改內容</a><h1>修改稿預覽</h1>${progress}</header>${stepper(3)}<section class="after-student-complete after-student-preview-gate"><div class="after-student-step-number">03</div><h2>先完成逐條處理</h2><p>${count.processed < count.total ? `還有 ${count.total - count.processed} 條優化建議未處理。` : '目前全部忽略，請至少修改一條建議。'}處理完成後可預覽並編輯整篇修改稿。</p><a class="after-student-primary" href="${correctionHref}">返回修改內容 →</a></section></div>`;
      return;
    }
    root.innerHTML = `<div class="after-student-shell"><header class="after-student-header"><a href="${correctionHref}">‹ 返回修改內容</a><h1>修改稿預覽</h1>${progress}</header>${stepper(3)}<section class="after-student-preview"><div class="after-student-preview-heading"><div><h2>我最喜歡的故事人物</h2><p>可以在保存前編輯全文，請檢查段落與前後銜接。</p></div></div><textarea aria-label="修改稿全文" data-after-fulltext spellcheck="false">${esc(state.previewText || store.compose(state))}</textarea></section><footer class="after-student-footer"><span role="status" class="after-student-message">${esc(message || `已修改 ${count.modified} 條 · 已忽略 ${count.ignored} 條`)}</span><a class="after-student-secondary" href="${correctionHref}">返回修改內容</a><button type="button" class="after-student-primary" data-after-save>確認並保存修改稿</button></footer></div>`;
    root.querySelector('[data-after-fulltext]').addEventListener('input', event => {
      state.previewText = event.target.value;
      persist();
    });
    root.querySelector('[data-after-save]').addEventListener('click', () => {
      const text = root.querySelector('[data-after-fulltext]').value.trim();
      if (!text) { message = '修改稿不能為空。'; render(); return; }
      if (text === essayData.paragraphs.join('\n\n')) { message = '修改稿與初稿相同，請保留至少一處修改。'; render(); return; }
      state.previewText = text;
      state.saved = true;
      state.savedAt = new Date().toISOString();
      if (!persist()) { state.saved = false; render(); return; }
      location.hash = savedHref();
    });
  }
  function renderEdit(root, list, note, decision, progress) {
    const status = decision?.status === 'modified' ? '已修改' : decision?.status === 'ignored' ? '已忽略' : '未處理';
    const draft = state.editDrafts?.[note.index] ?? (decision?.status === 'modified' ? decision.text : note.sample);
    const noteNav = `<nav class="after-student-note-nav" aria-label="逐條處理進度">${list.map((item, index) => {
      const value = state.decisions[item.index];
      const itemStatus = value?.status === 'modified' ? '已修改' : value?.status === 'ignored' ? '已忽略' : '未處理';
      return `<a href="${editHref(index)}" class="${index === selected ? 'is-current' : ''} ${value?.status || ''}" ${index === selected ? 'aria-current="step"' : ''}><b>${String(index + 1).padStart(2, '0')}</b><span>${itemStatus}</span></a>`;
    }).join('')}</nav>`;
    root.innerHTML = `<div class="after-student-shell"><header class="after-student-header"><a href="${stepsHref()}">‹ 建議總覽</a><h1>修改第 ${selected + 1} 條建議</h1>${progress}</header>${stepper(2)}${noteNav}<div class="after-student-edit-layout"><section class="after-student-edit-source"><div class="after-student-edit-heading"><span>第 ${selected + 1} / ${list.length} 條 · ${esc(note.category)}</span><strong>${status}</strong></div><h2>原文片段</h2><blockquote>${esc(note.anchor)}</blockquote><h2>批改建議</h2><p>${esc(note.comment)}</p><p class="after-student-edit-tip">修改時保留原意，讓句子更準確、清楚。</p></section><section class="after-student-edit-work"><div class="after-student-edit-heading"><span>寫下你的修改</span><strong>修改內容</strong></div><h2>修改後的句子或段落</h2><textarea aria-label="本條修改內容" data-after-edit-text spellcheck="false">${esc(draft)}</textarea><p class="after-student-edit-tip">可參考建議文字，再改成自己的表達。</p><div role="status" class="after-student-edit-message">${esc(message)}</div></section></div><footer class="after-student-footer"><span class="after-student-message">處理本條後自動前往下一條；全部完成後預覽全文。</span>${selected > 0 ? `<a class="after-student-secondary" href="${editHref(selected - 1)}">‹ 上一條</a>` : ''}<button type="button" class="after-student-secondary" data-after-ignore>忽略本條</button><button type="button" class="after-student-primary" data-after-apply>保存修改並繼續 →</button></footer></div>`;
    root.querySelector('[data-after-edit-text]').addEventListener('input', event => {
      state.editDrafts ||= {};
      state.editDrafts[note.index] = event.target.value;
      persist();
    });
    root.querySelector('[data-after-ignore]').addEventListener('click', () => {
      if (!commit(note, { status: 'ignored', text: '' })) { render(); return; }
      continueAfterDecision();
    });
    root.querySelector('[data-after-apply]').addEventListener('click', () => {
      const text = root.querySelector('[data-after-edit-text]').value.trim();
      if (!text || text === note.anchor) {
        message = '請輸入與原文不同的修改內容。';
        render();
        return;
      }
      if (!commit(note, { status: 'modified', text })) { render(); return; }
      continueAfterDecision();
    });
  }
  function renderSaved(root, count, progress) {
    if (!state.saved) {
      root.innerHTML = `<div class="after-student-shell"><header class="after-student-header"><a href="${previewHref()}">‹ 返回修改稿預覽</a><h1>保存結果</h1>${progress}</header>${stepper(4)}<section class="after-student-complete after-student-preview-gate"><div class="after-student-step-number">04</div><h2>尚未保存修改稿</h2><p>先處理全部優化建議，預覽並確認整篇修改稿。</p><a class="after-student-primary" href="${previewHref()}">前往修改稿預覽 →</a></section></div>`;
      return;
    }
    root.innerHTML = `<div class="after-student-shell"><header class="after-student-header"><a href="${reportHref()}">‹ 返回報告</a><h1>修改稿已保存</h1>${progress}</header>${stepper(4)}<section class="after-student-complete"><div class="after-student-check">✓</div><h2>修改稿已保存</h2><p>已修改 ${count.modified} 條、已忽略 ${count.ignored} 條。</p><div class="after-student-saved-actions"><a class="after-student-primary" href="${reportHref()}">在報告查看修改稿 →</a></div></section></div>`;
  }
  function renderSteps(root, list, _note, _decision, count, ready, progress) {
    const cards = list.map((item, index) => {
      const value = state.decisions[item.index];
      const status = value?.status === 'modified' ? '已修改' : value?.status === 'ignored' ? '已忽略' : '未處理';
      const result = value?.status === 'modified'
        ? `<div class="after-student-issue-result"><b>修改後內容</b><p>${esc(value.text)}</p></div>`
        : value?.status === 'ignored' ? '<div class="after-student-issue-result"><b>處理結果</b><p>已忽略，保留原文。</p></div>' : '';
      return `<article class="after-student-issue"><header><span class="after-student-issue-number">${String(index + 1).padStart(2, '0')}</span><h3>${esc(item.category)}</h3><strong class="${value?.status || 'pending'}">${status}</strong></header><div class="after-student-issue-columns"><div><b>原文</b><p>${esc(item.anchor)}</p></div><div><b>批改建議</b><p>${esc(item.comment)}</p></div></div>${result}</article>`;
    }).join('');
    const next = nextPending(-1);
    const continueHref = ready ? previewHref() : editHref(next < 0 ? 0 : next);
    const continueLabel = ready ? '預覽修改稿 →' : next < 0 ? '返回修改內容 →' : count.processed ? '繼續逐條修改 →' : '開始逐條修改 →';
    const hint = ready ? '所有建議已處理，可以預覽全文。' : next < 0 ? '至少修改一條建議，才能預覽全文。' : '先查看所有建議，再依次處理每一條。';
    root.innerHTML = `<div class="after-student-shell"><header class="after-student-header"><a href="${reportHref()}">‹ 返回報告</a><h1>逐條修改建議</h1>${progress}</header>${stepper(1)}<section class="after-student-issue-panel"><header class="after-student-issue-panel-head"><h2>需要處理的內容</h2><span>共 ${count.total} 條優化建議</span></header><div class="after-student-issue-list">${cards}</div></section><footer class="after-student-footer"><span role="status" class="after-student-message">${esc(message || hint)}</span><a class="after-student-primary" href="${continueHref}">${continueLabel}</a></footer></div>`;
  }
  function render() {
    const root = document.getElementById('studentAfterGuidanceApp');
    if (!root) return;
    const list = notes();
    if (!list.length) {
      root.innerHTML = `<div class="after-student-shell"><header class="after-student-header"><a href="${reportHref()}">‹ 返回報告</a><h1>寫後指導</h1><span></span></header><section class="after-student-complete"><h2>暫無需要修改的建議</h2><p>請返回作文評分報告查看評語。</p></section></div>`;
      return;
    }
    selected = Math.max(0, Math.min(selected, list.length - 1));
    const note = list[selected];
    const decision = state.decisions[note.index];
    const count = store.counts(state);
    const ready = count.processed === count.total && count.modified > 0;
    const progress = `<span class="after-student-progress">已處理 <b>${count.processed}/${count.total}</b> · 已修改 ${count.modified} 條 · 已忽略 ${count.ignored} 條</span>`;
    if (state.saved && mode !== 'saved') { location.hash = reportHref(); return; }
    if (mode === 'saved') return renderSaved(root, count, progress);
    if (mode === 'preview') return renderPreview(root, count, ready, progress);
    if (mode === 'edit') return renderEdit(root, list, note, decision, progress);
    renderSteps(root, list, note, decision, count, ready, progress);
  }
  window.addEventListener('previewview', event => {
    if (event.detail !== 'student-after-guidance') return;
    writingId = location.hash.split('/')[2]?.split('?')[0] || 'W001';
    const params = new URLSearchParams(location.hash.split('?')[1] || '');
    if (params.get('demo') === 'fresh' && !store.load(writingId).saved) {
      try { store.clear(writingId); } catch { /* 禁用本地儲存時繼續展示空稿 */ }
      history.replaceState(null, '', stepsHref());
    }
    state = store.load(writingId);
    mode = ['edit', 'preview', 'saved'].includes(params.get('step')) ? params.get('step') : 'steps';
    const pendingIndex = nextPending(-1);
    selected = params.has('note')
      ? Math.max(0, (Number.parseInt(params.get('note'), 10) || 1) - 1)
      : Math.max(0, pendingIndex);
    message = '';
    render();
  });
})();
