(() => {
  const nav = document.createElement('nav');
  nav.className = 'review-nav';
  nav.setAttribute('aria-label', '原型評審導航');
  nav.innerHTML = '<div class="review-title"><small>需求名稱</small><strong>分享贈堂－App 首頁彈窗與投放配置</strong></div>' +
    '<a aria-current="page" href="index.html">後台</a>' +
    '<a href="../../index.html?screen=home">學生／家長端</a>' +
    '<a href="../../流程图.html">流程圖</a>' +
    '<a href="../../PRD.html">PRD</a>' +
    '<a class="review-history" href="../../../">← 返回原型汇总</a>';
  document.body.prepend(nav);
  document.body.classList.add('has-review-nav', 'review-admin');
})();
