(() => {
  const content = {
    'report-prompt': {
      title: '作文報告－題目',
      feature: '來源卡片以題名作標題；報告在「題目：」後直接顯示作文題目內容，保留原文換行。超過 3 行時只顯示前 3 行，末尾加「...」。',
      verify: '對照來源卡片與報告，核對「題目：」後的前 3 行、原文換行及超出時的「...」；報告不另顯示題名或「題幹：」。'
    },
    'topic-year': {
      title: '題目年份',
      feature: '有年份的題目顯示年份；年份留空時，列表及題目詳情顯示「-」。篩選可分別查看有年份和未填年份的題目。',
      verify: '選「所有年份」核對只顯示有年份的題目，再選「-」核對未填年份題目；懸浮及詳情的年份須與列表一致。'
    },
    'exam-library': {
      title: '公開考試題庫',
      feature: '將原「公共庫」名稱改為「公開考試題庫」，用於瀏覽歷年公開考試題目。',
      verify: '切換題庫分頁，核對名稱與所展示的題目分類。'
    },
    'topic-entry': {
      title: '字數要求',
      feature: '可自行輸入字數，或從預設數字選擇；「字或以上」固定顯示。',
      verify: '試輸入 650、選擇 800，再輸入 0，核對回填與錯誤提示。'
    },
    'landscape-import': {
      title: '橫圖提醒與旋轉',
      feature: '按待處理、可導入及讀取失敗分類；橫圖與掃描 PDF 頁面可逐張或逐頁旋轉、核對。',
      verify: '切換多圖與 PDF 情境，核對分類數量；處理橫圖後檢查卡片移至可導入區，讀取失敗時顯示原因。'
    },
    'bulk-export': {
      title: '大量報告導出',
      feature: '導出超過 10 篇作文報告時，顯示等候文案及處理進度。',
      verify: '比較 10 篇與 11 篇的導出狀態，核對提示與進度。'
    },
    'menu-themes': {
      title: '後台選單主題',
      feature: '右上角可切換四款後台主題，預設為「海港藍」。',
      verify: '重新進入頁面核對預設主題，再切換其他主題檢查頂欄與選單。'
    },
    'idea-selection': {
      title: '中心思想勾選',
      feature: '未勾選時按鈕為灰色，點擊顯示提醒；勾選 1–2 項後可進入下一步。',
      verify: '分別嘗試未勾選、勾選 1–2 項及第 3 項，核對提示和步驟。'
    }
  };

  window.setupDemandCard = (pageId, trigger) => {
    const page = document.getElementById(pageId);
    const copy = content[pageId];
    if (!page || !trigger || !copy || page.querySelector('.demand-info-card')) return null;

    const card = document.createElement('aside');
    card.className = 'demand-info-card';
    card.id = `demand-info-${pageId}`;
    card.setAttribute('aria-label', `${copy.title}需求說明`);
    card.hidden = true;
    card.innerHTML = '<div class="demand-info-head"><strong></strong><button type="button" aria-label="收起需求說明">×</button></div><p><b>功能點</b><span></span></p><p><b>驗證方式</b><span></span></p>';
    card.querySelector('strong').textContent = `${copy.title} · 需求說明`;
    card.querySelectorAll('p span')[0].textContent = copy.feature;
    card.querySelectorAll('p span')[1].textContent = copy.verify;
    page.append(card);

    trigger.setAttribute('aria-controls', card.id);
    trigger.setAttribute('aria-expanded', 'false');
    if (trigger.tagName !== 'BUTTON') {
      trigger.setAttribute('role', 'button');
      trigger.tabIndex = 0;
    }
    const position = () => {
      if (card.hidden || page.hidden) return;
      if (pageId === 'report-prompt') {
        const report = page.querySelector('.report-page')?.getBoundingClientRect();
        const source = page.querySelector('.source-panel')?.getBoundingClientRect();
        if (report && source && report.left - card.offsetWidth >= 20 && source.right < report.left) {
          card.style.left = `${Math.max(12, report.left - card.offsetWidth - 12)}px`;
          card.style.top = `${Math.max(60, Math.min(source.bottom + 12, window.innerHeight - card.offsetHeight - 12))}px`;
          return;
        }
      }
      const anchor = trigger.matches('.theme-switch-badge, .export-badge')
        ? trigger.parentElement : trigger.querySelector('.demand-badge') || trigger;
      const rect = anchor.getBoundingClientRect();
      const left = Math.max(12, Math.min(rect.left - 92, window.innerWidth - card.offsetWidth - 12));
      const below = rect.bottom + 10;
      const top = below + card.offsetHeight <= window.innerHeight - 12
        ? below : Math.max(60, rect.top - card.offsetHeight - 10);
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;
    };
    const setOpen = open => {
      const show = open && !page.hidden && trigger.getClientRects().length > 0;
      card.hidden = !show;
      trigger.setAttribute('aria-expanded', String(show));
      if (show) position();
    };
    trigger.addEventListener('click', () => setOpen(card.hidden));
    if (trigger.tagName !== 'BUTTON') trigger.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setOpen(card.hidden);
      }
    });
    card.querySelector('button').addEventListener('click', () => { setOpen(false); trigger.focus(); });
    page.addEventListener('click', event => {
      if (event.target.closest('#open-topic-picker, #export-trigger, #theme-switch, #idea-next')) setOpen(false);
    });
    window.addEventListener('prototype-point-change', event => setOpen(event.detail.id === pageId));
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    if (!page.hidden) setOpen(true);
    return { close: () => setOpen(false) };
  };

  document.querySelectorAll('[data-point-page]').forEach(page => {
    if (page.id === 'topic-year' || page.id === 'exam-library') return;
    const trigger = page.querySelector('.demand-card-trigger');
    window.setupDemandCard(page.id, trigger);
  });
})();
