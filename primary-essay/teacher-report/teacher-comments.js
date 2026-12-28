function createTeacherCommentEditor({ gridRows, getNotes, canEdit, redraw, defaultTitle, addComment }) {
  const paperScroll = document.querySelector('.paper-scroll');
  const rows = gridRows.flat();
  const pageLayouts = [
    { firstRow: 0, rowCount: 17, top: 18.1 },
    { firstRow: 17, rowCount: 11, top: 6.7 },
  ];
  const columns = 20;
  const rowHeight = 3.94;
  const columnWidth = 3.97;
  const leftEdge = 10.7;
  const paragraphStarts = new Set([1, 5, 10, 17, 25]);
  let draft = null;
  let gesture = null;
  let justSelected = false;

  const editor = document.createElement('dialog');
  editor.className = 'teacher-comment-editor';
  editor.setAttribute('aria-labelledby', 'new-teacher-comment-title');
  editor.innerHTML = `<form>
    <header class="teacher-comment-header">
      <h2 id="new-teacher-comment-title">
        <span class="teacher-comment-icon" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 12.8l.6-2A5.4 5.4 0 1 1 6 13l-3 .5zM5.5 7.9h.1m2.3 0H8m2.3 0h.1"/>
          </svg>
        </span>
        新批註
      </h2>
      <div class="teacher-comment-name">
        <input name="title" aria-label="標註名稱" maxlength="30">
        <button type="button" data-edit-name aria-label="編輯標註名稱">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 11.2v1.7l1.7-.2 7.1-7.1-1.6-1.6L3 11.2zM9.4 4.8l1.6 1.6"/>
          </svg>
        </button>
      </div>
    </header>
    <div class="teacher-comment-body">
      <div class="teacher-comment-quote">
        <span>已選原文</span><blockquote></blockquote>
      </div>
      <textarea aria-label="老師評語內容" placeholder="寫下對這段原文的批註…" rows="4" required></textarea>
    </div>
    <div class="edit-actions">
      <button type="button" data-cancel-comment>取消</button>
      <button type="submit" class="primary">添加批註</button>
    </div>
  </form>`;
  document.body.append(editor);
  const titleInput = editor.querySelector('[name=title]');
  const input = editor.querySelector('textarea');

  function closeEditor() {
    draft = null;
    editor.close();
    redraw();
  }

  editor.querySelector('[data-cancel-comment]').onclick = closeEditor;
  editor.querySelector('[data-edit-name]').onclick = () => {
    titleInput.focus();
    titleInput.select();
  };
  editor.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeEditor();
    }
  });
  input.addEventListener('input', () => input.setCustomValidity(''));
  editor.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const comment = input.value.trim();
    if (!comment) {
      input.setCustomValidity('請輸入老師評語。');
      input.reportValidity();
      return;
    }
    const selection = draft;
    draft = null;
    editor.close();
    addComment(selection, comment, titleInput.value.trim() || defaultTitle);
  });

  function pointOnImage(image, event) {
    const page = Number(image.dataset.commentPage);
    const layout = pageLayouts[page];
    const bounds = image.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * 100;
    const y = (event.clientY - bounds.top) / bounds.height * 100;
    const row = Math.floor((y - layout.top + .45) / rowHeight);
    if (row < 0 || row >= layout.rowCount || x < leftEdge - 1 || x > leftEdge + columns * columnWidth + 1) return null;
    const rowIndex = layout.firstRow + row;
    const indent = paragraphStarts.has(rowIndex) ? 2 : 0;
    const column = Math.floor((x - leftEdge) / columnWidth) - indent;
    return { row: rowIndex, column: Math.max(0, Math.min(rows[rowIndex].length - 1, column)) };
  }

  function quoteFor(selection) {
    return rows.slice(selection.start.row, selection.end.row + 1).map((row, offset) => {
      const rowIndex = selection.start.row + offset;
      const start = rowIndex === selection.start.row ? selection.start.column : 0;
      const end = rowIndex === selection.end.row ? selection.end.column + 1 : row.length;
      return row.slice(start, end).map(cell => cell.text).join('');
    }).join('');
  }

  function spanFor(start, end) {
    const forward = start.row < end.row || (start.row === end.row && start.column <= end.column);
    return forward ? { start, end } : { start: end, end: start };
  }

  paperScroll.addEventListener('pointerdown', event => {
    if (event.button !== 0 || draft || !canEdit()) return;
    const image = event.target.closest('[data-comment-page]');
    if (image && pageLayouts[Number(image.dataset.commentPage)]) {
      const start = pointOnImage(image, event);
      if (start) {
        if (event.target.tagName === 'IMG') event.preventDefault();
        gesture = { image, start, x: event.clientX, y: event.clientY };
      }
      return;
    }
    const cell = event.target.closest('[data-comment-row]');
    if (cell) gesture = { cell, x: event.clientX, y: event.clientY };
  });

  paperScroll.addEventListener('dragstart', event => {
    if (event.target.closest('[data-comment-page]')) event.preventDefault();
  });
  window.addEventListener('pointercancel', () => { gesture = null; });
  window.addEventListener('pointerup', event => {
    const started = gesture;
    gesture = null;
    if (!started || Math.hypot(event.clientX - started.x, event.clientY - started.y) < 8) return;

    let selection;
    if (started.image) {
      if (!started.image.contains(event.target)) return;
      const end = pointOnImage(started.image, event);
      if (end) selection = spanFor(started.start, end);
    } else {
      const textSelection = window.getSelection();
      const cellFrom = node => (node instanceof Element ? node : node?.parentElement)?.closest('[data-comment-row]');
      const startCell = cellFrom(textSelection?.anchorNode);
      const endCell = cellFrom(textSelection?.focusNode);
      if (!startCell || !endCell || textSelection.isCollapsed) return;
      const point = cell => ({ row: Number(cell.dataset.commentRow), column: Number(cell.dataset.commentColumn) });
      selection = spanFor(point(startCell), point(endCell));
      textSelection.removeAllRanges();
    }

    if (!selection) return;
    const quote = quoteFor(selection);
    if (!quote.trim()) return;
    justSelected = true;
    setTimeout(() => { justSelected = false; }, 0);
    draft = { ...selection, quote };
    redraw();

    editor.querySelector('blockquote').textContent = quote;
    titleInput.value = defaultTitle;
    titleInput.placeholder = defaultTitle;
    input.value = '';
    input.setCustomValidity('');
    editor.style.left = '12px';
    editor.style.top = '12px';
    editor.show();
    const maxLeft = window.innerWidth - editor.offsetWidth - 12;
    const maxTop = window.innerHeight - editor.offsetHeight - 12;
    editor.style.left = Math.max(12, Math.min(event.clientX + 12, maxLeft)) + 'px';
    editor.style.top = Math.max(12, Math.min(event.clientY + 8, maxTop)) + 'px';
    input.focus();
  });

  function selections() {
    const records = getNotes().flatMap((note, index) => note[4] ? [{ index, ...note[4] }] : []);
    if (draft) records.push({ index: null, ...draft });
    return records;
  }

  function rowRange(selection, row) {
    if (row < selection.start.row || row > selection.end.row) return null;
    const start = row === selection.start.row ? selection.start.column : 0;
    const end = row === selection.end.row ? selection.end.column : rows[row].length - 1;
    return { start, end };
  }

  return {
    blocksOriginalClick: () => justSelected || Boolean(draft),
    imageMarks(page) {
      const layout = pageLayouts[page];
      if (!layout) return [];
      return selections().flatMap(selection => {
        const marks = [];
        for (let offset = 0; offset < layout.rowCount; offset += 1) {
          const row = layout.firstRow + offset;
          const range = rowRange(selection, row);
          if (!range) continue;
          const indent = paragraphStarts.has(row) ? 2 : 0;
          const start = range.start + indent;
          const end = Math.min(columns - 1, range.end + indent);
          if (start > end) continue;
          const style = `left:${leftEdge + start * columnWidth}%;top:${layout.top + offset * rowHeight}%;width:${(end - start + 1) * columnWidth}%;height:${rowHeight + .3}%`;
          marks.push(selection.index === null
            ? `<span class="teacher-selection-draft" style="${style}" aria-hidden="true"></span>`
            : `<button class="anchor teacher-anchor" style="${style}" data-anchor="${selection.index}" aria-label="查看自定義批註 ${selection.index + 1}"></button>`);
        }
        return marks;
      });
    },
    textCell(cell, row, column) {
      const matches = selections().filter(selection => {
        const range = rowRange(selection, row);
        return range && column >= range.start && column <= range.end;
      });
      if (!matches.length) return cell;
      const ids = matches.filter(match => match.index !== null).map(match => `annotation-${match.index}`);
      const existing = cell.ids || cell.anchor || '';
      return {
        ...cell,
        cls: `${cell.cls} teacher-cell`,
        anchor: ids[0] || cell.anchor,
        ids: [...ids, existing].filter(Boolean).join(' '),
      };
    },
  };
}

