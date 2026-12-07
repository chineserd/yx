(() => {
  if (location.protocol !== 'file:') return;
  const page = location.pathname.endsWith('/admin.html') ? 'admin.html' : 'index.html';
  location.replace(`http://macbook-pro-3.local:8770/share-popup/${page}${location.search}${location.hash}`);
})();
