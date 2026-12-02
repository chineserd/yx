(() => {
  const sources = new Map();
  const popover = document.createElement('div');
  popover.className = 'date-range-popover';
  popover.setAttribute('role', 'dialog');
  popover.setAttribute('aria-label', '选择日期范围');
  popover.hidden = true;
  document.body.append(popover);
  let active = null, first = '', last = '', month = new Date();
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const display = value => value ? value.replaceAll('-', '/') : '';
  const shift = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, 1);
  function sync(control) {
    const { start, end, button } = sources.get(control);
    button.querySelector('.date-range-value').textContent = `${display(start.value) || '开始日期'}　～　${display(end.value) || '结束日期'}`;
  }
  function syncAll() { for (const control of sources.keys()) sync(control); }
  function enhance(control) {
    if (control.classList.contains('date-range-ready')) return;
    const [start, end] = control.querySelectorAll('input[type="date"]');
    if (!start || !end) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'date-range-trigger';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<span class="date-range-value"></span><span class="date-range-icon" aria-hidden="true">▦</span>';
    control.append(button);
    control.classList.add('date-range-ready');
    start.tabIndex = -1;
    end.tabIndex = -1;
    start.setAttribute('aria-hidden', 'true');
    end.setAttribute('aria-hidden', 'true');
    sources.set(control, { start, end, button });
    sync(control);
    button.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); open(control); });
    [start, end].forEach(input => input.addEventListener('change', () => sync(control)));
    const form = control.closest('form');
    if (form) form.addEventListener('reset', () => setTimeout(() => sync(control), 10));
  }
  function pairForm(id) {
    const form = document.getElementById(id);
    if (!form || form.querySelector('.date-range-field')) return;
    const start = form.querySelector('input[name="start"][type="date"]');
    const end = form.querySelector('input[name="end"][type="date"]');
    if (!start || !end) return;
    const startLabel = start.closest('label'), endLabel = end.closest('label');
    if (!startLabel || !endLabel) return;
    const field = document.createElement('div'), control = document.createElement('span');
    field.className = 'date-range-field';
    field.innerHTML = '<span>日期范围</span>';
    control.className = 'date-range-control';
    const separator = document.createElement('span'); separator.textContent = '～';
    control.append(start, separator, end);
    field.append(control);
    startLabel.before(field);
    startLabel.remove(); endLabel.remove();
    enhance(control);
  }
  function enhanceAll() {
    ['inviteFilters', 'channelFilters', 'invStatsFilters'].forEach(pairForm);
    document.querySelectorAll('.crm-date-range,.filter-date-range,#statsCustomDates').forEach(enhance);
  }
  function close() {
    if (active) sources.get(active).button.setAttribute('aria-expanded', 'false');
    active = null; popover.hidden = true; popover.innerHTML = '';
  }
  function position() {
    if (!active) return;
    const rect = sources.get(active).button.getBoundingClientRect();
    const width = Math.min(590, innerWidth - 16);
    popover.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - width - 8))}px`;
    popover.style.top = `${rect.bottom + 4}px`;
    if (rect.bottom + 340 > innerHeight && rect.top > 340) popover.style.top = `${Math.max(8, rect.top - 340)}px`;
  }
  function open(control) {
    if (active === control) { close(); return; }
    close(); active = control;
    const { start, end, button } = sources.get(control);
    first = start.value; last = end.value;
    const initial = first ? new Date(first + 'T00:00:00') : new Date();
    month = new Date(initial.getFullYear(), initial.getMonth(), 1);
    button.setAttribute('aria-expanded', 'true');
    popover.hidden = false;
    render(); position();
  }
  function calendar(offset) {
    const base = shift(month, offset), year = base.getFullYear(), mo = base.getMonth();
    const leading = (base.getDay() + 6) % 7;
    let days = '';
    for (let i = 0; i < 42; i++) {
      const date = new Date(year, mo, i - leading + 1), value = iso(date);
      const outside = date.getMonth() !== mo;
      const classes = [outside ? 'outside' : '', !outside && first && last && value > first && value < last ? 'in-range' : '', !outside && (value === first || value === last) ? 'edge' : ''].filter(Boolean).join(' ');
      days += `<button type="button" data-date="${value}" class="${classes}" aria-label="${value}">${date.getDate()}</button>`;
    }
    const left = offset === 0 ? '<button type="button" data-month="-1" aria-label="上个月">‹</button>' : '<span></span>';
    const right = offset === 1 ? '<button type="button" data-month="1" aria-label="下个月">›</button>' : '<span></span>';
    return `<div class="date-range-month"><div class="date-range-month-head">${left}<strong>${year} 年 ${mo + 1} 月</strong>${right}</div><div class="date-range-weekdays">${['一','二','三','四','五','六','日'].map(x=>`<span>${x}</span>`).join('')}</div><div class="date-range-days">${days}</div></div>`;
  }
  function render() {
    if (!active) return;
    const required = sources.get(active).start.required || sources.get(active).end.required;
    popover.innerHTML = `<div class="date-range-pick-summary">${display(first) || '开始日期'}　～　${display(last) || '结束日期'}</div><div class="date-range-calendars">${calendar(0)}${calendar(1)}</div><div class="date-range-footer"><span>${first && !last ? '请选择结束日期' : '选择日期范围'}</span><div class="actions">${required ? '' : '<button type="button" data-clear="true">清空</button>'}<button type="button" class="confirm" data-confirm="true" ${first && last ? '' : 'disabled'}>确定</button></div></div>`;
  }
  popover.addEventListener('click', event => {
    event.stopPropagation();
    const monthButton = event.target.closest('[data-month]');
    if (monthButton) { month = shift(month, Number(monthButton.dataset.month)); render(); return; }
    const dateButton = event.target.closest('[data-date]');
    if (dateButton) {
      const value = dateButton.dataset.date;
      if (!first || last) { first = value; last = ''; }
      else if (value < first) { last = first; first = value; }
      else last = value;
      render(); return;
    }
    if (event.target.closest('[data-clear]')) { first = ''; last = ''; commit(); return; }
    if (event.target.closest('[data-confirm]')) commit();
  });
  function commit() {
    if (!active) return;
    const { start, end } = sources.get(active);
    start.value = first; end.value = last;
    start.dispatchEvent(new Event('change', { bubbles: true }));
    end.dispatchEvent(new Event('change', { bubbles: true }));
    sync(active); close();
  }
  document.addEventListener('click', event => { if (active && !popover.contains(event.target)) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  document.addEventListener('change', event => { if (event.target.matches('select[name="period"]')) requestAnimationFrame(syncAll); });
  window.addEventListener('resize', position);
  window.addEventListener('scroll', () => { if (active) close(); }, true);
  enhanceAll();
  new MutationObserver(enhanceAll).observe(document.body, { childList: true, subtree: true });
})();
