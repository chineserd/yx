import { getDocument, GlobalWorkerOptions } from './assets/pdfjs/pdf.min.js';

GlobalWorkerOptions.workerSrc = new URL('./assets/pdfjs/pdf.worker.min.js', import.meta.url).href;

async function pageThumbnail(item, maxSide = 560, crop = 1) {
  const image = new Image();
  image.src = item.url;
  await image.decode();
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);
  const turn = item.rotation % 180 !== 0;
  const canvas = document.createElement('canvas');
  canvas.width = turn ? height : width;
  const fullHeight = turn ? width : height;
  canvas.height = Math.ceil(fullHeight * crop);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, fullHeight / 2);
  ctx.rotate(item.rotation * Math.PI / 180);
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  return canvas.toDataURL('image/jpeg', crop === 1 ? 0.66 : 0.88);
}

export function mountEssayOrientation(root, { onReview, loadDefault = true, reviewLabel = "下一步：核查並提交", submitButton, onProgress, stopButton, onRecognize, groupFiles = true, statusElement } = {}) {
  const lifetime = new AbortController();
  const listen = (target, type, handler) => target.addEventListener(type, handler, { signal: lifetime.signal });
  const dropzone = root.querySelector('#import-dropzone');
  const fileInput = root.querySelector('#import-files');
  const fileGrid = root.querySelector('#import-grid');
  const warning = root.querySelector('#import-warning');
  const warningText = root.querySelector('#import-warning-text');
  const submit = submitButton || root.querySelector('#import-submit');
  const review = root.querySelector('#import-review');
  const actionNote = statusElement || root.querySelector('#import-action-note');
  const scenarioButtons = [...root.querySelectorAll('[data-import-scenario]')];
  const scenarioFiles = {
    images: [
      ['landscape-1.jpg', '作文原稿-01.jpg'], ['portrait-1.jpg', '作文原稿-02.jpg'],
      ['portrait-2.jpg', '作文原稿-03.jpg'], ['landscape-2.jpg', '作文原稿-04.jpg'],
      ['portrait-3.jpg', '作文原稿-05.jpg'], ['landscape-3.jpg', '作文原稿-06.jpg'],
      ['portrait-4.jpg', '作文原稿-07.jpg']
    ],
    pdf: [['essay-scans.pdf', '作文掃描合併.pdf']]
  };
  let nextFileId = 1;
  let importing = false;
  let reading = false;
  let preparing = false;
  let attempt = null;
  let fileErrors = [];
  let essayFiles = [];
  let scenarioRequest = 0;
  let previewId = null;
  let previewReturnFocus = null;

  function clearEssayFiles() {
    essayFiles.forEach(item => { if (item.url?.startsWith('blob:')) URL.revokeObjectURL(item.url); });
    essayFiles = [];
  }

  function setScenario(name) {
    scenarioButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.importScenario === name)));
  }

  const isLandscape = item => (item.rotation % 180 === 0 ? item.width > item.height : item.height > item.width);
  const needsReview = item => !item.confirmed && (isLandscape(item) || item.needsManualCheck || item.rotation !== 0);
  const safe = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const sizeLabel = bytes => bytes < 10240 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

  function renderCard(item) {
    const attention = needsReview(item);
    const landscape = isLandscape(item);
    const status = attention ?
      item.kind === 'pdf' && item.needsManualCheck && !landscape && item.rotation === 0 ? '掃描頁・請核對方向' :
      item.kind === 'pdf' ? (landscape ? '橫向 PDF 頁面・請調整' : '已旋轉・請核對方向') :
      landscape ? '橫向圖片・請調整' : '已旋轉・請核對方向' :
      !groupFiles ? '待導入' : item.confirmed ? '方向已確認' : item.kind === 'pdf' ? '直向 PDF 頁面・方向正確' : '直向圖片・方向正確';
    const label = item.kind === 'pdf' ? `${item.sourceName}・第 ${item.pageNumber} 頁` : item.name;
    return `<article class="import-card${attention ? ' landscape' : ''}${item.kind === 'pdf' ? ' pdf-page' : ''}" data-file-id="${item.id}">
      <button class="import-remove" type="button" data-remove="${item.id}" aria-label="移除${safe(label)}">×</button>
      <button class="import-thumb import-thumb-button${item.rotation % 180 ? ' rotated' : ''}" type="button" data-preview="${item.id}" aria-label="預覽${safe(label)}" style="--rotation:${item.rotation}deg"><img src="${item.url}" alt="${safe(label)}預覽"></button>
      <strong title="${safe(label)}">${safe(label)}</strong><small>${item.kind === 'pdf' ? 'PDF 頁面' : sizeLabel(item.sourceSize)}</small>
      <div class="orientation">${status}</div>
      <div class="rotate-controls"><button type="button" data-rotate-left="${item.id}" aria-label="向左旋轉">↶ ${groupFiles ? '向左旋轉' : '向左'}</button><button type="button" data-rotate-right="${item.id}" aria-label="向右旋轉">↷ ${groupFiles ? '向右旋轉' : '向右'}</button></div>
      ${attention && (item.kind === 'pdf' || !landscape) ? `<button type="button" class="confirm-orientation" data-confirm="${item.id}">方向正確，確認此${item.kind === 'pdf' ? '頁' : '張'}</button>` : ''}
    </article>`;
  }

  function renderGroup(id, title, items, unit, emptyText) {
    const tone = id === 'pending' ? 'pending' : 'ready';
    return `<section id="import-${id}" class="import-group import-group-${tone}" aria-label="${title}">
      <div class="import-group-head"><h3>${title}</h3><span>${items.length} ${unit}</span></div>
      ${items.length ? `<div class="import-card-grid">${items.map(renderCard).join('')}</div>` : `<p class="import-group-empty">${emptyText}</p>`}
    </section>`;
  }

  function drawImport() {
    const pending = essayFiles.filter(needsReview);
    const ready = essayFiles.filter(item => !needsReview(item));
    const sources = new Map(essayFiles.map(item => [item.sourceKey, item.sourceSize]));
    const fileCount = sources.size;
    const pageCount = essayFiles.length;
    const allImages = pageCount > 0 && essayFiles.every(item => item.kind === 'image');
    const allPdf = pageCount > 0 && essayFiles.every(item => item.kind === 'pdf');
    const unit = allImages ? '張圖片' : allPdf ? '頁' : '項';
    const landscapePdf = pending.filter(item => item.kind === 'pdf' && isLandscape(item)).length;
    const landscapeImages = pending.filter(item => item.kind === 'image' && isLandscape(item)).length;
    const rotatedImages = pending.filter(item => item.kind === 'image' && !isLandscape(item)).length;
    const scanPages = pending.filter(item => item.kind === 'pdf' && !isLandscape(item) && item.needsManualCheck).length;
    const rotatedPdfPages = pending.filter(item => item.kind === 'pdf' && !isLandscape(item) && !item.needsManualCheck).length;

    const pageTotal = groupFiles || pageCount !== fileCount ? `・${pageCount} ${unit}` : '';
    root.querySelector('#import-count').textContent = `${fileErrors.length ? '已讀取' : '共'} ${fileCount} 個文件${pageTotal}${fileErrors.length ? `；${fileErrors.length} 個文件讀取失敗` : ''}`;
    root.querySelector('#import-size').textContent = `合計 ${sizeLabel([...sources.values()].reduce((sum, size) => sum + size, 0))}`;
    warning.hidden = !pending.length || importing;
    const notes = [];
    if (landscapePdf) notes.push(`${landscapePdf} 頁橫向 PDF`);
    if (landscapeImages) notes.push(`${landscapeImages} 張橫向圖片`);
    if (rotatedImages) notes.push(`${rotatedImages} 張已旋轉圖片待核對`);
    if (scanPages) notes.push(`${scanPages} 頁直向掃描 PDF 待核對`);
    if (rotatedPdfPages) notes.push(`${rotatedPdfPages} 頁已旋轉 PDF 待核對`);
    warningText.textContent = pending.length ? `有 ${notes.join('、')}。請${allImages ? '逐張' : '逐頁'}預覽，旋轉或確認方向正確後再導入。` : '';
    actionNote.textContent = reading ? '正在讀取文件，請稍候…' :
      fileErrors.length ? `有 ${fileErrors.length} 個文件讀取失敗，請移除或重新上傳` :
      pending.length ? groupFiles ? `仍有 ${pending.length} ${unit}待調整或核對` : '請先確認標記文件的方向' :
      pageCount ? groupFiles ? `已核對 ${pageCount} ${unit}，可繼續導入` : `已選擇 ${fileCount} 個文件，確認無誤後點擊「導入並識別」。` : '請先選擇作文文件';
    submit.disabled = preparing || reading || !pageCount || pending.length > 0 || fileErrors.length > 0;
    submit.textContent = importing ? '返回調整' : onReview ? reviewLabel : '導入並識別';
    fileGrid.hidden = importing;
    dropzone.hidden = importing;
    review.hidden = !importing;

    fileGrid.innerHTML = pageCount || fileErrors.length ? [
      groupFiles && pageCount ? renderGroup('pending', '待調整或核對', pending, unit, '沒有待處理項目') : '',
      fileErrors.length ? `<section id="import-failed" class="import-group import-group-failed" role="alert" aria-label="讀取失敗">
        <div class="import-group-head"><h3>讀取失敗</h3><span>${fileErrors.length} 個文件</span></div>
        <div class="import-error-list">${fileErrors.map(error => `<div class="import-error-item"><strong>${safe(error.name)}</strong><span>${safe(error.reason)}</span><button type="button" data-remove-error="${error.id}" aria-label="移除${safe(error.name)}">移除</button></div>`).join('')}</div>
      </section>` : '',
      pageCount ? groupFiles
        ? renderGroup('ready', '可導入', ready, unit, '尚無可導入項目')
        : `<div class="import-card-grid import-card-grid-flat">${essayFiles.map(renderCard).join('')}</div>` : ''
    ].join('') : '';

    review.innerHTML = importing ? `<h3>核查並提交</h3><p>${fileCount} 個文件、${pageCount} ${unit}已核對方向。請繼續核對學生與作文頁面。</p><ul>${essayFiles.map(item => `<li>${safe(item.kind === 'pdf' ? `${item.sourceName}・第 ${item.pageNumber} 頁` : item.name)}：方向已確認</li>`).join('')}</ul>` : '';
    root.querySelectorAll('.import-steps span').forEach((span, index) => span.classList.toggle('active', index === (importing ? 2 : 0)));
    if (previewId !== null) renderPreview();
  }

  function imageDimensions(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => resolve({ url, width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('圖片無法讀取')); };
      image.src = url;
    });
  }

  function thumbnailBlob(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PDF 預覽無法產生')), 'image/jpeg', 0.86));
  }

  async function readPdf(file, sourceKey) {
    const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true });
    const pdf = await task.promise;
    const pages = [];
    try {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const original = page.getViewport({ scale: 1 });
        const scale = Math.min(1, 700 / Math.max(original.width, original.height));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        let needsManualCheck = false;
        try {
          const text = await page.getTextContent();
          needsManualCheck = !text.items.some(item => item.str?.trim());
        } catch { needsManualCheck = true; }
        const url = URL.createObjectURL(await thumbnailBlob(canvas));
        pages.push({
          id: nextFileId++, sourceKey, sourceName: file.name,
          name: `${file.name}・第 ${pageNumber} 頁`, pageNumber,
          kind: 'pdf', sourceSize: file.size, width: original.width,
          height: original.height, rotation: 0, confirmed: false,
          needsManualCheck, url
        });
        page.cleanup();
      }
      if (!pages.length) throw new Error('PDF 沒有可讀取的頁面');
      return pages;
    } catch (error) {
      pages.forEach(page => URL.revokeObjectURL(page.url));
      throw error;
    } finally {
      await pdf.destroy();
    }
  }

  async function addFiles(files) {
    if (reading || preparing) return;
    reading = true;
    const selected = [...files];
    if (selected.length && essayFiles.some(item => item.sample)) clearEssayFiles();
    drawImport();
    for (const file of selected) {
      if (lifetime.signal.aborted) return;
      const sourceKey = `file-${nextFileId++}`;
      try {
        if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
          essayFiles.push(...await readPdf(file, sourceKey));
        } else if (/^image\/(jpeg|png)$/.test(file.type) || /\.(jpe?g|png)$/i.test(file.name)) {
          const dimensions = await imageDimensions(file);
          essayFiles.push({ id: nextFileId++, sourceKey, sourceName: file.name,
            name: file.name, kind: 'image', sourceSize: file.size, file,
            rotation: 0, confirmed: false, needsManualCheck: dimensions.width > dimensions.height, ...dimensions });
        } else {
          throw new Error('只支援 PDF、JPG、JPEG 或 PNG');
        }
        fileErrors = fileErrors.filter(error => error.name !== file.name);
      } catch (error) {
        const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
        const detail = error?.name === 'PasswordException' ? 'PDF 已加密，請先解除密碼保護。' :
          isPdf ? 'PDF 無法開啟，請確認文件完整且未損壞。' :
          error.message || '文件無法讀取，請重新選擇。';
        fileErrors = fileErrors.filter(item => item.name !== file.name);
        fileErrors.push({ id: nextFileId++, name: file.name, reason: detail });
      }
      if (lifetime.signal.aborted) {
        clearEssayFiles();
        return;
      }
      drawImport();
    }
    reading = false;
    drawImport();
  }

  async function loadScenario(name) {
    if (reading || preparing || !scenarioFiles[name]) return;
    const requestId = ++scenarioRequest;
    closePreview();
    clearEssayFiles();
    importing = false;
    fileErrors = [];
    setScenario(name);
    reading = true;
    drawImport();
    try {
      const files = await Promise.all(scenarioFiles[name].map(async ([filename, displayName]) => {
        const response = await fetch(new URL(`./assets/import-scenarios/${filename}`, import.meta.url));
        if (!response.ok) throw new Error(`${displayName} 無法讀取`);
        return new File([await response.blob()], displayName, { type: filename.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg' });
      }));
      if (lifetime.signal.aborted || requestId !== scenarioRequest) return;
      reading = false;
      await addFiles(files);
      essayFiles.forEach(item => { item.sample = true; });
    } catch (error) {
      reading = false;
      if (lifetime.signal.aborted) return;
      fileErrors.push({ id: nextFileId++, name: '預覽文件', reason: error.message });
      drawImport();
    }
  }

  const previewDialog = document.createElement('dialog');
  previewDialog.id = 'import-preview';
  previewDialog.className = 'import-preview';
  previewDialog.setAttribute('aria-label', '作文文件預覽');
  previewDialog.innerHTML = `<div class="import-preview-head"><div><strong id="import-preview-title"></strong><span id="import-preview-position"></span></div><button type="button" data-preview-close aria-label="關閉預覽">×</button></div>
    <div class="import-preview-body"><button type="button" data-preview-prev aria-label="上一張">‹<span>上一張</span></button><div class="import-preview-stage"><canvas id="import-preview-canvas" role="img" aria-label="作文頁面放大預覽"></canvas></div><button type="button" data-preview-next aria-label="下一張"><span>下一張</span>›</button></div>
    <div class="import-preview-foot"><span id="import-preview-status"></span><div><button type="button" data-preview-left>↶ 向左旋轉</button><button type="button" data-preview-right>↷ 向右旋轉</button><button type="button" class="confirm-orientation" data-preview-confirm hidden>方向正確，確認此頁</button></div></div>`;
  root.append(previewDialog);
  const previewCanvas = previewDialog.querySelector('#import-preview-canvas');
  let previewDrawToken = 0;

  function closePreview() {
    if (!previewDialog.open) return;
    previewDialog.close();
  }

  function openPreview(id, trigger) {
    if (!essayFiles.some(item => item.id === id)) return;
    previewId = id;
    previewReturnFocus = trigger;
    previewDialog.showModal();
    renderPreview();
  }

  async function renderPreview() {
    if (!previewDialog.open || previewId === null) return;
    const index = essayFiles.findIndex(item => item.id === previewId);
    if (index < 0) { closePreview(); return; }
    const item = essayFiles[index];
    const label = item.kind === 'pdf' ? `${item.sourceName}・第 ${item.pageNumber} 頁` : item.name;
    previewDialog.querySelector('#import-preview-title').textContent = label;
    previewDialog.querySelector('#import-preview-position').textContent = `${index + 1} / ${essayFiles.length} ${item.kind === 'pdf' ? '頁' : '張'}`;
    const navigationUnit = item.kind === 'pdf' ? '頁' : '張';
    for (const [direction, word] of [['prev', '上一'], ['next', '下一']]) {
      const button = previewDialog.querySelector(`[data-preview-${direction}]`);
      button.setAttribute('aria-label', `${word}${navigationUnit}`);
      button.querySelector('span').textContent = `${word}${navigationUnit}`;
    }
    previewDialog.querySelector('#import-preview-status').textContent = needsReview(item) ?
      isLandscape(item) ? '橫向內容・請旋轉或核對' : item.kind === 'pdf' && item.needsManualCheck && item.rotation === 0 ? '掃描頁・請核對方向' : '已旋轉・請核對方向' : '方向已核對，可導入';
    previewDialog.querySelector('[data-preview-prev]').disabled = index === 0;
    previewDialog.querySelector('[data-preview-next]').disabled = index === essayFiles.length - 1;
    previewDialog.querySelector('[data-preview-confirm]').hidden = !needsReview(item) || (item.kind === 'image' && isLandscape(item));
    previewDialog.querySelector('[data-preview-confirm]').textContent = `方向正確，確認此${item.kind === 'pdf' ? '頁' : '張'}`;

    const token = ++previewDrawToken;
    const image = new Image();
    image.src = item.url;
    try { await image.decode(); } catch { return; }
    if (token !== previewDrawToken || !previewDialog.open) return;
    const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.round(image.naturalWidth * scale);
    const height = Math.round(image.naturalHeight * scale);
    const quarterTurn = item.rotation % 180 !== 0;
    previewCanvas.width = quarterTurn ? height : width;
    previewCanvas.height = quarterTurn ? width : height;
    const context = previewCanvas.getContext('2d');
    context.translate(previewCanvas.width / 2, previewCanvas.height / 2);
    context.rotate(item.rotation * Math.PI / 180);
    context.drawImage(image, -width / 2, -height / 2, width, height);
    previewCanvas.setAttribute('aria-label', `${label}，${item.rotation} 度`);
  }

  function rotateItem(item, amount) {
    item.rotation = (item.rotation + amount + 360) % 360;
    item.confirmed = false;
    drawImport();
  }

  listen(previewDialog, 'click', event => {
    if (event.target === previewDialog || event.target.closest('[data-preview-close]')) closePreview();
    if (event.target.closest('[data-preview-prev]')) { previewId = essayFiles[essayFiles.findIndex(item => item.id === previewId) - 1]?.id ?? previewId; renderPreview(); }
    if (event.target.closest('[data-preview-next]')) { previewId = essayFiles[essayFiles.findIndex(item => item.id === previewId) + 1]?.id ?? previewId; renderPreview(); }
    const item = essayFiles.find(file => file.id === previewId);
    if (!item) return;
    if (event.target.closest('[data-preview-left]')) rotateItem(item, 270);
    if (event.target.closest('[data-preview-right]')) rotateItem(item, 90);
    if (event.target.closest('[data-preview-confirm]')) { item.confirmed = true; drawImport(); }
  });
  listen(previewDialog, 'keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = essayFiles.findIndex(item => item.id === previewId);
    const next = essayFiles[index + (event.key === 'ArrowLeft' ? -1 : 1)];
    if (next) { event.preventDefault(); previewId = next.id; renderPreview(); }
  });
  listen(previewDialog, 'close', () => {
    previewDrawToken++;
    const returnTarget = root.querySelector(`[data-preview="${previewId}"]`);
    (returnTarget || (previewReturnFocus?.isConnected ? previewReturnFocus : null))?.focus();
    previewId = null;
    previewReturnFocus = null;
  });
  if (!onReview) listen(window, 'prototype-point-change', event => { if (event.detail.id !== 'landscape-import') closePreview(); });

  listen(dropzone, 'click', event => { if (event.target !== fileInput) fileInput.click(); });
  listen(dropzone, 'keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); } });
  listen(fileInput, 'change', event => { setScenario(''); addFiles(event.target.files); fileInput.value = ''; });
  listen(dropzone, 'dragover', event => { event.preventDefault(); dropzone.classList.add('drag-over'); });
  listen(dropzone, 'dragleave', () => dropzone.classList.remove('drag-over'));
  listen(dropzone, 'drop', event => { event.preventDefault(); dropzone.classList.remove('drag-over'); setScenario(''); addFiles(event.dataTransfer.files); });
  scenarioButtons.forEach(button => listen(button, 'click', () => loadScenario(button.dataset.importScenario)));
  if (stopButton) listen(stopButton, 'click', () => attempt?.abort());
  listen(fileGrid, 'click', event => {
    if (preparing) return;
    const previewButton = event.target.closest('[data-preview]');
    const rotate = event.target.closest('[data-rotate-left],[data-rotate-right]');
    const confirm = event.target.closest('[data-confirm]');
    const remove = event.target.closest('[data-remove]');
    const removeError = event.target.closest('[data-remove-error]');
    if (previewButton) openPreview(Number(previewButton.dataset.preview), previewButton);
    if (rotate) {
      const id = Number(rotate.dataset.rotateLeft || rotate.dataset.rotateRight);
      const item = essayFiles.find(file => file.id === id);
      if (!item) return;
      rotateItem(item, rotate.hasAttribute('data-rotate-left') ? 270 : 90);
    }
    if (confirm) {
      const item = essayFiles.find(file => file.id === Number(confirm.dataset.confirm));
      if (!item) return;
      item.confirmed = true;
      drawImport();
    }
    if (remove) {
      const id = Number(remove.dataset.remove);
      const item = essayFiles.find(file => file.id === id);
      if (item?.url && !item.sample) URL.revokeObjectURL(item.url);
      essayFiles = essayFiles.filter(file => file.id !== id);
      drawImport();
    }
    if (removeError) {
      fileErrors = fileErrors.filter(error => error.id !== Number(removeError.dataset.removeError));
      drawImport();
    }
  });
  listen(submit, 'click', async () => {
    if (submit.disabled) return;
    if (!onReview) {
      importing = !importing;
      drawImport();
      return;
    }
    preparing = true;
    submit.disabled = true;
    attempt = new AbortController();
    const { signal } = attempt;
    const uploading = essayFiles.slice();
    const previews = uploading.slice(0, 3).map(item => item.url);
    const wait = () => new Promise(resolve => setTimeout(resolve, Math.max(32, Math.min(480, 1500 / uploading.length))));
    try {
      const sources = new Map();
      const preparedPages = [];
      for (const [index, item] of uploading.entries()) {
        if (signal.aborted || lifetime.signal.aborted) return;
        onProgress?.({ done: index, total: uploading.length, previews });
        if (!sources.has(item.sourceKey)) sources.set(item.sourceKey, { key: item.sourceKey, name: item.sourceName, kind: item.kind, pages: [] });
        const pages = sources.get(item.sourceKey).pages;
        const page = { name: item.name, src: await pageThumbnail(item) };
        pages.push(page);
        preparedPages.push(page);
        if (onProgress) await wait();
      }
      if (!signal.aborted && !lifetime.signal.aborted) {
        onProgress?.({ done: uploading.length, total: uploading.length, previews, recognizing: true });
        if (onRecognize) {
          const names = await onRecognize(uploading.length, index => pageThumbnail(uploading[index], 1800, 0.36), signal);
          names.forEach((name, index) => { preparedPages[index].recognizedName = name; });
        } else if (onProgress) await wait();
        if (!signal.aborted && !lifetime.signal.aborted) onReview([...sources.values()]);
      }
    } catch {
      if (!lifetime.signal.aborted) actionNote.textContent = '無法準備作文預覽，請重試。';
    } finally {
      preparing = false;
      attempt = null;
      if (!lifetime.signal.aborted) {
        onProgress?.(null);
        submit.disabled = false;
      }
    }
  });
  if (loadDefault) loadScenario('images');
  else drawImport();

  return () => {
    lifetime.abort();
    attempt?.abort();
    closePreview();
    clearEssayFiles();
    previewDialog.remove();
  };
}

const normalImport = document.querySelector('#landscape-import[data-point-page]');
if (normalImport) mountEssayOrientation(normalImport);
