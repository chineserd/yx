(() => {
  if (window.parent === window || new URLSearchParams(location.search).get('teacher') !== '1') return;
  const app = document.getElementById('planningApp');
  const stages = ['keywords', 'materials', 'outline', 'result', 'comic'];
  const titles = ['審題立意', '素材選擇', '擬定大綱', '完整指導', '看圖寫作'];
  const descriptions = ['讀懂題目，確定立意', '圍繞立意，選取素材', '結合素材，安排段落', '整理完整寫作指引', '按圖像素材練習落筆'];
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  let initialized = false;
  let state = null;
  let error = '';

  const splitKeywords = () => state.keywords.split(/[，,、\n]+/).map(item => item.trim()).filter(Boolean);
  const blueprint = () => ({
    topic: state.topic,
    keywords: splitKeywords(),
    genre: state.genre,
    thesis: state.idea.trim(),
    materials: state.materials.map(item => ({ ...item })),
    outline: { ...state.outline },
    picture: { ...state.picture }
  });
  const stageIndex = () => Math.max(0, stages.indexOf(state.stage));
  function sendState() {
    if (!initialized) return;
    const draft = { ...state, mode: 'manual' };
    window.parent.postMessage({ type: 'teacher-guide-state', topic: state.topic, draft, blueprint: ['result', 'comic'].includes(state.stage) ? blueprint() : null }, location.origin);
  }
  function createDraft(topic) {
    return { mode: 'manual', topic, stage: 'keywords', maxStage: 0, keywords: '', genre: '', idea: '', materials: [], newMaterialTitle: '', newMaterialDetail: '', outline: { structure: '並列式', opening: '', development: '', ending: '' }, picture: { url: '', prompt: '' } };
  }
  function normalize(draft, topic) {
    const initial = createDraft(topic);
    if (draft?.mode !== 'manual' || draft.topic !== topic) return initial;
    const result = { ...initial, ...draft, topic, mode: 'manual', materials: Array.isArray(draft.materials) ? draft.materials : [], outline: { ...initial.outline, ...draft.outline }, picture: { ...initial.picture, ...draft.picture } };
    if (!stages.includes(result.stage)) result.stage = 'keywords';
    result.maxStage = Math.max(stageIndexFor(result.stage), Math.min(4, Number(result.maxStage) || 0));
    return result;
  }
  function stageIndexFor(stage) { return Math.max(0, stages.indexOf(stage)); }
  function field(label, name, value, type = 'text', hint = '') {
    const control = type === 'textarea'
      ? '<textarea data-field="' + name + '" rows="4">' + escapeHtml(value) + '</textarea>'
      : '<input data-field="' + name + '" type="text" value="' + escapeHtml(value) + '">';
    return '<label class="field">' + label + control + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  }
  function select(label, name, value, options) {
    return '<label class="field">' + label + '<select data-field="' + name + '"><option value="">請選擇</option>' + options.map(item => '<option value="' + escapeHtml(item) + '"' + (value === item ? ' selected' : '') + '>' + escapeHtml(item) + '</option>').join('') + '</select></label>';
  }
  function stepPanel() {
    const index = stageIndex();
    if (index === 0) return '<h2>找出並理解題目要點</h2><p class="panel-intro">根據本次寫作題目，整理關鍵詞、文體與中心立意。</p>' +
      '<div class="topic-card"><small>作文題目</small><p>' + escapeHtml(state.topic) + '</p></div>' +
      field('關鍵詞', 'keywords', state.keywords, 'textarea', '輸入題目中的關鍵詞，以頓號或逗號分隔。') +
      select('寫作文體', 'genre', state.genre, ['記敍文', '議論文']) +
      field('中心立意', 'idea', state.idea, 'textarea', '寫清文章要表達的主要意思，並回應題目要求。') +
      '<div class="actions"><button type="button" class="button primary" data-action="next">下一步：素材選擇 →</button></div>';
    if (index === 1) return '<h2>準備寫作素材</h2><p class="panel-intro">選取與中心立意相關的真實經歷、人物事例或其他論據。</p>' +
      '<div class="materials">' + (state.materials.length ? state.materials.map((item, i) => '<article class="material"><strong>' + escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.detail) + '</p><button type="button" data-action="remove-material" data-index="' + i + '">移除素材</button></article>').join('') : '<p class="empty">尚未加入素材</p>') + '</div>' +
      '<h3 class="subheading">加入素材</h3>' + field('素材名稱', 'newMaterialTitle', state.newMaterialTitle) + field('素材內容及用法', 'newMaterialDetail', state.newMaterialDetail, 'textarea') +
      '<button type="button" class="button" data-action="add-material">加入素材</button>' +
      '<div class="actions"><button type="button" class="button" data-action="previous">上一步</button><button type="button" class="button primary" data-action="next">下一步：擬定大綱 →</button></div>';
    if (index === 2) return '<h2>擬定寫作大綱</h2><p class="panel-intro">安排開首、主要內容和結尾，讓素材與中心立意連貫。</p>' +
      select('文章結構', 'outline.structure', state.outline.structure, ['並列式', '遞進式', '正反對照', '時序式']) +
      field('開首', 'outline.opening', state.outline.opening, 'textarea') + field('主要內容', 'outline.development', state.outline.development, 'textarea') + field('結尾', 'outline.ending', state.outline.ending, 'textarea') +
      '<div class="actions"><button type="button" class="button" data-action="previous">上一步</button><button type="button" class="button primary" data-action="next">完成，查看完整指導 →</button></div>';
    if (index === 3) return '<h2>完整指導</h2><p class="panel-intro">本次作文的審題、素材和結構已整理為作文寫前藍圖。</p>' +
      '<section class="blueprint"><h3>作文寫前藍圖</h3><h4>作文題目</h4><p>' + escapeHtml(state.topic) + '</p><h4>審題結論</h4><div>' + splitKeywords().map(item => '<span class="pill">' + escapeHtml(item) + '</span>').join('') + '</div><p>文體：' + escapeHtml(state.genre) + '</p><h4>中心立意</h4><p>' + escapeHtml(state.idea) + '</p><h4>核心素材</h4><ol>' + state.materials.map(item => '<li><strong>' + escapeHtml(item.title) + '</strong>：' + escapeHtml(item.detail) + '</li>').join('') + '</ol><h4>文章結構：' + escapeHtml(state.outline.structure) + '</h4><ol><li>開首：' + escapeHtml(state.outline.opening) + '</li><li>主要內容：' + escapeHtml(state.outline.development) + '</li><li>結尾：' + escapeHtml(state.outline.ending) + '</li></ol></section>' +
      '<div class="actions"><button type="button" class="button" data-action="previous">修改大綱</button><button type="button" class="button primary" data-action="next">看圖寫作 →</button></div>';
    return '<h2>看圖寫作</h2><p class="panel-intro">如本次備課需要圖片素材，可加入圖片連結與觀察提示；作文寫前藍圖已保存。</p>' +
      field('圖片連結（選填）', 'picture.url', state.picture.url, 'text') +
      (state.picture.url && /^https?:\/\//i.test(state.picture.url) ? '<img class="picture-preview" src="' + escapeHtml(state.picture.url) + '" alt="本次寫作圖片">' : '') +
      field('觀察及寫作提示（選填）', 'picture.prompt', state.picture.prompt, 'textarea') +
      '<div class="actions"><button type="button" class="button primary" data-action="save-picture">保存並返回藍圖</button></div>';
  }
  function summaryPanel() {
    return '<aside class="summary" aria-label="我的構思"><h2>♧　我的構思</h2>' +
      (state.idea.trim() ? '<h3>中心立意</h3><p>' + escapeHtml(state.idea) + '</p>' : '<p class="empty">尚未有構思</p>') +
      (splitKeywords().length ? '<h3>關鍵詞</h3><p>' + splitKeywords().map(escapeHtml).join('、') + '</p>' : '') +
      (state.materials.length ? '<h3>核心素材</h3><ul>' + state.materials.map(item => '<li>' + escapeHtml(item.title) + '</li>').join('') + '</ul>' : '') + '</aside>';
  }
  function render() {
    const active = stageIndex();
    app.innerHTML = '<h1 class="sr-only">作文寫前指導</h1><div class="workspace"><aside class="navigation" aria-label="指導導航"><button type="button" class="back" data-action="exit">← 返回題目</button><div class="topic-card"><small>作文題目</small><p>' + escapeHtml(state.topic) + '</p></div><nav class="steps" aria-label="寫作步驟">' +
      titles.map((title, i) => '<button type="button" class="step ' + (i === active ? 'current ' : '') + (i <= state.maxStage ? 'available' : '') + '" data-action="stage" data-index="' + i + '"' + (i > state.maxStage ? ' disabled' : '') + (i === active ? ' aria-current="step"' : '') + '><span class="step-num">' + (i + 1) + '</span><span><strong>' + title + '</strong><small>' + descriptions[i] + '</small></span></button>').join('') +
      '</nav></aside><section class="main-pane" aria-label="' + titles[active] + '"><div class="panel">' + stepPanel() + '<p class="error" role="alert" id="stepError"' + (error ? '' : ' hidden') + '>' + escapeHtml(error) + '</p></div></section>' + summaryPanel() + '</div>';
  }
  function setField(path, value) {
    const parts = path.split('.');
    if (parts.length === 2) state[parts[0]][parts[1]] = value;
    else state[path] = value;
    error = '';
    const errorEl = document.getElementById('stepError');
    if (errorEl) { errorEl.hidden = true; errorEl.textContent = ''; }
    sendState();
  }
  function fail(message) { error = message; render(); document.getElementById('stepError')?.scrollIntoView({ block: 'nearest' }); }
  function advance() {
    const index = stageIndex();
    if (index === 0 && (!splitKeywords().length || !state.genre || !state.idea.trim())) return fail('請填寫關鍵詞、寫作文體及中心立意。');
    if (index === 1 && !state.materials.length) return fail('請至少加入一項素材。');
    if (index === 2 && (!state.outline.opening.trim() || !state.outline.development.trim() || !state.outline.ending.trim())) return fail('請完成開首、主要內容及結尾。');
    if (index >= 4) return;
    state.stage = stages[index + 1];
    state.maxStage = Math.max(state.maxStage, index + 1);
    error = '';
    render();
    sendState();
    window.scrollTo(0, 0);
  }
  function moveTo(index) {
    if (index < 0 || index > state.maxStage || index > 4) return;
    if (stageIndex() >= 3 && index < 3) state.maxStage = 2;
    state.stage = stages[index];
    error = '';
    render();
    sendState();
    window.scrollTo(0, 0);
  }
  app.addEventListener('input', event => {
    const fieldName = event.target.dataset.field;
    if (fieldName) setField(fieldName, event.target.value);
  });
  app.addEventListener('change', event => {
    const fieldName = event.target.dataset.field;
    if (fieldName) {
      setField(fieldName, event.target.value);
      if (fieldName === 'picture.url') render();
    }
  });
  app.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button || !state) return;
    const action = button.dataset.action;
    if (action === 'exit') window.parent.postMessage({ type: 'teacher-guide-exit' }, location.origin);
    else if (action === 'stage') moveTo(Number(button.dataset.index));
    else if (action === 'previous') moveTo(stageIndex() - 1);
    else if (action === 'next') advance();
    else if (action === 'save-picture') {
      if (state.picture.url && !/^https?:\/\//i.test(state.picture.url)) return fail('請輸入有效的圖片連結。');
      moveTo(3);
    } else if (action === 'add-material') {
      if (!state.newMaterialTitle.trim() || !state.newMaterialDetail.trim()) return fail('請填寫素材名稱及內容。');
      state.materials.push({ title: state.newMaterialTitle.trim(), detail: state.newMaterialDetail.trim() });
      state.newMaterialTitle = '';
      state.newMaterialDetail = '';
      error = '';
      render();
      sendState();
    } else if (action === 'remove-material') {
      state.materials.splice(Number(button.dataset.index), 1);
      render();
      sendState();
    }
  });
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== 'teacher-guide-init' || initialized) return;
    state = normalize(event.data.draft, event.data.topic);
    if (event.data.view === 'result' && state.maxStage >= 3) state.stage = 'result';
    initialized = true;
    render();
    window.parent.postMessage({ type: 'teacher-guide-display' }, location.origin);
    sendState();
  });
  window.parent.postMessage({ type: 'teacher-guide-ready' }, location.origin);
})();
