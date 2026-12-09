(() => {
  const prototypeTab = document.getElementById('tab-prototypes');
  const meetingTab = document.getElementById('tab-meetings');
  const prototypePanel = document.getElementById('prototype-panel');
  const panel = document.getElementById('meeting-panel');
  const rows = document.getElementById('meeting-rows');
  const monthFilter = document.getElementById('meeting-month');
  const titleSearch = document.getElementById('meeting-title-search');
  let records = [];

  function switchTab(name) {
    const showMeetings = name === 'meetings';
    prototypeTab.setAttribute('aria-selected', String(!showMeetings));
    meetingTab.setAttribute('aria-selected', String(showMeetings));
    prototypePanel.hidden = showMeetings;
    panel.hidden = !showMeetings;
  }

  function showState(message) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 3;
    cell.className = 'meeting-state';
    cell.textContent = message;
    row.append(cell);
    rows.replaceChildren(row);
  }

  function render() {
    rows.replaceChildren();
    if (!records.length) {
      showState('暂无会议记录，请在本地数据文件中添加。');
      return;
    }
    const month = monthFilter.value;
    const title = titleSearch.value.trim().toLocaleLowerCase();
    const visibleRecords = records.filter(record =>
      (!month || record.date?.slice(0, 7) === month) &&
      (!title || record.title.toLocaleLowerCase().includes(title))
    );
    if (!visibleRecords.length) {
      showState('没有符合条件的会议记录。');
      return;
    }
    for (const record of visibleRecords) {
      const row = document.createElement('tr');
      const date = document.createElement('td');
      date.textContent = record.date || '—';
      const title = document.createElement('td');
      title.textContent = record.title;
      const action = document.createElement('td');
      const link = document.createElement('a');
      link.href = record.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '打开记录 ↗';
      action.append(link);
      row.append(date, title, action);
      rows.append(row);
    }
  }

  function updateMonths() {
    const selected = monthFilter.value;
    const months = [...new Set(records.map(record => record.date?.slice(0, 7)).filter(Boolean))].sort().reverse();
    monthFilter.replaceChildren(new Option('全部月份', ''), ...months.map(month =>
      new Option(`${month.slice(0, 4)}年${Number(month.slice(5))}月`, month)
    ));
    monthFilter.value = months.includes(selected) ? selected : '';
  }

  async function loadMeetingRecords() {
    try {
      const response = await fetch('./meeting-records.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('会议记录文件不可用');
      const data = await response.json();
      if (!Array.isArray(data.records)) throw new Error('会议记录格式错误');
      records = data.records.filter(record => {
        if (typeof record.title !== 'string' || !record.title.trim()) return false;
        try { return new URL(record.url).protocol === 'https:'; } catch { return false; }
      }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      meetingTab.hidden = false;
      updateMonths();
      render();
    } catch (error) {
      if (!meetingTab.hidden) showState('会议记录读取失败，请检查数据文件后刷新。');
    }
  }

  prototypeTab.addEventListener('click', () => switchTab('prototypes'));
  meetingTab.addEventListener('click', () => switchTab('meetings'));
  monthFilter.addEventListener('change', render);
  titleSearch.addEventListener('input', render);
  window.refreshMeetingRecords = loadMeetingRecords;
  loadMeetingRecords();
})();
