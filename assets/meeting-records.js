(() => {
  const prototypeTab = document.getElementById('tab-prototypes');
  const meetingTab = document.getElementById('tab-meetings');
  const timeline = document.getElementById('timeline');
  const panel = document.getElementById('meeting-panel');
  const rows = document.getElementById('meeting-rows');
  const search = document.querySelector('.search-box');
  let records = [];

  function switchTab(name) {
    const showMeetings = name === 'meetings';
    prototypeTab.setAttribute('aria-selected', String(!showMeetings));
    meetingTab.setAttribute('aria-selected', String(showMeetings));
    timeline.hidden = showMeetings;
    panel.hidden = !showMeetings;
    search.hidden = showMeetings;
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
    for (const record of records) {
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
      render();
    } catch (error) {
      if (!meetingTab.hidden) showState('会议记录读取失败，请检查数据文件后刷新。');
    }
  }

  prototypeTab.addEventListener('click', () => switchTab('prototypes'));
  meetingTab.addEventListener('click', () => switchTab('meetings'));
  window.refreshMeetingRecords = loadMeetingRecords;
  loadMeetingRecords();
})();
