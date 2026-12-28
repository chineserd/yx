const viewPositions = {};
let activeRoute;
function sizeTabletStage() {
  const collapsed = document.body.classList.contains('student-menu-collapsed');
  const reserved = collapsed ? 104 : window.innerWidth <= 900 ? 198 : 212;
  const frameWidth = 1044;
  const frameHeight = 788;
  const scale = Math.min(1, Math.max(0.25, (window.innerWidth - reserved - 24) / frameWidth), Math.max(0.25, (window.innerHeight - 48 - 24) / frameHeight));
  document.documentElement.style.setProperty('--tablet-stage-scale', String(scale));
  document.documentElement.style.setProperty('--tablet-stage-left', `${Math.max(reserved + 12, reserved + (window.innerWidth - reserved - frameWidth * scale) / 2)}px`);
  document.documentElement.style.setProperty('--tablet-stage-top', `${Math.max(60, 48 + (window.innerHeight - 48 - frameHeight * scale) / 2)}px`);
}
const previewAliases = {
  'generation-flow': 'prd/steps', outline: 'prd/blueprint',
  'dev-integration': 'development/integration', api: 'development/api',
  'json-files': 'development/json-files', prompts: 'prd/prompts',
  'iteration-plan': 'prd/scope', 'review-checklist': 'prd/review',
  example: 'student-learning', flow: 'prd/flow'
};
function normalizePrewritingCopy(){
  const tile=document.querySelector('a.learning-tile[href="#/student-pending/guidance"]');
  const label=tile?.querySelector('.requirement-feature-badge')?.parentElement;
  if(label?.firstChild?.nodeType===Node.TEXT_NODE)label.firstChild.nodeValue='寫前指導 ';
}
function showPreviewView() {
  const raw = location.hash.slice(2);
  const [rawPath, rawQuery = ''] = raw.split('?');
  const [requested] = rawPath.split('/');
  if (['student','student-web'].includes(requested)) {
    history.replaceState(null, '', '#/student-learning');
    return showPreviewView();
  }
  if (rawQuery.split('&').includes('surface=web')) {
    const query = rawQuery.split('&').filter(item => item !== 'surface=web').join('&');
    history.replaceState(null, '', `#/${rawPath}${query ? `?${query}` : ''}`);
    return showPreviewView();
  }
  const resolved = previewAliases[requested] || rawPath;
  const [route, section] = resolved.split('/');
  const available = ['student-flow', 'student-empty-tablet', 'student-records', 'student-pending', 'student-learning', 'student-score-report', 'student-after-guidance', 'student-improved', 'student-improved-empty', 'student-module', 'essay-flow', 'backend', 'prd', 'flow-diagram'];
  const view = available.includes(route) ? route : 'prd';
  const panelView = view === 'student-empty-tablet' ? 'student-empty' : view === 'student-improved-empty' ? 'student-improved' : view;
  const previewNavView = view === 'student-empty-tablet' || view === 'student-learning' ? 'student-tablet' : view === 'essay-flow' ? 'requirements' : view;
  if (activeRoute) viewPositions[activeRoute] = window.scrollY;
  if (resolved !== rawPath) history.replaceState(null, '', `#/${resolved}${rawQuery ? `?${rawQuery}` : ''}`);
  document.querySelectorAll('[data-view]').forEach(panel => { panel.hidden = panel.dataset.view !== panelView; });
  document.querySelectorAll('[data-view-link]').forEach(link => {
    if (link.dataset.viewLink === (['student-records','student-pending','student-score-report','student-after-guidance','student-improved','student-improved-empty','student-module'].includes(view) ? 'student-tablet' : previewNavView)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('.student-version-nav').hidden = true;
  document.body.classList.remove('student-version-visible');
  const studentView = ['student-records','student-pending','student-learning','student-score-report','student-after-guidance','student-improved','student-improved-empty','student-module'].includes(view);
  document.body.classList.toggle('student-pages-visible', studentView);
  sizeTabletStage();
  window.studentSurface = 'tablet';
  normalizePrewritingCopy();
  const pageMenu = document.querySelector('.student-page-menu');
  pageMenu.hidden = !studentView;
  document.getElementById('studentTabletMenuContent').hidden = !studentView;
  const detailRoute = view === 'student-records' && location.hash.includes('/result/');
  const studentWritingId = ['student-score-report', 'student-after-guidance'].includes(view) && section ? encodeURIComponent(section) : 'W001';
  const flowWritingId = studentWritingId === 'W098' ? 'W099' : studentWritingId;
  const writingLinks = {
    'score-report': '#/student-score-report/W001',
    'after-guidance': `#/student-after-guidance/${flowWritingId}`,
    'after-edit': `#/student-after-guidance/${flowWritingId}?step=edit`,
    'after-preview': `#/student-after-guidance/${flowWritingId}?step=preview`,
    'after-saved': `#/student-after-guidance/${flowWritingId}?step=saved`
  };
  document.querySelectorAll('[data-student-page]').forEach(link => {
    const key = link.dataset.studentPage;
    if (writingLinks[key]) link.href = writingLinks[key];
    const active = key === 'home' && view === 'student-learning'
      || key === 'guide-list' && view === 'student-pending'
      || key === 'guide-tablet' && ['student-improved','student-improved-empty'].includes(view)
      || key === 'records' && view === 'student-records' && !detailRoute
      || key === 'record-detail' && detailRoute;
    const isPostStatePage = view === 'student-score-report' && rawQuery.split('&').includes('tab=post') && ['W098', 'W099'].includes(section);
    const scoreReportActive = key === 'score-report' && view === 'student-score-report' && !isPostStatePage;
    const afterUnwrittenActive = key === 'after-unwritten' && isPostStatePage && section === 'W099';
    const afterWrittenActive = key === 'after-written' && isPostStatePage && section === 'W098';
    const afterPreviewActive = key === 'after-preview' && view === 'student-after-guidance' && rawQuery.split('&').includes('step=preview');
    const afterEditActive = key === 'after-edit' && view === 'student-after-guidance' && rawQuery.split('&').includes('step=edit');
    const afterSavedActive = key === 'after-saved' && view === 'student-after-guidance' && rawQuery.split('&').includes('step=saved');
    const afterGuidanceActive = key === 'after-guidance' && view === 'student-after-guidance' && !rawQuery.split('&').some(item => item === 'step=preview' || item === 'step=edit' || item === 'step=saved');
    if (active || scoreReportActive || afterUnwrittenActive || afterWrittenActive || afterGuidanceActive || afterEditActive || afterPreviewActive || afterSavedActive) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  });
  const moduleName = location.hash.startsWith('#/student-module/') ? location.hash.split('/')[2] : '';
  document.querySelectorAll('[data-module-link]').forEach(link => {
    if (view === 'student-module' && link.dataset.moduleLink === moduleName) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const detailLink = document.querySelector('[data-student-page="record-detail"]');
  if (detailLink) {
    detailLink.hidden = false;
    detailLink.href = '#/student-records/essay/guidance/result/W001';
  }
  document.querySelectorAll('[data-student-version]').forEach(link => {
    if (link.dataset.studentVersion === panelView) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-tablet-step]').forEach(link => link.removeAttribute('aria-current'));
  document.querySelector('[data-tablet-topic]')?.removeAttribute('aria-current');
  document.querySelector('[data-tablet-empty]')?.removeAttribute('aria-current');
  document.querySelector('[data-tablet-idea]')?.removeAttribute('aria-current');
  document.querySelectorAll('[data-preview-stage]').forEach(link=>link.removeAttribute('aria-current'));
  activeRoute = resolved || view;
  const titles = { prd: 'PRD', 'flow-diagram': '流程圖' };
  document.title = `作文寫後指導－修改稿提交與二次批改｜${titles[view] || (view.startsWith('student-') ? '啟達平板學生端' : '歷史參考')}`;
  window.dispatchEvent(new CustomEvent('previewview', { detail: view }));
  const target = section && document.getElementById(section);
  if (target && target.closest('[data-view]')?.dataset.view === view) {
    for (const detail of target.querySelectorAll('details')) detail.open = true;
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  } else window.scrollTo({ top: viewPositions[activeRoute] || 0, behavior: 'instant' });
}
window.addEventListener('hashchange', showPreviewView);
window.addEventListener('resize', sizeTabletStage);
window.addEventListener('padstepchange', event => {
 const d=event.detail;
 const stage=d.topic?'start':d.step===1?(d.phase==='idea'?'idea':'reading'):d.step===3?'material':d.step===2?(d.structurePhase==='expression'?'expression':'outline'):'complete';
 document.querySelectorAll('.student-page-menu [aria-current]').forEach(el=>el.removeAttribute('aria-current'));
 document.querySelector(`[data-preview-stage="${stage}"]`)?.setAttribute('aria-current','page');
});
showPreviewView();

// The directory's 未寫 entry starts a fresh review of the W099 prototype scenario.
document.querySelector('[data-student-page="after-unwritten"]')?.addEventListener('click', event => {
  event.preventDefault();
  try { window.PostGuidanceStore?.clear('W099'); } catch { /* Storage may be unavailable in a preview browser. */ }
  const target = event.currentTarget.getAttribute('href');
  if (location.hash === target) showPreviewView();
  else location.hash = target;
});

// Keep the chosen directory presentation across routes, reset to expanded on reload.
document.querySelector('.student-menu-toggle')?.addEventListener('click',event=>{
 const collapsed=document.body.classList.toggle('student-menu-collapsed');
 document.getElementById('studentMenuContent').hidden=collapsed;
 event.currentTarget.setAttribute('aria-expanded',String(!collapsed));
 event.currentTarget.textContent=collapsed?'展開 ›':'收起 ‹';
 window.dispatchEvent(new Event('resize'));
});
