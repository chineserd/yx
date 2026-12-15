(() => {
  const params = new URLSearchParams(location.search);
  const topic = (params.get('topic') || '「有人認為，經歷挫折能使人成長。」試就這個看法，寫作一篇文章，談談你的看法。').trim();
  const form = params.get('form') || '';
  const steps = [
    ['審題立意', '讀懂題目，生成立意'],
    ['素材選擇', '圍繞立意，選取素材'],
    ['擬定大綱', '結合素材，安排段落'],
    ['寫作成果', '整理完整寫作指引'],
    ['看圖寫作', '觀察漫畫，練習落筆'],
  ];
  const sampleWords = ['經歷挫折', '能使', '成長', '談談你的看法'];
  function topicWords() {
    if (topic.includes('經歷挫折能使人成長')) return sampleWords;
    const title = [...topic.matchAll(/以「([^」]{2,12})」為題/g)].map(match => match[1]).at(-1);
    const quotes = [...topic.matchAll(/「([^」]{2,14})」/g)].map(match => match[1]).reverse();
    const taskTerms = ['看法','體會','感受','啟發','思考','經歷','變化','選擇','成長'].filter(term => topic.includes(term));
    const finalPart = topic.slice(Math.floor(topic.length * .55));
    const fallback = (finalPart.match(/[\u3400-\u9fff]{2,6}/g) || []).reverse();
    return [...new Set([title, ...quotes, ...taskTerms, ...fallback].filter(word => word && topic.includes(word)))].slice(0, 4);
  }
  const words = topicWords();
  const goal = Math.min(4, words.length);
  const state = { step: 1, sub: 0, selected: new Set(), genre: '', stance: '', thesis: '', materials: new Set(), outline: ['', '', ''] };
  const $ = id => document.getElementById(id);
  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const materials = [
    ['生活經歷', '從親身經歷選一個具體事件，呈現想法的變化。'],
    ['人物觀察', '描寫身邊人物的言行，連結題目的核心概念。'],
    ['社會例子', '用相關社會現象說明觀點與適用情況。'],
    ['閱讀積累', '引用讀過的故事或作品，解釋它與立意的關係。'],
  ];
  $('sideTopic').textContent = topic;
  function promptMarkup() {
    let result = '', index = 0;
    const found = words.map(word => ({ word, at: topic.indexOf(word) })).filter(x => x.at >= 0).sort((a,b) => a.at - b.at);
    for (const {word, at} of found) {
      if (at < index) continue;
      result += esc(topic.slice(index, at));
      result += `<button class="guide-word ${state.selected.has(word) ? 'selected' : ''}" type="button" data-word="${esc(word)}" aria-pressed="${state.selected.has(word)}">${esc(word)}</button>`;
      index = at + word.length;
    }
    return result + esc(topic.slice(index));
  }
  function nav() {
    $('stepNav').innerHTML = steps.map(([name, hint], index) => `<button type="button" class="guide-step ${state.step === index + 1 ? 'active' : ''}" data-step="${index + 1}" ${index + 1 > state.step ? 'disabled' : ''}><span class="number">${index + 1}</span><span><b>${name}</b><small>${hint}</small></span></button>`).join('');
  }
  function ideaSummary() {
    const lines = [];
    if (state.selected.size) lines.push(`關鍵詞：${[...state.selected].join('、')}`);
    if (state.genre) lines.push(`文體：${state.genre}`);
    if (state.stance) lines.push(`立場：${state.stance}`);
    if (state.thesis.trim()) lines.push(`中心立意：${state.thesis.trim()}`);
    if (state.materials.size) lines.push(`素材：${[...state.materials].join('、')}`);
    $('ideasContent').innerHTML = lines.length ? `<ul>${lines.map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : '尚未有構思';
  }
  function figure() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="210" viewBox="0 0 680 210"><rect width="680" height="210" rx="18" fill="#f0f9ff"/><text x="30" y="39" fill="#276a93" font-family="sans-serif" font-size="18" font-weight="bold">寫作藍圖 · 構思路徑</text><rect x="28" y="69" width="180" height="104" rx="12" fill="white" stroke="#b8d9ee"/><rect x="250" y="69" width="180" height="104" rx="12" fill="white" stroke="#b8d9ee"/><rect x="472" y="69" width="180" height="104" rx="12" fill="white" stroke="#b8d9ee"/><text x="74" y="113" fill="#285a7c" font-family="sans-serif" font-size="17">審題立意</text><text x="296" y="113" fill="#285a7c" font-family="sans-serif" font-size="17">選取素材</text><text x="518" y="113" fill="#285a7c" font-family="sans-serif" font-size="17">安排段落</text><text x="214" y="125" fill="#54a7d4" font-family="sans-serif" font-size="24">→</text><text x="436" y="125" fill="#54a7d4" font-family="sans-serif" font-size="24">→</text><text x="72" y="146" fill="#6c8294" font-family="sans-serif" font-size="13">回應題目</text><text x="294" y="146" fill="#6c8294" font-family="sans-serif" font-size="13">支持觀點</text><text x="516" y="146" fill="#6c8294" font-family="sans-serif" font-size="13">前後連貫</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  function blueprint() {
    const outline = state.outline.map((x, i) => x.trim() || ['開首：提出中心立意，扣緊題目。','中段：以具體素材支持想法，交代分析。','結尾：總結觀點，回應題目。'][i]);
    return `<div class="guide-complete">寫前指導已完成。以下為本題的寫作藍圖。</div><article class="guide-blueprint"><h3>作文寫前藍圖</h3><dl><dt>作文題目</dt><dd>${esc(topic)}</dd><dt>關鍵詞</dt><dd>${esc([...state.selected].join('、') || '—')}</dd><dt>文體與立場</dt><dd>${esc([state.genre, state.stance].filter(Boolean).join(' · ') || '—')}</dd><dt>中心立意</dt><dd>${esc(state.thesis.trim() || '—')}</dd><dt>選用素材</dt><dd>${esc([...state.materials].join('、') || '—')}</dd><dt>段落安排</dt><dd><ol class="outline-list">${outline.map(x => `<li>${esc(x)}</li>`).join('')}</ol></dd></dl><img alt="寫作藍圖構思路徑圖：審題立意、選取素材、安排段落" src="${figure()}"><p class="guide-visual-caption">本題寫作藍圖圖示</p></article>`;
  }
  function option(name, value, hint, current) {
    return `<label class="guide-option"><input type="radio" name="${name}" value="${esc(value)}" ${current === value ? 'checked' : ''}><span><b>${esc(value)}</b><small>${esc(hint)}</small></span></label>`;
  }
  function content() {
    if (state.step === 1 && state.sub === 0) return `<h1 class="guide-main-title">找出並讀懂關鍵詞 <span>${state.selected.size}/${goal}</span></h1><div class="guide-prompt">${promptMarkup()}</div>`;
    if (state.step === 1 && state.sub === 1) return `<h1 class="guide-main-title">選擇寫作文體</h1><div class="guide-prompt">${esc(topic)}</div><section class="guide-section"><h3>這道題適合哪種文體？</h3><div class="guide-options">${option('genre','記敍抒情','以人物、事件與感受推進',state.genre)}${option('genre','論說文','以觀點、理據與例證說明',state.genre)}</div></section>`;
    if (state.step === 1 && state.sub === 2) return `<h1 class="guide-main-title">確定寫作立場</h1><div class="guide-prompt">${esc(topic)}</div><section class="guide-section"><h3>你打算如何回應題目？</h3><div class="guide-options">${option('stance','同意','支持題目的主要看法',state.stance)}${option('stance','反對','提出不同判斷並說明原因',state.stance)}${option('stance','視乎情況而論','依條件分析不同情況',state.stance)}</div></section>`;
    if (state.step === 1) return `<h1 class="guide-main-title">寫下中心立意</h1><div class="guide-prompt">${esc(topic)}</div><section class="guide-section"><h3>這篇文章最想說明甚麼？</h3><textarea id="thesisInput" class="guide-textarea" placeholder="寫下你的中心立意">${esc(state.thesis)}</textarea></section>`;
    if (state.step === 2) return `<h1 class="guide-main-title">素材選擇</h1><div class="guide-prompt">${esc(topic)}</div><section class="guide-section"><h3>選擇能支持立意的素材</h3><div class="guide-options">${materials.map(([name,hint]) => `<label class="guide-option"><input type="checkbox" name="material" value="${esc(name)}" ${state.materials.has(name) ? 'checked' : ''}><span><b>${esc(name)}</b><small>${esc(hint)}</small></span></label>`).join('')}</div><p class="guide-notice">請至少選擇兩類素材。</p></section>`;
    if (state.step === 3) return `<h1 class="guide-main-title">擬定大綱</h1><div class="guide-prompt">${esc(topic)}</div><section class="guide-section"><h3>安排文章段落</h3>${['開首','中段','結尾'].map((name,i) => `<label><p>${name}</p><textarea class="guide-textarea" data-outline="${i}" placeholder="寫下${name}安排">${esc(state.outline[i])}</textarea></label>`).join('')}</section>`;
    if (state.step === 4) return `<h1 class="guide-main-title">寫作成果</h1>${blueprint()}`;
    return `<h1 class="guide-main-title">看圖寫作</h1><div class="guide-prompt">${esc(topic)}</div><section class="guide-blueprint"><h3>從藍圖開始落筆</h3><p>先觀察寫作藍圖中的立意、素材和段落關係，再按順序完成文章。</p><img alt="本題寫作藍圖構思路徑圖" src="${figure()}"><p class="guide-visual-caption">本題寫作藍圖圖示</p></section>`;
  }
  function footer() {
    const canNext = state.step === 1 ? [state.selected.size >= goal, Boolean(state.genre), Boolean(state.stance), Boolean(state.thesis.trim())][state.sub] : state.step === 2 ? state.materials.size >= 2 : true;
    const labels = state.step === 1 ? ['下一步：選擇文體','下一步：確定立場','下一步：中心立意','下一步：選擇素材'] : state.step === 2 ? '下一步：擬定大綱' : state.step === 3 ? '完成：查看寫作藍圖' : state.step === 4 ? '下一步：看圖寫作' : '查看寫作藍圖';
    $('workFooter').innerHTML = `${state.step > 1 || state.sub > 0 ? '<button type="button" class="secondary" id="prevButton">上一步</button>' : ''}<button type="button" class="primary" id="nextButton" ${canNext ? '' : 'disabled'}>${typeof labels === 'string' ? labels : labels[state.sub]} →</button>`;
  }
  function render() { nav(); $('workContent').innerHTML = content(); ideaSummary(); footer(); }
  document.addEventListener('click', event => {
    const word = event.target.closest('[data-word]');
    if (word) { const value = word.dataset.word; state.selected.has(value) ? state.selected.delete(value) : state.selected.add(value); render(); return; }
    const step = event.target.closest('[data-step]');
    if (step && !step.disabled && Number(step.dataset.step) <= state.step) { state.step = Number(step.dataset.step); render(); return; }
    if (event.target.id === 'prevButton') { if (state.step === 1) state.sub = state.sub === 3 && state.genre === '記敍抒情' ? 1 : state.sub - 1; else if (state.step === 2) { state.step = 1; state.sub = 3; } else state.step--; render(); return; }
    if (event.target.id === 'nextButton') { if (state.step === 1 && state.sub < 3) { state.sub = state.sub === 1 && state.genre === '記敍抒情' ? 3 : state.sub + 1; } else if (state.step === 5) state.step = 4; else state.step++; render(); }
  });
  document.addEventListener('change', event => {
    if (event.target.name === 'genre') { state.genre = event.target.value; if (state.genre === '記敍抒情') state.stance = ''; render(); }
    if (event.target.name === 'stance') { state.stance = event.target.value; render(); }
    if (event.target.name === 'material') { event.target.checked ? state.materials.add(event.target.value) : state.materials.delete(event.target.value); render(); }
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'thesisInput') { state.thesis = event.target.value; ideaSummary(); footer(); }
    if (event.target.hasAttribute('data-outline')) state.outline[Number(event.target.dataset.outline)] = event.target.value;
  });
  render();
})();
