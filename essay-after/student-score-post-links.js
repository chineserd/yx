// 教師與平板共用。所有座標取自同一畫布，連線會隨兩欄滾動重繪。
window.bindReportLinks = (workspace, essay, notes, cardRoot = notes) => {
  if (!workspace || !essay || !notes) return;
  const svg = workspace.querySelector('.writing-report-post-links');
  const cards = [...cardRoot.querySelectorAll('[data-post-select]')];
  const marks = [...essay.querySelectorAll('[data-post-mark]')];
  const pairs = cards.map(card => ({
    card, mark: marks.find(mark => mark.dataset.postMark === card.dataset.postSelect)
  })).filter(pair => pair.mark);
  for (const {card, mark} of pairs) mark.classList.toggle('is-active',card.classList.contains('is-active'));
  let frame = 0;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const outside = (rect, view) => rect.bottom <= view.top || rect.top >= view.bottom;
  function draw() {
    frame = 0;
    const bounds = svg.getBoundingClientRect();
    const left = essay.getBoundingClientRect();
    const right = notes.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !left.width || !right.width) {
      svg.replaceChildren();
      return;
    }
    svg.setAttribute('viewBox', '0 0 ' + bounds.width + ' ' + bounds.height);
    const stacked = left.right > right.left + 1;
    const paths = [];
    for (const { card, mark } of pairs) {
      const fragments = [...mark.getClientRects()].filter(rect => !outside(rect, left));
      const a = fragments.sort((a,b) => b.right - a.right)[0] || mark.getBoundingClientRect();
      const b = card.getBoundingClientRect();
      const offLeft = outside(a, left);
      const offRight = outside(b, right);
      if (offLeft && offRight) continue;
      const x1 = (offLeft ? left.right - 6 : Math.min(left.right, a.right)) - bounds.left;
      const y1 = clamp(a.bottom - 1, left.top + 3, left.bottom - 3) - bounds.top;
      const x2 = (offRight ? right.left + 5 : b.left) - bounds.left;
      const y2 = clamp(b.top + b.height / 2, right.top + 3, right.bottom - 3) - bounds.top;
      // 先沿下劃線走向欄邊，再在留白處轉彎，避免穿過其他句子。
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      if (stacked) {
        const edge = bounds.width - 3 - Number(card.dataset.postSelect) * 1.5;
        const end = Math.min(right.right, b.right) - bounds.left;
        path.setAttribute('d', `M${x1} ${y1} H${edge} V${y2} H${end}`);
      } else {
        const edge = Math.max(x1, left.right - bounds.left - 12);
        const bend = (x2 - edge) * 0.45;
        path.setAttribute('d', `M${x1} ${y1} H${edge} C${edge + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`);
      }
      path.dataset.linkFor = card.dataset.postSelect;
      path.classList.toggle('is-active', card.classList.contains('is-active'));
      path.classList.toggle('is-praise', mark.classList.contains('praise'));
      paths.push(path);
    }
    svg.replaceChildren(...paths);
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  function select(event) {
    const fromText = event.target.closest('[data-post-mark]');
    const fromCard = event.target.closest('[data-post-select]');
    if (!fromText && !fromCard) return;
    const index = fromText ? fromText.dataset.postMark : fromCard.dataset.postSelect;
    for (const card of cards) {
      const active = card.dataset.postSelect === index;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', String(active));
    }
    for (const mark of marks) mark.classList.toggle('is-active', mark.dataset.postMark === index);
    const pair = pairs.find(item => item.card.dataset.postSelect === index);
    if (pair) {
      const target = fromText ? pair.card : pair.mark;
      target.scrollIntoView({block: 'nearest', inline: 'nearest'});
    }
    schedule();
  }
  const keydown = event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-post-mark]')) {
      event.preventDefault();
      select(event);
    }
  };
  const events = new AbortController();
  const options = {signal: events.signal};
  essay.addEventListener('click', select, options);
  essay.addEventListener('keydown', keydown, options);
  notes.addEventListener('click', select, options);
  for (const element of [essay, notes]) element.addEventListener('scroll', schedule, {...options, passive: true});
  window.addEventListener('resize', schedule, options);
  const observer = new ResizeObserver(schedule);
  for (const element of [workspace, essay, notes, ...essay.querySelectorAll('img')]) observer.observe(element);
  schedule();
  return () => {
    events.abort();
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
};

window.bindStudentScorePost = root => {
  const workspace = root.querySelector('.writing-report-post-workspace');
  return window.bindReportLinks(workspace, workspace?.querySelector('.writing-report-post-essay-text'),
    workspace?.querySelector('.writing-report-post-notes'));
};
