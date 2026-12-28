(() => {
  const gradeGroups = { P1: ['P1A'], P2: ['P2A', 'P2B'], P3: ['P3A'] };
  const dimensions = ['內容', '結構', '表達', '標點字體'];
  const current = [
    { group: 'P1A', code: 'P101', name: '梁同學', week: 2, score: 66 },
    { group: 'P1A', code: 'P102', name: '周同學', week: 1, score: 72 },
    { group: 'P2A', code: 'P201', name: '許同學', week: 3, score: 88 },
    { group: 'P2A', code: 'P202', name: '陳同學', week: 1, score: 74 },
    { group: 'P2A', code: 'P203', name: '李同學', week: 1, score: 0 },
    { group: 'P2B', code: 'P204', name: '張同學', week: 2, score: null },
    { group: 'P3A', code: 'P301', name: '吳同學', week: 4, score: 82 },
    { group: 'P3A', code: 'P302', name: '林同學', week: 1, score: 78 },
  ];
  const all = { '2026': current, '2025': current.filter(item => item.score !== null).map(item => ({ ...item, score: Math.max(0, item.score - 7) })) };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const percent = (value) => value === null ? '—' : Number(value.toFixed(1)) + '%';
  const scope = 'data-v-269de756';
  const year = $('#year');
  const grade = $('#grade');
  const classGrade = $('#class-grade');
  const group = $('#group');
  const period = $('#period');
  const views = $$('[data-view]');
  const tabs = $$('[data-mode]');
  let active = 'school';
  const canvasIds = { school: ['成績月度走勢'], grade: ['年級能力維度全景','班級平均得分率對比','各班級得分率詳情'], class: ['班級得分率趨勢'] };

  function options(select, list) {
    const previous = select.value;
    select.replaceChildren(...list.map(([value, label]) => new Option(label, value)));
    if (list.some(([key]) => key === previous)) select.value = previous;
  }

  function stats(rows) {
    const graded = rows.filter(row => row.score !== null);
    return {
      average: graded.length ? graded.reduce((total, row) => total + row.score, 0) / graded.length : null,
      pass: graded.length ? graded.filter(row => row.score >= 60).length / graded.length * 100 : null,
      complete: rows.length ? graded.length / rows.length * 100 : null,
      count: rows.length,
    };
  }

  function inGrade(rows, key) {
    return rows.filter(row => gradeGroups[key].includes(row.group));
  }

  function plot(target, items, label, type) {
    if (!target) return;
    if (!items.some(([, value]) => value !== null)) {
      target.innerHTML = '<div class="review-empty">暫無數據</div>';
      return;
    }

    const width = Math.max(280, target.clientWidth);
    const height = Math.max(170, target.clientHeight);
    const left = 40;
    const right = width - 20;
    const base = height - 32;
    const scaleY = (value) => base - value * (base - 32) / 100;
    const series = items.map(([name, value], index) => ({
      name, value, x: left + (index + 0.5) * (right - left) / items.length,
    }));
    const points = series.filter(point => point.value !== null);
    let graph;

    if (type === 'radar') {
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.min(width * .27, height * .35);
      const polar = (value, index) => {
        const angle = index * 2 * Math.PI / items.length - Math.PI / 2;
        return [centerX + Math.cos(angle) * radius * value / 100, centerY + Math.sin(angle) * radius * value / 100];
      };
      const vertices = (value) => items.map((_, index) => polar(value, index).join(',')).join(' ');
      const rings = [20, 40, 60, 80, 100].map(value => `<polygon class="grid" fill="none" points="${vertices(value)}"/>`).join('');
      const spokes = items.map((_, index) => `<path class="grid" d="M${centerX},${centerY}L${polar(100,index).join(',')}"/>`).join('');
      const outline = items.map(([, score], index) => polar(score ?? 0, index).join(',')).join(' ');
      const labels = items.map(([name, score], index) => {
        const [x, y] = polar(124, index);
        const [px, py] = polar(score ?? 0, index);
        const point = score === null ? '' : `<circle cx="${px}" cy="${py}" r="3.6" fill="#377cf7"><title>${name} ${percent(score)}</title></circle>`;
        return point + `<text text-anchor="middle" dominant-baseline="central" x="${x}" y="${y}">${name}</text>`;
      }).join('');
      graph = rings + spokes + `<polygon fill="#367df22c" stroke="#377cf7" stroke-width="2.5" points="${outline}"/>` + labels;
    } else {
      const rows = [0, 20, 40, 60, 80, 100].map(value => {
        const y = scaleY(value);
        return `<path class="grid" d="M${left} ${y}H${right}"/><text x="${left - 8}" y="${y + 4}" text-anchor="end">${value}%</text>`;
      }).join('');
      const lineColor = '#22b983';
      const barWidth = Math.min(42, (right - left) / items.length * .38);
      const markers = points.map(({x, value, name}) => {
        const y = scaleY(value);
        const hint = `<title>${name} ${percent(value)}</title>`;
        return type === 'bar'
          ? `<rect x="${x - barWidth / 2}" y="${y}" width="${barWidth}" height="${Math.max(1, base - y)}" rx="3" fill="#367df2">${hint}</rect>`
          : `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="${lineColor}" stroke-width="2">${hint}</circle>`;
      }).join('');
      const segments = [[]];
      for (const point of series) {
        if (point.value === null) {
          if (segments.at(-1).length) segments.push([]);
        } else {
          segments.at(-1).push(point);
        }
      }
      const lines = type === 'line' ? segments.filter(segment => segment.length >= 2).map(segment => {
        const [first, ...rest] = segment;
        let path = `M${first.x},${scaleY(first.value)}`;
        let previous = first;
        for (const point of rest) {
          const mid = (previous.x + point.x) / 2;
          path += ` C${mid},${scaleY(previous.value)} ${mid},${scaleY(point.value)} ${point.x},${scaleY(point.value)}`;
          previous = point;
        }
        return `<path d="${path} L${previous.x},${base} H${first.x} Z" fill="${lineColor}" fill-opacity=".13"/><path d="${path}" fill="none" stroke="${lineColor}" stroke-width="2.5"/>`;
      }).join('') : '';
      const labels = series.map(({ x, name, value }) => {
        const y = scaleY(value);
        const text = percent(value);
        const pill = type === 'line' ? `<rect x="${x - 23}" y="${y - 24}" width="46" height="16" rx="8" fill="#fff" stroke="#c9eedf"/>` : '';
        return `<text text-anchor="middle" x="${x}" y="${base + 23}">${name}</text>`
          + (value === null ? '' : `${pill}<text class="chart-value ${type === 'line' ? 'line-value' : ''}" text-anchor="middle" x="${x}" y="${y - 12}">${text}</text>`);
      }).join('');
      graph = rows + lines + markers + labels;
    }
    target.innerHTML = `<svg class="review-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${graph}</svg>`;
  }

  function fillKpis(panel, values) {
    $$('.kpi-number', panel).forEach((element, i) => { element.textContent = values[i] ?? ''; });
  }

  function school(panel, rows) {
    const grades = Object.keys(gradeGroups).map(key => [key, stats(inGrade(rows,key))]);
    const overall = stats(rows);
    const lowest = grades.filter(([,entry]) => entry.average !== null).sort((a,b)=>a[1].average-b[1].average)[0];
    fillKpis(panel,[percent(overall.average),percent(overall.pass),percent(overall.complete),lowest?.[0]||'—']);
    $('.heatmap-body',panel).innerHTML = grades.map(([key,entry]) => `<div class="heatmap-row" ${scope}><div class="grade-col" ${scope}><span ${scope}>${key}</span></div><div class="score-box ${entry.average >= 75 ? 'excellent' : entry.average >= 60 ? 'pass' : 'warning'}" ${scope}>${percent(entry.average)}</div></div>`).join('');
    $('.capability-top span:last-child',panel).textContent = percent(overall.average);
    $('.capability-fill',panel).style.width = (overall.average ?? 0)+'%';
    $('.school-engagement-panel tbody',panel).innerHTML = grades.map(([key,entry]) => `<tr class="ant-table-row"><td>${key}</td><td>${percent(entry.complete)}</td><td>${percent(entry.average)}</td><td>${percent(entry.pass)}</td><td>${entry.average===null ? '暫無數據' : entry.average<60 ? '需介入' : '—'}</td></tr>`).join('');
    plot($('.chart',panel),[4,3,2,1].map(bucket=>[`${13-bucket}月`,stats(rows.filter(row=>row.week===bucket)).average]),canvasIds.school[0],'line');
  }

  function byGrade(panel, rows) {
    const selected = inGrade(rows,grade.value);
    const summary = stats(selected);
    $('.kpi-top-label',panel).textContent = grade.value + ' 總人數';
    fillKpis(panel,[summary.count,percent(summary.average),percent(summary.pass),percent(summary.complete)]);
    const dims = dimensions.map((name,i) => [name,summary.average===null ? null : Math.min(100,Math.max(0,summary.average+[4,-4,2,-1][i]))]);
    const groups = gradeGroups[grade.value].map(key=>[key,stats(selected.filter(row=>row.group===key)).average]);
    const charts = $$('.chart',panel);
    plot(charts[0],dims,canvasIds.grade[0],'radar');
    plot(charts[1],groups,canvasIds.grade[1],'bar');
    plot(charts[2],groups,canvasIds.grade[2],'line');
    fillWeak($('.weak-problem-list',panel),dims);
    const ranked = groups.filter(([,value])=>value!==null).sort((a,b)=>b[1]-a[1]);
    $$('.highlight-card',panel).forEach((card,i)=>{
      const item=i?ranked.at(-1):ranked[0];
      const textNodes=[...card.querySelectorAll('strong, b, .highlight-value, .highlight-name')];
      if(textNodes.length){ textNodes[0].textContent=item?.[0]||'—'; if(textNodes.length>1)textNodes.at(-1).textContent=percent(item?.[1]??null); }
    });
  }

  function fillWeak(list, dims) {
    if (!list) return;
    list.innerHTML=dims.filter(([,value])=>value!==null).sort((a,b)=>a[1]-b[1]).map(([name,value],i)=>`<div class="weak-problem-item" ${scope}><span class="rank-badge hot" ${scope}>${i+1}</span><div class="weak-problem-main" ${scope}><div class="weak-problem-top" ${scope}><span class="topic" ${scope}>${name}</span><span class="error" ${scope}>${percent(100-value)} 待加強</span></div><div class="weak-track" ${scope}><div class="weak-fill hot" ${scope} style="width:${100-value}%"></div></div></div></div>`).join('') || '<div class="review-empty">暫無數據</div>';
  }

  function byClass(panel, rows) {
    const selected = rows.filter(row=>row.group===group.value && row.week<=Number(period.value));
    const ordered = [...selected].sort((a,b)=>(b.score??-1)-(a.score??-1));
    const statsByWeek = [4,3,2,1].filter(week=>week<=Number(period.value)).map(week=>[`第 ${5-week} 週`,stats(selected.filter(row=>row.week===week)).average]);
    plot($('.chart',panel),statsByWeek,canvasIds.class[0],'line');
    const weak = $('.class-right-col .small-panel:first-child > div',panel);
    if (weak) weak.className='weak-problem-list';
    const avg=stats(selected).average;
    fillWeak(weak,dimensions.slice(0,3).map((name,i)=>[name,avg===null?null:Math.max(0,avg-i)]));
    $('.class-students-panel tbody',panel).innerHTML=ordered.map(({name,code,score},i)=>`<tr class="ant-table-row"><td>${score===null?'—':i+1}</td><td>${name}</td><td>${percent(score)}</td><td>${percent(score)}</td><td>${score===null?'0%':'100%'}</td><td><button type="button" class="ant-btn ant-btn-link" data-student="${code}">查看詳情</button></td></tr>`).join('') || '<tr><td colspan="6" class="review-empty">暫無學生數據</td></tr>';
  }

  const detail = $('#student-detail');
  const analysis = $('.analysis-view');
  let activeStudent = null;
  function studentDimensions(score) {
    return [...dimensions, '錯字'].map((name, index) => [
      name, score === null ? null : Math.min(100, Math.max(0, score + [4, -4, 2, -1, -3][index])),
    ]);
  }

  function showStudent(code) {
    const student = all[year.value].find(row => row.code === code);
    if (!student) return;
    activeStudent = code;
    const dims = studentDimensions(student.score);
    $('.student-name',detail).textContent=student.name;
    $('.student-meta',detail).textContent=student.group + ' 作文班 · 學號 ' + student.code;
    const values=$$('.summary-kpi-value',detail);
    values[0].textContent=percent(student.score);
    values[1].textContent=student.score===null ? '—' : String(dims.filter(([,n])=>n<60).length);
    $('.skill-item-list',detail).innerHTML=dims.map(([label,value])=>{
      const status = value === null ? ['gray','暫無數據'] : value >= 80 ? ['green','優異'] : value >= 60 ? ['blue','良好'] : ['orange','待加強'];
      return `<div class="skill-item" data-v-0f1f1754><div class="skill-item-left" data-v-0f1f1754><span class="skill-line ${status[0]}" data-v-0f1f1754></span><div><div class="skill-name" data-v-0f1f1754>${label}</div><div class="skill-score-tip" data-v-0f1f1754>掌握度 ${percent(value)}</div></div></div><div class="skill-item-right" data-v-0f1f1754><span class="skill-level-text ${status[0]}" data-v-0f1f1754>${status[1]}</span></div></div>`;
    }).join('');
    analysis.hidden=true;
    detail.hidden=false;
    plot($('.chart',detail),dims,'命題寫作能力雷達圖','radar');
    $('.back-btn',detail).focus();
    window.scrollTo(0,0);
  }

  $('.back-btn',detail).addEventListener('click',()=>{
    activeStudent=null;
    detail.hidden=true;
    analysis.hidden=false;
    render();
  });
  document.addEventListener('click',event=>{
    const entry=event.target.closest('[data-student]');
    if(entry) showStudent(entry.dataset.student);
  });

  function render() {
    for (const v of views) v.hidden=v.dataset.view!==active;
    for (const el of $$('[data-filter]')) el.hidden=el.dataset.filter!==active;
    for (const tab of tabs) {
      const isActive=tab.dataset.mode===active;
      tab.classList.toggle('active',isActive);
      tab.classList.toggle('purple',isActive && active==='school');
      tab.classList.toggle('blue',isActive && active!=='school');
      tab.setAttribute('aria-pressed',String(isActive));
    }
    const rows=all[year.value];
    const panel=$(`[data-view="${active}"]`);
    if (active==='school') school(panel,rows);
    if (active==='grade') byGrade(panel,rows);
    if (active==='class') byClass(panel,rows);
  }

  options(year,[['2026','2026'],['2025','2025']]);
  const grades=Object.keys(gradeGroups).map(key=>[key,key]);
  options(grade,grades);
  options(classGrade,grades);
  grade.value='P2';
  classGrade.value='P2';
  function classOptions() { options(group,gradeGroups[classGrade.value].map(key=>[key,key+' 作文班'])); }
  classOptions();
  options(period,[['4','近一個月'],['1','近一週']]);
  tabs.forEach(tab=>tab.addEventListener('click',()=>{active=tab.dataset.mode; render();}));
  [year,grade,group,period].forEach(select=>select.addEventListener('change',render));
  classGrade.addEventListener('change',()=>{classOptions(); render();});
  const sidebar = $$('.ant-menu-item a').find(a=>a.textContent.trim()==='學情分析');
  if(sidebar){
    sidebar.href='#school';
    sidebar.addEventListener('click',event=>{event.preventDefault();activeStudent=null;detail.hidden=true;analysis.hidden=false;active='school';render();});
  }
  const demandTrigger = $('.review-demand-trigger');
  const demandCard = $('#learning-demand-card');
  function placeDemand() {
    if (demandCard.hidden) return;
    const rect = demandTrigger.getBoundingClientRect();
    demandCard.style.left = Math.max(12, Math.min(rect.right + 12, innerWidth - demandCard.offsetWidth - 12)) + 'px';
    demandCard.style.top = Math.max(12, Math.min(rect.top, innerHeight - demandCard.offsetHeight - 12)) + 'px';
  }
  function setDemand(open, restoreFocus = false) {
    demandCard.hidden = !open;
    demandTrigger.setAttribute('aria-expanded', String(open));
    if (open) placeDemand();
    if (restoreFocus) demandTrigger.focus();
  }
  demandTrigger.addEventListener('click', event => {
    event.stopPropagation();
    setDemand(demandCard.hidden);
  });
  $('.review-demand-close', demandCard).addEventListener('click', () => setDemand(false, true));
  document.addEventListener('pointerdown', event => {
    if (!demandCard.hidden && !demandCard.contains(event.target) && !demandTrigger.contains(event.target)) setDemand(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !demandCard.hidden) setDemand(false, demandCard.contains(document.activeElement));
  });
  window.addEventListener('resize', () => {
    placeDemand();
    if (activeStudent === null) render();
    else {
      const student = all[year.value].find(row => row.code === activeStudent);
      plot($('.chart', detail), studentDimensions(student.score), '命題寫作能力雷達圖', 'radar');
    }
  });
  window.addEventListener('scroll', placeDemand, true);
  render();
  const initial=new URLSearchParams(location.search).get('student');
  if(initial) {
    const code=initial.toLowerCase()==='p401'?'P201':initial.toUpperCase();
    const selected=all[year.value].find(row=>row.code===code);
    if(selected){
      active='class';
      classGrade.value=Object.keys(gradeGroups).find(key=>gradeGroups[key].includes(selected.group));
      classOptions();
      group.value=selected.group;
      render();
      showStudent(code);
    }
  }
  setDemand(true);
})();
