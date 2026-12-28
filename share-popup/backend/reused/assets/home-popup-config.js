(() => {
  const params = new URLSearchParams(location.search);
  const trigger = document.getElementById('openHomePopupConfig');
  // 原型用 URL 模擬角色授權；正式產品須由後台角色權限與接口共同校驗。
  const canConfigure = params.get('role') !== 'teacher' && params.get('popupPermission') !== 'off';
  if (params.get('role') === 'teacher') document.querySelector('.profile-card span').textContent = '班主任';
  trigger.hidden = !canConfigure;
  if (!canConfigure) return;

  const key = 'chineserd-share-gift-home-popup-v2';
  const previewKey = 'chineserd-share-gift-home-popup-preview-v1';
  const ruleDefaults = { startDay: 1, endDay: 10, minPendingLessons: 1, frequency: 'daily' };
  const firstPoster = window.PosterContent?.read()?.[0]?.image || 'assets/可分享海报/暑假中文陪学.png';
  const defaults = { enabled: true, title: '分享贈堂', body: '選擇海報去分享。', posterImage: firstPoster, rules: ruleDefaults };
  function read(keyName) {
    try { return JSON.parse(localStorage.getItem(keyName) || 'null') || {}; } catch { return {}; }
  }
  let saved = { ...defaults, ...read('chineserd-share-gift-home-popup-v1'), ...read(key) };
  if (saved.body === '選擇海報和配套文案分享，透過專屬短鏈接或二維碼邀請好友諮詢。') saved.body = defaults.body;
  saved.rules = { ...ruleDefaults, ...(saved.rules || {}) };
  delete saved.rules.closeSuppress;
  delete saved.rules.stopAfterShare;
  let draft = structuredClone(saved);
  let selectedPoster = draft.posterImage;

  document.body.insertAdjacentHTML('beforeend', `
    <div id="homePopupBackdrop" class="home-popup-backdrop" hidden></div>
    <aside id="homePopupDrawer" class="home-popup-drawer" role="dialog" aria-modal="true" aria-labelledby="homePopupDrawerTitle" hidden>
      <header><h2 id="homePopupDrawerTitle">分享赠课提醒-首页弹窗配置</h2><button id="closeHomePopupDrawer" class="drawer-close" type="button" aria-label="关闭分享赠课提醒-首页弹窗配置">×</button></header>
      <div class="home-popup-config-body">
        <section class="home-popup-config-section"><h3><b>01</b> 投放状态</h3><div class="home-popup-status-row"><div><strong>启用首页弹窗</strong><p>关闭后，App 首页不展示本弹窗。</p></div><label class="home-popup-switch"><input id="homePopupEnabled" type="checkbox" aria-label="启用首页弹窗"><span></span></label></div></section>
        <section class="home-popup-config-section"><h3><b>02</b> 展示规则</h3><div class="home-popup-config-grid">
          <div class="home-popup-rule-inline">
            <label><span>每月展示日期</span><span class="home-popup-date-range"><input id="homePopupStart" type="number" min="1" max="31" step="1" aria-label="每月开始日"><span>日</span><span>至</span><input id="homePopupEnd" type="number" min="1" max="31" step="1" aria-label="每月结束日"><span>日</span></span></label>
            <label><span>待分享堂数 ≥</span><input id="homePopupMin" type="number" min="1" step="1" aria-label="待分享堂数门槛"></label>
          </div>
          <p class="home-popup-rule-note">未达到所填门槛时不展示弹窗；达到后仍需符合其他展示规则。</p>
          <label>进入首页提醒频率<select id="homePopupFrequency"><option value="daily">每天首次</option><option value="monthly">每月首次</option></select></label>
        </div><p class="home-popup-hint">日期超出当月天数：结束日按月末计算，开始日超出则当月不展示。每天首次＝每天最多弹出一次；每月首次＝每月最多弹出一次。</p></section>
        <section class="home-popup-config-section"><h3><b>03</b> 弹窗文案</h3><label>弹窗标题<input id="homePopupTitleInput" maxlength="40"></label><label>弹窗正文<textarea id="homePopupBodyInput" maxlength="100"></textarea><span class="home-popup-count"><span>100 字以内，建议简短文案</span><span id="homePopupBodyCount">0/100</span></span></label></section>
        <section class="home-popup-config-section"><h3><b>04</b> 弹窗海报</h3><p class="home-popup-hint">首次未配置时，默认使用赠课海报配置中的第 1 张；可在此单独更换。</p><div class="home-popup-poster-preview"><img id="homePopupPosterPreview" alt="当前弹窗海报"><label>更换图片<input id="homePopupPosterInput" type="file" accept="image/png,image/jpeg"></label></div></section>
        <p id="homePopupFeedback" class="home-popup-config-feedback" role="status"></p>
      </div>
      <footer class="home-popup-config-actions"><button id="previewHomePopupPhone" class="secondary phone-preview-button" type="button">手机预览</button><button id="cancelHomePopupConfig" class="secondary" type="button">取消</button><button id="saveHomePopupConfig" class="primary" type="button">保存弹窗配置</button></footer>
    </aside>
    <div id="homePopupPhonePreview" class="home-popup-phone-preview" hidden><div><h3>手机预览</h3><button id="closeHomePopupPhonePreview" type="button" aria-label="关闭手机预览">×</button><iframe id="homePopupPhoneFrame" title="首页弹窗手机预览"></iframe></div></div>
  `);
  const $ = id => document.getElementById(id);
  const drawer = $('homePopupDrawer');
  const backdrop = $('homePopupBackdrop');
  const preview = $('homePopupPhonePreview');
  const feedback = $('homePopupFeedback');
  const fields = {
    enabled: $('homePopupEnabled'), start: $('homePopupStart'), end: $('homePopupEnd'),
    min: $('homePopupMin'), frequency: $('homePopupFrequency'), title: $('homePopupTitleInput'),
    body: $('homePopupBodyInput'), poster: $('homePopupPosterPreview')
  };
  function render() {
    fields.enabled.checked = draft.enabled !== false;
    fields.start.value = draft.rules.startDay;
    fields.end.value = draft.rules.endDay;
    fields.min.value = draft.rules.minPendingLessons;
    fields.frequency.value = draft.rules.frequency;
    fields.title.value = draft.title;
    fields.body.value = draft.body;
    fields.poster.src = selectedPoster;
    $('homePopupBodyCount').textContent = `${fields.body.value.length}/100`;
    feedback.textContent = '';
    feedback.style.color = '#b42318';
  }
  function collect() {
    draft = {
      enabled: fields.enabled.checked,
      title: fields.title.value.trim(),
      body: fields.body.value.trim(),
      posterImage: selectedPoster,
      rules: {
        startDay: Number(fields.start.value), endDay: Number(fields.end.value),
        minPendingLessons: Number(fields.min.value), frequency: fields.frequency.value
      }
    };
    return draft;
  }
  function validate(next) {
    const { startDay, endDay, minPendingLessons, frequency } = next.rules;
    if (![startDay, endDay].every(day => Number.isInteger(day) && day >= 1 && day <= 31) || startDay > endDay) return '请设置 1–31 日内有效的开始和结束日期';
    if (!Number.isInteger(minPendingLessons) || minPendingLessons < 1) return '待分享堂数门槛需至少为 1';
    if (!['daily', 'monthly'].includes(frequency)) return '请选择提醒频率';
    if (!next.title || !next.body || !next.posterImage) return '请填写标题、正文并选择海报';
    if (next.body.length > 100) return '弹窗正文不可超过 100 字';
    return '';
  }
  function setUrl(open) {
    const url = new URL(location.href);
    if (open) url.searchParams.set('modal', 'config');
    else if (url.searchParams.get('modal') === 'config') url.searchParams.delete('modal');
    history.replaceState(null, '', url.href);
  }
  function open() {
    draft = structuredClone(saved);
    selectedPoster = draft.posterImage;
    render();
    drawer.hidden = false;
    backdrop.hidden = false;
    setUrl(true);
    $('closeHomePopupDrawer').focus();
  }
  function close() {
    collect();
    if (JSON.stringify(draft) !== JSON.stringify(saved) && !confirm('配置尚未保存，确定返回？')) return;
    drawer.hidden = true;
    backdrop.hidden = true;
    setUrl(false);
    trigger.focus();
  }
  trigger.addEventListener('click', open);
  $('closeHomePopupDrawer').addEventListener('click', close);
  $('cancelHomePopupConfig').addEventListener('click', close);
  backdrop.addEventListener('click', close);
  fields.body.addEventListener('input', () => { $('homePopupBodyCount').textContent = `${fields.body.value.length}/100`; });
  $('homePopupPosterInput').addEventListener('change', event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) { feedback.textContent = '请选择 PNG 或 JPEG 图片'; return; }
    const reader = new FileReader();
    reader.onload = () => { selectedPoster = String(reader.result); fields.poster.src = selectedPoster; feedback.textContent = '图片已选择，请保存配置'; };
    reader.onerror = () => { feedback.textContent = '图片读取失败，请重新选择'; };
    reader.readAsDataURL(file);
  });
  $('saveHomePopupConfig').addEventListener('click', () => {
    const next = collect();
    const error = validate(next);
    if (error) { feedback.textContent = error; return; }
    try {
      localStorage.setItem(key, JSON.stringify(next));
      saved = structuredClone(next);
      feedback.textContent = '已保存';
      feedback.style.color = '#11834a';
    } catch { feedback.textContent = '本地保存失败，请检查图片大小后重试'; }
  });
  $('previewHomePopupPhone').addEventListener('click', () => {
    const next = collect();
    const error = validate(next);
    if (error) { feedback.textContent = error; return; }
    try {
      sessionStorage.setItem(previewKey, JSON.stringify(next));
      $('homePopupPhoneFrame').src = `../../index.html?screen=home&embed=1&t=${Date.now()}`;
      preview.hidden = false;
    } catch { feedback.textContent = '手机预览暂不可用，请检查图片大小后重试'; }
  });
  $('closeHomePopupPhonePreview').addEventListener('click', () => { preview.hidden = true; $('homePopupPhoneFrame').src = 'about:blank'; });
  preview.addEventListener('click', event => { if (event.target === preview) $('closeHomePopupPhonePreview').click(); });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!preview.hidden) $('closeHomePopupPhonePreview').click();
    else if (!drawer.hidden) close();
  });
  if (['config', 'homePopup'].includes(params.get('modal'))) open();
})();
