const filter = document.querySelector('#log-filter');
const search = document.querySelector('#search-account');
const rows = document.querySelector('#log-rows');
const state = document.querySelector('#log-state');
const total = document.querySelector('#log-total');
const first = document.querySelector('#page-first');
const last = document.querySelector('#page-last');
const previous = document.querySelector('#page-prev');
const next = document.querySelector('#page-next');
const current = document.querySelector('#page-current');
const listPanel = document.querySelector('.log-list');
const tableScroll = document.querySelector('.table-scroll');
const fieldNotes = [...listPanel.querySelectorAll('.column-mark')].map(toggle => ({
  toggle,
  panel: document.getElementById(toggle.getAttribute('aria-controls')),
}));
const pageSize = 10;
const demoPageCount = 1000;
const formatTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium',
});
let keyword = '';
let page = 1;
let pageCount = 1;
let activeNote = fieldNotes.find(note => !note.panel.hidden);
let pinnedNote = activeNote;

function positionNote() {
  if (!activeNote) return;
  const { toggle, panel } = activeNote;
  const anchor = toggle.getBoundingClientRect();
  const container = listPanel.getBoundingClientRect();
  const preferredLeft = anchor.left - container.left;
  const maximumLeft = listPanel.clientWidth - panel.offsetWidth - 16;
  const left = Math.max(16, Math.min(preferredLeft, maximumLeft));
  panel.style.setProperty('--field-note-offset', `${left}px`);
}

function showNote(note) {
  activeNote = note;
  for (const fieldNote of fieldNotes) {
    const open = fieldNote === note;
    fieldNote.panel.hidden = !open;
    fieldNote.toggle.setAttribute('aria-expanded', String(open));
  }
  positionNote();
}

function closeNote(restoreFocus = false) {
  const trigger = activeNote?.toggle;
  pinnedNote = null;
  showNote(null);
  if (restoreFocus) trigger?.focus();
}

function restorePinnedNote() {
  window.setTimeout(() => {
    if (!activeNote) return;
    const { toggle, panel } = activeNote;
    if (!toggle.matches(':hover') && !panel.matches(':hover') && !panel.contains(document.activeElement)) {
      showNote(pinnedNote);
    }
  }, 180);
}

for (const note of fieldNotes) {
  note.toggle.addEventListener('click', () => {
    pinnedNote = pinnedNote === note ? null : note;
    showNote(pinnedNote);
  });
  note.toggle.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') showNote(note);
  });
  note.toggle.addEventListener('pointerleave', restorePinnedNote);
  note.panel.addEventListener('pointerleave', restorePinnedNote);
  note.panel.querySelector('button').addEventListener('click', () => closeNote(true));
}

document.addEventListener('pointerdown', event => {
  if (!activeNote || activeNote.panel.contains(event.target)) return;
  if (!fieldNotes.some(note => note.toggle.contains(event.target))) closeNote();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && activeNote) closeNote(activeNote.panel.contains(document.activeElement));
});
window.addEventListener('resize', positionNote);
tableScroll.addEventListener('scroll', positionNote, { passive: true });

function displayAccount(account) {
  const phone = account.replace(/[\s-]/g, '');
  const hongKongPhone = /^(?:(?:\+?852)?\d{4}|\+?852\*{4})(\d{4})$/.exec(phone);
  if (hongKongPhone) return `+852 **** ${hongKongPhone[1]}`;
  if (/^(?:(?:\+86|86)?1\d{2})?\*{4}\d{4}$/.test(phone)) return phone;
  const mainlandPhone = /^((?:\+86|86)?1\d{2})\d{4}(\d{4})$/.exec(phone);
  if (mainlandPhone) return `${mainlandPhone[1]}****${mainlandPhone[2]}`;
  if (/^\+?[1-9]\d{7,14}$/.test(phone)) return `****${phone.slice(-4)}`;
  return '—';
}

function render() {
  let records;
  try {
    records = consentLogs.list().filter(record => record.channel === 'app');
  } catch {
    records = null;
  }

  const filtered = records?.filter(record => record.account.toLowerCase().includes(keyword)
    || displayAccount(record.account).toLowerCase().includes(keyword)) ?? [];
  const demo = records !== null && !keyword;
  pageCount = demo ? demoPageCount : Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.min(page, pageCount);
  const start = (page - 1) * pageSize;
  const visibleRecords = demo && page > 1 ? [] : filtered.slice(start, start + pageSize);
  rows.replaceChildren();
  for (const record of visibleRecords) {
    const row = rows.insertRow();
    const registeredAt = consentLogs.registrationTime(record);
    for (const value of [
      displayAccount(record.account),
      record.policies.map(policy => policy.name).join('、'),
      Number.isFinite(registeredAt) ? formatTime.format(registeredAt) : '—',
    ]) {
      row.insertCell().textContent = value;
    }
  }

  state.textContent = records === null ? '协议同意记录加载失败，请刷新后重试。'
    : visibleRecords.length > 0 ? ''
    : demo ? '暂无记录'
    : '未查询到符合条件的记录';
  total.textContent = records === null ? ''
    : demo ? `共 ${pageCount} 页 · 每页 ${pageSize} 条`
    : `共 ${filtered.length} 条`;
  current.textContent = page;
  first.disabled = previous.disabled = page <= 1;
  last.disabled = next.disabled = page >= pageCount;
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

first.addEventListener('click', () => { page = 1; render(); });
previous.addEventListener('click', () => { page -= 1; render(); });
next.addEventListener('click', () => { page += 1; render(); });
last.addEventListener('click', () => { page = pageCount; render(); });
window.addEventListener('storage', event => {
  if (consentLogs.isLogKey(event.key)) render();
});
window.addEventListener('pageshow', render);
render();
positionNote();
