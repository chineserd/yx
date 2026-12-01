(() => {
  const oldLabels = new Set([
    '歷史需求彙總頁',
    '歷史需求彙總',
    '历史需求汇总页',
    '历史需求汇总',
  ]);
  const newLabel = '← 返回原型汇总';
  const style = document.createElement('style');
  style.textContent = `
    a[data-overview-backlink="true"] {
      color: #3563ff !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      line-height: 20px !important;
      white-space: nowrap;
      text-decoration: none !important;
    }
    a[data-overview-backlink="true"]:hover,
    a[data-overview-backlink="true"]:focus-visible {
      text-decoration: underline !important;
    }
  `;
  document.head.appendChild(style);

  let scheduled = false;
  const updateLinks = () => {
    scheduled = false;
    for (const link of document.querySelectorAll('a')) {
      if (!oldLabels.has(link.textContent.trim())) continue;
      link.textContent = newLabel;
      link.setAttribute('aria-label', '返回原型汇总');
      link.dataset.overviewBacklink = 'true';
    }
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updateLinks);
  };
  schedule();
  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true,
  });
})();
