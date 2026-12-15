const filter = document.querySelector('#log-filter');
const search = document.querySelector('#search-account');
const rows = document.querySelector('#log-rows');
const state = document.querySelector('#log-state');
const total = document.querySelector('#log-total');
const previous = document.querySelector('#page-prev');
const next = document.querySelector('#page-next');
const current = document.querySelector('#page-current');
const listPanel = document.querySelector('.log-list');
const tableScroll = document.querySelector('.table-scroll');
const noteToggle = document.querySelector('#time-note-toggle');
const fieldNote = document.querySelector('#time-field-note');
const pageSize = 10;
const sourceLabels = new Map([
  ['app', 'App 登录'],
  ['admin', '后台登录'],
]);
const formatTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium',
});
let keyword = '';
let page = 1;
let notePinned = true;

function positionNote() {
  if (fieldNote.hidden) return;
  const anchor = noteToggle.getBoundingClientRect();
  const panel = listPanel.getBoundingClientRect();
  const preferredLeft = anchor.left - panel.left;
  const maximumLeft = listPanel.clientWidth - fieldNote.offsetWidth - 16;
  const left = Math.max(16, Math.min(preferredLeft, maximumLeft));
  fieldNote.style.setProperty('--field-note-offset', `${left}px`);
}

function showNote(show) {
  fieldNote.hidden = !show;
  noteToggle.setAttribute('aria-expanded', String(show));
  if (show) positionNote();
}

function closeNote(restoreFocus = false) {
  notePinned = false;
  showNote(false);
  if (restoreFocus) noteToggle.focus();
}

noteToggle.addEventListener('click', () => {
  notePinned = !notePinned;
  showNote(notePinned);
});
noteToggle.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') showNote(true);
});
for (const element of [noteToggle, fieldNote]) {
  element.addEventListener('pointerleave', () => {
    window.setTimeout(() => {
      if (!notePinned && !noteToggle.matches(':hover') && !fieldNote.matches(':hover')
        && !fieldNote.contains(document.activeElement)) showNote(false);
    }, 180);
  });
}
fieldNote.querySelector('button').addEventListener('click', () => closeNote(true));
document.addEventListener('pointerdown', event => {
  if (!fieldNote.hidden && !fieldNote.contains(event.target) && !noteToggle.contains(event.target)) {
    closeNote();
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !fieldNote.hidden) closeNote(fieldNote.contains(document.activeElement));
});
window.addEventListener('resize', positionNote);
tableScroll.addEventListener('scroll', positionNote, { passive: true });

function render() {
  let records;
  try {
    records = consentLogs.list();
  } catch {
    records = null;
  }

  const filtered = records?.filter(record => record.account.toLowerCase().includes(keyword)) ?? [];
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.min(page, pageCount);
  const start = (page - 1) * pageSize;
  rows.replaceChildren();
  for (const record of filtered.slice(start, start + pageSize)) {
    const row = rows.insertRow();
    const registeredAt = consentLogs.registrationTime(record);
    for (const value of [
      record.account,
      record.policies.map(policy => policy.name).join('、'),
      Number.isFinite(registeredAt) ? formatTime.format(registeredAt) : '—',
      sourceLabels.get(record.channel),
    ]) {
      row.insertCell().textContent = value;
    }
  }

  state.textContent = records === null ? '协议同意记录加载失败，请刷新后重试。'
    : filtered.length > 0 ? ''
    : records.length === 0 ? '暂无协议同意记录'
    : '未查询到符合条件的记录';
  total.textContent = records === null ? '' : `共 ${filtered.length} 条`;
  current.textContent = page;
  previous.disabled = page <= 1;
  next.disabled = page >= pageCount;
}

filter.addEventListener('submit', event => {
  event.preventDefault();
  keyword = search.value.trim().toLowerCase();
  page = 1;
  render();
});

filter.addEventListener('reset', () => {
  keyword = '';
  page = 1;
  render();
});

previous.addEventListener('click', () => { page -= 1; render(); });
next.addEventListener('click', () => { page += 1; render(); });
window.addEventListener('storage', event => {
  if (consentLogs.isLogKey(event.key)) render();
});
window.addEventListener('pageshow', render);
render();
positionNote();