function mountTeacherCommentDemand({ showOnEntry }) {
  const taskMenu = document.getElementById('task');
  const notesTab = document.getElementById('notes-tab');
  const menuRow = document.createElement('div');
  menuRow.className = 'teacher-demand-menu-row';
  taskMenu.before(menuRow);
  menuRow.append(taskMenu);

  const card = document.createElement('aside');
  card.id = 'teacher-comment-demand';
  card.className = 'teacher-demand-card';
  card.setAttribute('aria-labelledby', 'teacher-demand-heading');
  card.hidden = true;
  card.innerHTML = `
    <div class="teacher-demand-card-head">
      <h2 id="teacher-demand-heading">自定義批註改名 · 需求說明</h2>
      <button type="button" aria-label="收起需求說明">×</button>
    </div>
    <h3>功能點</h3>
    <p>紫色標記代表「自定義批註」。劃線新增時，名稱預設為「老師評語」，每則可獨立改名。名稱與評語正文分開編輯。</p>
    <h3>驗證方式</h3>
    <ol>
      <li>在原稿劃選一段文字，確認出現紫色標記，名稱預設為「老師評語」。</li>
      <li>點鉛筆改成「用詞提醒」，填寫評語並點「添加批註」，核對右側紫色卡片的名稱、評語和原文。</li>
      <li>點「確認修改」後重新整理，確認新名稱保留，並可點回原稿位置。</li>
    </ol>`;
  document.body.append(card);

  const triggers = [];
  let anchor = null;
  let pinned = false;
  let hoverTimer;

  function hide(restoreFocus = false) {
    const previous = anchor;
    anchor = null;
    pinned = false;
    card.hidden = true;
    triggers.forEach(trigger => trigger.setAttribute('aria-expanded', 'false'));
    if (restoreFocus) previous?.focus();
  }

  function position() {
    if (!anchor) return;
    if (!anchor.getClientRects().length) {
      hide();
      return;
    }
    const marker = anchor.getBoundingClientRect();
    const maxLeft = window.innerWidth - card.offsetWidth - 12;
    const maxTop = window.innerHeight - card.offsetHeight - 12;
    const atMenu = anchor.dataset.demandLocation === 'menu';
    const left = atMenu ? marker.right + 14 : marker.left - 22;
    const top = atMenu ? marker.top : marker.bottom + 9;
    card.style.left = Math.max(12, Math.min(left, maxLeft)) + 'px';
    card.style.top = Math.max(12, Math.min(top, maxTop)) + 'px';
  }

  function show(trigger, keepOpen) {
    clearTimeout(hoverTimer);
    anchor = trigger;
    pinned = keepOpen;
    triggers.forEach(item => item.setAttribute('aria-expanded', String(item === anchor)));
    card.hidden = false;
    position();
  }

  function scheduleHide() {
    clearTimeout(hoverTimer);
    if (!pinned) hoverTimer = setTimeout(() => hide(), 180);
  }

  function createTrigger(location, name) {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'teacher-demand-trigger';
    trigger.dataset.demandLocation = location;
    trigger.textContent = '需求';
    trigger.setAttribute('aria-label', `${name}需求說明`);
    trigger.setAttribute('aria-controls', card.id);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', event => {
      if (anchor === trigger && pinned) hide();
      else {
        show(trigger, true);
        if (event.detail === 0) card.querySelector('button').focus();
      }
    });
    trigger.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !pinned) show(trigger, false);
    });
    trigger.addEventListener('pointerleave', scheduleHide);
    triggers.push(trigger);
    return trigger;
  }

  const notesTrigger = createTrigger('notes', '批改信息');
  notesTab.after(notesTrigger);
  menuRow.append(createTrigger('menu', '任務管理'));

  card.addEventListener('pointerenter', () => clearTimeout(hoverTimer));
  card.addEventListener('pointerleave', scheduleHide);
  card.querySelector('button').addEventListener('click', () => hide(true));
  document.addEventListener('pointerdown', event => {
    if (anchor && !card.contains(event.target) && !triggers.some(trigger => trigger.contains(event.target))) hide();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && anchor && !event.defaultPrevented) {
      hide(card.contains(document.activeElement) || document.activeElement === anchor);
    }
  });
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position, true);
  if (showOnEntry) show(notesTrigger, true);
}
