(() => {
  const key = 'chineserd-share-gift-home-popup-v2';
  const legacyKey = 'chineserd-share-gift-home-popup-v1';
  const layer = document.getElementById('homePopup');
  const close = document.getElementById('closeHomePopup');
  const share = document.getElementById('openShareFromPopup');
  const posterPreview = document.getElementById('homePopupPoster');
  const phone = document.getElementById('phone');
  const studentId = phone.dataset.studentId;
  const statePrefix = `chineserd-share-gift-home-popup-v2:${studentId}:`;
  let previousFocus = null;
  let shownDate = '';
  let clickedShareMonth = '';

  function period() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en', {
      timeZone: 'Asia/Hong_Kong', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).map(part => [part.type, part.value]));
    return { day: Number(parts.day), date: `${parts.year}-${parts.month}-${parts.day}`, month: `${parts.year}-${parts.month}` };
  }

  function stored(key) {
    try { return localStorage.getItem(key) === '1'; } catch (_) { return false; }
  }

  function remember(key) {
    try { localStorage.setItem(key, '1'); } catch (_) {}
  }

  function eligible() {
    const current = period();
    const pending = Number(phone.dataset.pendingShareLessons);
    if (current.day < 1 || current.day > 10 || !Number.isFinite(pending) || pending <= 0) return false;
    if (clickedShareMonth === current.month || stored(`${statePrefix}share:${current.month}`)) return false;
    if (shownDate === current.date || stored(`${statePrefix}shown:${current.date}`)) return false;
    return true;
  }

  function readConfig() {
    let legacy = null;
    let saved = null;
    try { legacy = JSON.parse(localStorage.getItem(legacyKey) || 'null'); } catch (_) {}
    try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) {}
    const config = { ...window.SharePopupCopySeed, ...(legacy || {}), ...(saved || {}) };
    const params = new URLSearchParams(location.search);
    const previewTitle = params.get('popupTitle');
    const previewBody = params.get('popupBody');
    if (previewTitle !== null && previewBody !== null) {
      config.title = previewTitle.trim();
      config.body = previewBody.trim();
    }
    return config;
  }

  window.SharePopupConfig = readConfig();

  function hide() {
    if (layer.hidden) return;
    layer.hidden = true;
    document.querySelectorAll('#phone .screen').forEach(screen => { screen.inert = false; });
    previousFocus?.focus();
  }

  function show(previewRefresh = false) {
    if (!previewRefresh && !eligible()) return;
    const config = readConfig();
    window.SharePopupConfig = config;
    if (config.enabled === false || !config.title?.trim() || !config.body?.trim() || !config.posterImage) return;
    previousFocus = document.activeElement;
    document.getElementById('homePopupTitle').textContent = config.title;
    document.getElementById('homePopupBody').textContent = config.body;
    posterPreview.src = config.posterImage;
    posterPreview.alt = '分享贈堂海報';
    document.querySelectorAll('#phone .screen').forEach(screen => { screen.inert = true; });
    layer.hidden = false;
    shownDate = period().date;
    remember(`${statePrefix}shown:${shownDate}`);
    close.focus();
  }

  close.addEventListener('click', hide);
  share.addEventListener('click', () => {
    hide();
    const first = document.querySelector('.poster-thumb-btn');
    first.dataset.poster = window.SharePopupConfig.posterImage;
    first.querySelector('img').src = window.SharePopupConfig.posterImage;
    selectPoster(document.querySelector('.poster-thumb-btn'));
    showScreen('share');
  });
  layer.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); hide(); }
    if (event.key !== 'Tab') return;
    const controls = [close, share];
    if (event.shiftKey && document.activeElement === controls[0]) {
      event.preventDefault(); controls[1].focus();
    } else if (!event.shiftKey && document.activeElement === controls[1]) {
      event.preventDefault(); controls[0].focus();
    }
  });
  window.addEventListener('app-screen', event => {
    hide();
    if (event.detail === 'home') show();
  });
  window.addEventListener('storage', event => {
    if (event.key === key && document.querySelector('.screen.home-page.active')) show();
  });
  window.addEventListener('poster-share-click', () => {
    clickedShareMonth = period().month;
    remember(`${statePrefix}share:${clickedShareMonth}`);
  });
  // 原型預覽：重新整理首頁可重看彈窗，不改變同次訪問的頻控與正式業務規則。
  if (document.querySelector('.screen.home-page.active')) show(true);
})();
