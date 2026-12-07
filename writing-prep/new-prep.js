/* 題庫抽屜的結構、排序和欄位沿用「新增作文題庫/src/App.jsx」的選題流程。 */
(() => {
  const optionOrder = {
    questionForm: ['觀點評論', '直接命題', '材料引導', '續寫命題', '圖像命題', '二選一命題', '雙觀點命題', '半命題', '指定結尾'],
    writingGenre: ['不限', '論說文', '記敘抒情'],
    category: ['寓意與啟發', '生活與哲理', '觀點與態度', '經歷和感悟']
  };
  const labels = {questionForm: '題目形式', writingGenre: '寫作體裁', category: '作文類別'};
  const normalizedGenre = value => value === '記敍抒情' ? '記敘抒情' : value;
  const displayTitle = item => item.displayTitle || item.requirement || item.title;

  window.renderNewPrep = function ({app, header, topics, escapeHtml, onStart}) {
    const prepared = topics.map((item, index) => ({...item, sourceIndex: index, writingGenre: normalizedGenre(item.writingGenre)}));
    const featured = new Set([...prepared].sort((a, b) => displayTitle(b).length - displayTitle(a).length || a.sourceIndex - b.sourceIndex).slice(0, 5).map(item => item.id));
    const ordered = [
      ...prepared.filter(item => featured.has(item.id)).sort((a, b) => displayTitle(b).length - displayTitle(a).length || a.sourceIndex - b.sourceIndex),
      ...prepared.filter(item => !featured.has(item.id))
    ];
    let selectedTopic = null;
    let pendingTopic = null;
    let library = '';

    const filterSelect = key => `<select id="${key}Filter" aria-label="${labels[key]}"><option value="">${labels[key]}</option>${optionOrder[key].filter(value => prepared.some(item => item[key] === value)).map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('')}</select>`;
    app.innerHTML = header('新增寫作備課', '設定寫作題目和要求。', '', '#/list') +
      `<section class="card new-prep-card"><h2>設定寫作題目和要求</h2><div class="topic-field-head"><label for="topicInput">寫作題目</label><button class="button primary" id="openTopicPicker" type="button" aria-haspopup="dialog">選擇作文題目</button></div><textarea id="topicInput" rows="5" placeholder="請輸入完整寫作題目及要求"></textarea><p class="field-hint">可直接輸入題目，或從公共庫、校本庫選擇。</p><div class="prep-meta"><label>字數要求<div class="word-control"><input id="wordCount" type="number" min="1" value="600" aria-label="字數"><select id="wordUnit" aria-label="字數方式"><option value="字或以上">字或以上</option><option value="字">字</option></select></div></label><label>適用年級<select id="grade"><option>S1</option><option>S2</option><option>S3</option><option>S4</option><option>S5</option><option>S6</option></select></label></div><p class="error" id="newError" role="alert" hidden></p><div class="form-actions"><button class="button primary" id="startPrep" type="button">下一步</button></div></section>
      <dialog class="topic-dialog" id="topicDialog" aria-labelledby="topicDialogTitle"><header class="topic-dialog-head"><div><h2 id="topicDialogTitle">選擇作文題目</h2><p>共 ${prepared.length} 道題目</p></div><button type="button" class="topic-dialog-close" id="closeTopicPicker" aria-label="關閉">×</button></header><div class="topic-dialog-toolbar"><div class="picker-tabs" role="tablist" aria-label="作文題庫來源"><button type="button" data-library="" class="active" role="tab" aria-selected="true">全部</button><button type="button" data-library="公共庫" role="tab" aria-selected="false">公共庫</button><button type="button" data-library="校本庫" role="tab" aria-selected="false">校本庫</button></div><input id="bankSearch" type="search" placeholder="輸入題目、關鍵詞" aria-label="搜尋作文題目"><div class="picker-filters" aria-label="作文題目篩選條件">${filterSelect('questionForm')}${filterSelect('writingGenre')}${filterSelect('category')}<button type="button" id="resetTopicFilters">重置</button></div></div><div class="topic-dialog-body"><div class="picker-result-count" id="pickerResultCount"></div><div class="picker-table-head" aria-hidden="true"><span>作文題目</span><span>題目形式</span><span>寫作體裁</span><span>作文類別</span></div><div class="bank-list" id="bankList" role="listbox" aria-label="已有作文題目列表"></div></div><footer class="topic-dialog-foot"><button type="button" class="button" id="cancelTopicPicker">取消</button><button type="button" class="button primary" id="confirmTopicPicker" disabled>確定選擇</button></footer></dialog>`;

    const dialog = app.querySelector('#topicDialog');
    const topicInput = app.querySelector('#topicInput');
    const bankList = app.querySelector('#bankList');
    const search = app.querySelector('#bankSearch');
    const filterKeys = Object.keys(labels);
    const readFilter = key => app.querySelector('#' + key + 'Filter').value;
    const updateSelected = () => {
      app.querySelector('#confirmTopicPicker').disabled = !pendingTopic;
      bankList.querySelectorAll('[data-topic-id]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.topicId === pendingTopic?.id)));
    };
    const paint = () => {
      const term = search.value.trim().toLowerCase();
      const visible = ordered.filter(item => (!library || item.library === library) && (!term || [displayTitle(item), item.title, item.requirement].some(value => String(value || '').toLowerCase().includes(term))) && filterKeys.every(key => !readFilter(key) || item[key] === readFilter(key)));
      app.querySelector('#pickerResultCount').textContent = `篩選結果 ${visible.length} 道`;
      bankList.innerHTML = visible.length ? visible.map(item => {
        const title = displayTitle(item);
        const index = ordered.findIndex(entry => entry.id === item.id) + 1;
        return `<button type="button" role="option" class="bank-row" data-topic-id="${escapeHtml(item.id)}" data-full-title="${title.length > 20 ? escapeHtml(title) : ''}" aria-selected="${item.id === pendingTopic?.id}"><span class="picker-index">${String(index).padStart(2, '0')}</span><span class="picker-title">${escapeHtml(title)}</span><span class="picker-pill form">${escapeHtml(item.questionForm||'—')}</span><span class="picker-pill genre">${escapeHtml(item.writingGenre||'—')}</span><span class="picker-pill category">${escapeHtml(item.category||'—')}</span><span class="picker-check" aria-hidden="true">✓</span></button>`;
      }).join('') : '<p class="picker-empty">沒有符合條件的作文題目。</p>';
      updateSelected();
    };
    const resetFilters = () => {
      library = '';
      search.value = '';
      filterKeys.forEach(key => {app.querySelector('#' + key + 'Filter').value = '';});
      app.querySelectorAll('[data-library]').forEach(button => {const active = button.dataset.library === '';button.classList.toggle('active', active);button.setAttribute('aria-selected', String(active));});
      paint();
    };
    app.querySelector('#openTopicPicker').addEventListener('click', () => {
      pendingTopic = selectedTopic;
      resetFilters();
      dialog.showModal();
      search.focus();
    });
    app.querySelector('#closeTopicPicker').addEventListener('click', () => dialog.close());
    app.querySelector('#cancelTopicPicker').addEventListener('click', () => dialog.close());
    app.querySelector('#resetTopicFilters').addEventListener('click', resetFilters);
    app.querySelectorAll('[data-library]').forEach(button => button.addEventListener('click', () => {
      library = button.dataset.library;
      app.querySelectorAll('[data-library]').forEach(item => {const active = item === button;item.classList.toggle('active', active);item.setAttribute('aria-selected', String(active));});
      paint();
    }));
    search.addEventListener('input', paint);
    filterKeys.forEach(key => app.querySelector('#' + key + 'Filter').addEventListener('change', paint));
    bankList.addEventListener('click', event => {
      const row = event.target.closest('[data-topic-id]');
      if (!row) return;
      pendingTopic = ordered.find(item => item.id === row.dataset.topicId) || null;
      updateSelected();
    });
    app.querySelector('#confirmTopicPicker').addEventListener('click', () => {
      if (!pendingTopic) return;
      selectedTopic = pendingTopic;
      topicInput.value = displayTitle(selectedTopic);
      dialog.close();
    });
    topicInput.addEventListener('input', () => {if (selectedTopic && topicInput.value !== displayTitle(selectedTopic)) selectedTopic = null;});
    app.querySelector('#startPrep').addEventListener('click', () => {
      const topic = topicInput.value.trim();
      const wordCount = Number(app.querySelector('#wordCount').value);
      const error = app.querySelector('#newError');
      if (!topic) {error.hidden = false;error.textContent = '請先填寫寫作題目。';return;}
      if (!Number.isInteger(wordCount) || wordCount < 1) {error.hidden = false;error.textContent = '請填寫有效的字數要求。';return;}
      const fromBank = !!selectedTopic && displayTitle(selectedTopic).trim() === topic;
      const message = onStart({topic, title: fromBank ? selectedTopic.title : topic.slice(0, 35), source: fromBank ? selectedTopic.library : '校本庫', requirement: fromBank ? selectedTopic.requirement : topic, wordCount, wordUnit: app.querySelector('#wordUnit').value, grade: app.querySelector('#grade').value, fromBank});
      if (message) {error.hidden = false;error.textContent = message;}
    });
  };
})();
