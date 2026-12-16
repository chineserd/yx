/* Student report reuses the teacher post-guidance markup and links notes to essay spans. */
window.bindStudentScorePost = root => {
  const workspace = root.querySelector('.writing-report-post-workspace');
  const links = workspace?.querySelector('.writing-report-post-links');
  if (!workspace || !links) return () => {};
  const essay = workspace.querySelector('.writing-report-post-essay-text');
  const notes = workspace.querySelector('.writing-report-post-notes');
  let frame = 0;
  const draw = () => {
    frame = 0;
    if (!workspace.offsetWidth) return;
    const bounds = workspace.getBoundingClientRect();
    links.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    const paths = [];
    workspace.querySelectorAll('[data-post-select]').forEach((card, index) => {
      const mark = workspace.querySelector(`[data-post-mark="${index}"]`);
      if (!mark) return;
      const a = mark.getBoundingClientRect();
      const b = card.getBoundingClientRect();
      const left = essay.getBoundingClientRect();
      const right = notes.getBoundingClientRect();
      if (a.bottom < left.top || a.top > left.bottom || b.bottom < right.top || b.top > right.bottom) return;
      const x1 = Math.min(a.right, left.right) - bounds.left;
      const y1 = Math.max(left.top, Math.min(left.bottom, a.top + a.height / 2)) - bounds.top;
      const x2 = b.left - bounds.left;
      const y2 = Math.max(right.top, Math.min(right.bottom, b.top + b.height / 2)) - bounds.top;
      const bend = Math.max(18, (x2 - x1) * .42);
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`);
      if (mark.classList.contains('is-active')) path.setAttribute('class', 'is-active');
      paths.push(path);
    });
    links.replaceChildren(...paths);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const select = (index, fromEssay) => {
    const card = workspace.querySelector(`[data-post-select="${index}"]`);
    const mark = workspace.querySelector(`[data-post-mark="${index}"]`);
    workspace.querySelectorAll('[data-post-select]').forEach(item => {
      const active = item === card;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    workspace.querySelectorAll('[data-post-mark]').forEach(item => item.classList.toggle('is-active', item === mark));
    (fromEssay ? card : mark || card)?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    schedule();
  };
  workspace.querySelectorAll('[data-post-select]').forEach(card => card.addEventListener('click', () => select(card.dataset.postSelect, false)));
  workspace.querySelectorAll('[data-post-mark]').forEach(mark => {
    mark.addEventListener('click', () => select(mark.dataset.postMark, true));
    mark.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        select(mark.dataset.postMark, true);
      }
    });
  });
  essay.addEventListener('scroll', schedule, { passive: true });
  notes.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
  observer?.observe(workspace);
  schedule();
  return () => {
    if (frame) cancelAnimationFrame(frame);
    essay.removeEventListener('scroll', schedule);
    notes.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    observer?.disconnect();
  };
};
