(() => {
  const key = 'chineserd-share-gift-home-popup-v2';
  const legacyKey = 'chineserd-share-gift-home-popup-v1';
  const title = document.getElementById('homePopupTitleInput');
  const body = document.getElementById('homePopupBodyInput');
  const bodyCount = document.getElementById('homePopupBodyCount');
  const enabled = document.getElementById('homePopupEnabledInput');
  const imageInput = document.getElementById('homePopupPosterInput');
  const imagePreview = document.getElementById('homePopupPosterPreview');
  const status = document.getElementById('homePopupSaveStatus');
  const listStatus = document.getElementById('popupListStatus');
  const list = document.getElementById('popupList');
  const editor = document.getElementById('popupEditor');
  const previewLink = document.querySelector('.home-popup-actions a');
  let posterImage = '';
  let saved = null;

  function read(keyName) {
    try { return JSON.parse(localStorage.getItem(keyName) || 'null'); } catch (_) { return null; }
  }

  function current() {
    return { title: title.value.trim(), body: body.value.trim(), posterImage, enabled: enabled.checked };
  }

  function hasUnsavedChanges() {
    return JSON.stringify(current()) !== JSON.stringify(saved);
  }

  function updateBodyCount() {
    const length = body.value.length;
    bodyCount.textContent = `${length}/100`;
    bodyCount.parentElement.classList.toggle('over-limit', length > 100);
  }

  function showStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('error', isError);
  }

  function updateList() {
    listStatus.textContent = saved.enabled ? '已啟用' : '已停用';
  }

  const initial = { ...window.SharePopupCopySeed, ...(read(legacyKey) || {}), ...(read(key) || {}) };
  title.value = initial.title || '';
  body.value = initial.body || '';
  updateBodyCount();
  posterImage = initial.posterImage || window.SharePopupCopySeed.posterImage;
  enabled.checked = initial.enabled !== false;
  imagePreview.src = posterImage;
  saved = current();
  updateList();
  previewLink.href = new URL('index.html?screen=home', location.href).href;

  function openEditor() {
    list.hidden = true;
    editor.hidden = false;
    const url = new URL(location.href);
    url.searchParams.set('modal', 'config');
    history.replaceState(null, '', url.href);
    title.focus();
  }
  function backToList() {
    if (!editor.hidden && hasUnsavedChanges()) {
      if (!confirm('配置尚未保存，確定返回彈窗列表？')) return;
      title.value = saved.title;
      body.value = saved.body;
      updateBodyCount();
      posterImage = saved.posterImage;
      imagePreview.src = saved.posterImage;
      enabled.checked = saved.enabled;
      imageInput.value = '';
      showStatus('');
    }
    editor.hidden = true;
    list.hidden = false;
    const url = new URL(location.href);
    url.searchParams.delete('modal');
    history.replaceState(null, '', url.href);
    document.getElementById('editPopup').focus();
  }
  document.getElementById('editPopup').addEventListener('click', openEditor);
  document.getElementById('backToPopupList').addEventListener('click', backToList);
  document.querySelectorAll('.side-nav button,.page-tabs button').forEach(button => button.addEventListener('click', backToList));
  if (new URLSearchParams(location.search).get('modal') === 'config') openEditor();
  imageInput.addEventListener('change', () => {
    const file = imageInput.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      showStatus('請選擇 PNG 或 JPEG 圖片', true);
      imageInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      posterImage = String(reader.result);
      imagePreview.src = posterImage;
      showStatus('圖片已選擇，請保存配置');
    };
    reader.onerror = () => showStatus('圖片讀取失敗，請重新選擇', true);
    reader.readAsDataURL(file);
  });
  document.getElementById('saveHomePopupCopy').addEventListener('click', () => {
    const next = current();
    if (body.value.length > 100) {
      showStatus('彈窗正文不可超過 100 字', true);
      body.focus();
      return;
    }
    if (!next.title || !next.body || !next.posterImage) {
      showStatus('請填寫標題、正文並選擇海報', true);
      (!next.title ? title : !next.body ? body : imageInput).focus();
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(next));
      saved = next;
      updateList();
      showStatus('已保存');
    } catch (_) {
      showStatus('本地保存失敗，請檢查圖片大小後重試', true);
    }
  });
  [title, body, enabled].forEach(field => field.addEventListener('input', () => showStatus('')));
  body.addEventListener('input', updateBodyCount);
  window.addEventListener('beforeunload', event => {
    if (!editor.hidden && hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
})();
