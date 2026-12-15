(() => {
  const params = new URLSearchParams(location.search);
  const topic = (params.get('topic') || '「有人認為，經歷挫折能使人成長。」試就這個看法，寫作一篇文章，談談你的看法。').trim();
  const steps = [
    ['審題立意', '讀懂題目，生成立意'],
    ['素材選擇', '圍繞立意，選取素材'],
    ['擬定大綱', '結合素材，安排段落'],
    ['寫作成果', '整理完整寫作指引'],
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const selected = new Set();
  let noteOpen = true;
  function topicWords() {
    if (topic.includes('經歷挫折能使人成長')) return ['經歷挫折', '能使', '成長', '談談你的看法'];
    const title = [...topic.matchAll(/以「([^」]{2,12})」為題/g)].map(match => match[1]).at(-1);
    const quotes = [...topic.matchAll(/「([^」]{2,14})」/g)].map(match => match[1]).reverse();
    const taskTerms = ['看法','體會','感受','啟發','思考','經歷','變化','選擇','成長'].filter(term => topic.includes(term));
    const finalPart = topic.slice(Math.floor(topic.length * .55));
    const fallback = (finalPart.match(/[\u3400-\u9fff]{2,6}/g) || []).reverse();
    return [...new Set([title, ...quotes, ...taskTerms, ...fallback].filter(word => word && topic.includes(word)))].slice(0, 4);
  }
  const words = topicWords();
  const goal = words.length;
  document.getElementById('sideTopic').textContent = topic;
  document.getElementById('stepNav').innerHTML = steps.map(([name,hint],index) => `<button type="button" class="guide-step ${index === 0 ? 'active' : ''}" ${index ? 'disabled' : 'aria-current="step"'}><span class="number">${index + 1}</span><span><b>${name}</b><small>${hint}</small></span></button>`).join('');
  function promptMarkup() {
    let html = '', cursor = 0;
    for (const {word,at} of words.map(word => ({word,at:topic.indexOf(word)})).filter(item => item.at >= 0).sort((a,b) => a.at - b.at)) {
      if (at < cursor) continue;
      html += esc(topic.slice(cursor,at));
      html += `<button class="guide-word ${selected.has(word) ? 'selected' : ''}" type="button" data-word="${esc(word)}" aria-pressed="${selected.has(word)}">${esc(word)}</button>`;
      cursor = at + word.length;
    }
    return html + esc(topic.slice(cursor));
  }
  function render() {
    document.getElementById('workContent').innerHTML = `<h1 class="guide-main-title">找出並讀懂關鍵詞 <span>${selected.size}/${goal}</span></h1><div class="guide-prompt">${promptMarkup()}</div>`;
    document.getElementById('ideasContent').innerHTML = selected.size ? `<b>已選關鍵詞</b><ul>${[...selected].map(word => `<li>${esc(word)}</li>`).join('')}</ul>` : '尚未有構思';
    document.getElementById('workFooter').innerHTML = `<span class="guide-future-note"><button type="button" class="guide-demand-badge" aria-label="查看後續流程需求" aria-expanded="${noteOpen}">需求</button>${noteOpen ? '<span class="guide-future-popover" role="note"><button type="button" class="guide-demand-close" aria-label="關閉需求說明">×</button><strong>後續流程</strong><span>後續步驟沿用原有寫前指導流程，完成後顯示本題寫作藍圖、對應結果及圖片。</span><span>本原型僅示意開始步驟。</span></span>' : ''}</span><button type="button" class="primary" disabled>下一步：選擇文體 →</button>`;
  }
  document.getElementById('workContent').addEventListener('click', event => {
    const wordButton = event.target.closest('[data-word]');
    if (!wordButton) return;
    const word = wordButton.dataset.word;
    selected.has(word) ? selected.delete(word) : selected.add(word);
    render();
  });
  document.getElementById('workFooter').addEventListener('click', event => {
    if (event.target.closest('.guide-demand-close')) { noteOpen = false; render(); }
    else if (event.target.closest('.guide-demand-badge')) { noteOpen = !noteOpen; render(); }
  });
  document.getElementById('workFooter').addEventListener('mouseover', event => {
    if (event.target.closest('.guide-demand-badge') && !noteOpen) { noteOpen = true; render(); }
  });
  render();
})();
