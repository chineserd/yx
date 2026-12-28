(() => {
  const current = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
  const links = [
    ['admin.html', '後台'],
    ['index.html?screen=home', '學生／家長端'],
    ['流程图.html', '流程圖'],
    ['PRD.html', 'PRD']
  ];
  const nav = document.createElement('nav');
  nav.className = 'review-nav';
  nav.setAttribute('aria-label', '原型評審導航');
  const overviewHref = location.protocol === 'file:'
    ? 'http://macbook-pro-3.local:8770/'
    : location.port === '8770' ? new URL('/', location.origin).href : '../';
  nav.innerHTML = '<div class="review-title"><small>需求名稱</small><strong>分享贈堂－App 首頁彈窗與投放配置</strong></div>' +
    links.map(([url, label]) => `<a href="${url}" ${url.split('?')[0] === current ? 'aria-current="page"' : ''}>${label}</a>`).join('') +
    '<a class="review-history" href="' + overviewHref + '">← 返回原型汇总</a>';
  document.body.prepend(nav);
  document.body.classList.add('has-review-nav');
  if (current === 'admin.html') document.body.classList.add('review-admin');
  if (current === 'index.html') document.body.classList.add('review-app');
})();
