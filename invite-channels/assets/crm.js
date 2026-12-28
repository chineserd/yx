(() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const manageFields = [
    ['地区','region','select',['香港/HK','中国香港/CN HK','澳门/Macau']],['昵称','nickname','text'],
    ['学生姓名','studentName','text'],['客户来源','source','select',['网站落地页','分享海报','分享赠堂','手动新增','app']],
    ['联系方式','phone','phone'],['首次咨询','firstConsult','date'],
    ['咨询课程','course','select',['中文课程','识字课程','阅读写作','普通话课程']],
    ['广告类型','adType','select',['网站','社交媒体','海报']],['跟进时间','followTime','date'],
    ['跟进人','assignee','text'],['创建时间','createdAt','date'],
    ['是否重复','duplicate','select',['是','否']]
  ];
  const followFields = [
    ['地区','region','select',['香港/HK','中国香港/CN HK','澳门/Macau']],
    ['年级','grade','select',['K1','K2','K3','P1','P2','P3']],
    ['学生姓名','studentName','text'],['学生编号','studentCode','text'],['沟通内容','note','text'],
    ['客户来源','source','select',['网站落地页','分享海报','分享赠堂','手动新增','app']],
    ['跟进状态','followStatus','select',['待跟进','跟进中','已联系']],
    ['线索状态','leadStatus','select',ScanLeads.statuses],['联系方式','phone','phone'],
    ['跟进时间','followTime','date'],['下次跟进','nextFollow','date'],
    ['跟进人','assignee','text'],['客户类型','customerType','select',['新客户','老客户']],
    ['创建时间','createdAt','date'],['广告类型','adType','select',['网站','社交媒体','海报']],
    ['首次咨询课程','course','select',['中文课程','识字课程','阅读写作','普通话课程']],
    ['pancake保存','pancakeTime','date']
  ];
  let page = 'leads', status = '新线索', followGroup = '全部', query = {};
  let pageNumber = 1, sortKey = '', sortAsc = false, action = '', ids = [];
  const title = () => page === 'leads' ? '线索管理' : '线索跟进';
  const btn = (label, kind=label) => '<button type="button" class="crm-link" data-action="' + kind + '">' + esc(label) + '</button>';
  const cell = value => '<td>' + esc(value) + '</td>';
  const copyCell = value => '<td><span class="crm-copy-cell">' + esc(value) + (value && value !== '—' ? '<button type="button" data-copy="' + esc(value) + '" aria-label="复制">▣</button>' : '') + '</span></td>';
  const sortHead = (label,key) => '<th><button type="button" class="crm-sort" data-sort="' + key + '">' + label + ' ↕</button></th>';
  function field([label,name,kind,options]) {
    let control;
    if (kind === 'select') control = '<select name="' + name + '"><option value="">请选择</option>' + options.map(v => '<option>' + esc(v) + '</option>').join('') + '</select>';
    else if (kind === 'date') control = '<span class="crm-date-range"><input type="date" name="' + name + 'Start" aria-label="' + label + '开始日期"><span>~</span><input type="date" name="' + name + 'End" aria-label="' + label + '结束日期"></span>';
    else if (kind === 'phone') control = '<span class="crm-phone-filter"><select name="contactType" aria-label="联系方式类型"><option>手机号</option><option>WhatsApp</option></select><input name="' + name + '" placeholder="请输入手机号"></span>';
    else control = '<input name="' + name + '" placeholder="请输入">';
    return '<label class="crm-field"><span>' + label + '：' + (name === 'source' ? '<em class="crm-requirement">需求</em><em class="phase-badge phase-v10">V1.0</em>' : '') + '</span>' + control + '</label>';
  }
  function source(row) {
    if (row.source) return row.source;
    if (row.origin === 'manual') return '手动新增';
    if (row.origin === 'demo-channel' || row.channel) return '分享赠堂';
    return '网站落地页';
  }
  function display(row,all) {
    const duplicate = Boolean(row.phone && all.filter(other => other.phone === row.phone).length > 1);
    return {
      nickname:row.parentName || '—',studentName:row.studentName || row.parentName || '—',
      duplicate:duplicate ? '是':'否',phone:row.phone || '—',source:source(row),
      region:row.region || '香港/HK',inSchool:row.inSchool || '未知',
      firstConsult:row.time || '—',course:row.course || '—',adType:row.adType || '—',
      avatar:row.avatar || '—',satisfaction:row.satisfaction || '—',intent:row.intent || '—',
      createdAt:row.createdAt || row.time || '—',
      followTime:row.updatedAt || (row.status === '跟进中' ? row.time : '—'),
      assignee:row.assignee || '—',note:row.note || '—',studentCode:row.studentCode || '—',
      grade:row.grade || '—',followStatus:row.legacyFollowStatus || (row.note ? '已联系':'待跟进'),
      leadStatus:row.status || '—',nextFollow:row.nextFollow || '—',
      customerType:row.customerType || '—',pancakeTime:row.pancakeTime || '—',
      assignedAt:row.assignedAt || '—',assigner:row.assigner || '—'
    };
  }
  function matches(d) {
    for (const [key,value] of Object.entries(query)) {
      if (!value || key === 'contactType') continue;
      if (key.endsWith('Start') || key.endsWith('End')) {
        const date = String(d[key.replace(/(Start|End)$/,'')] || '').slice(0,10);
        if (date === '—' || (key.endsWith('Start') ? date < value : date > value)) return false;
      } else if (!String(d[key] ?? '').toLowerCase().includes(String(value).toLowerCase())) return false;
    }
    return true;
  }
  function visibleRows() {
    const all = ScanLeads.readAll();
    const rows = all.map(row => ({row,d:display(row,all)})).filter(({row,d}) => {
      if (page === 'leads' && status !== '全部' && row.status !== status) return false;
      if (page === 'follow' && followGroup === '新分配学员' && !row.assignee) return false;
      if (page === 'follow' && followGroup === '即将释放学员' && row.status !== '释放线索') return false;
      return matches(d);
    });
    if (sortKey) rows.sort((a,b) => String(a.d[sortKey]).localeCompare(String(b.d[sortKey]),'zh-CN') * (sortAsc ? 1:-1));
    return rows;
  }
  function renderFilters() {
    const form = $('crmFilters');
    if (form.dataset.page === page) return;
    form.dataset.page = page;
    form.innerHTML = (page === 'leads' ? manageFields:followFields).map(field).join('') +
      '<div class="crm-filter-actions"><button class="primary" type="submit">查询</button><button class="secondary" type="reset">重置</button></div>';
  }
  function renderToolbar() {
    const labels = page === 'leads' ? [...ScanLeads.statuses,'全部'] : ['新分配学员','即将释放学员','全部'];
    const current = page === 'leads' ? status:followGroup;
    $('crmToolbar').innerHTML = '<nav aria-label="' + title() + '状态">' +
      labels.map(s => '<button type="button" data-status="' + s + '" aria-pressed="' + (s===current) + '">' + s + '</button>').join('') +
      '</nav>' + (page === 'leads' ? '<aside>' + ['批量分配','新增线索','导出'].map(s => '<button type="button" data-action="' + s + '">' + s + '</button>').join('') + '</aside>':'');
  }
  function renderManage(rows) {
    $('crmHead').innerHTML = '<tr><th><input id="crmAll" type="checkbox" aria-label="全选当前页线索"></th><th>昵称</th><th>学生姓名</th><th>是否重复</th><th>第一联系人电话</th><th>客户来源</th><th>地区</th><th>在读状态</th>' +
      sortHead('首次咨询时间','firstConsult') + '<th>首次咨询课程</th><th class="crm-manage-action">操作</th></tr>';
    $('crmRows').innerHTML = rows.map(({row:r,d}) => '<tr data-id="' + esc(r.id) + '"><td><input class="crm-select" type="checkbox" aria-label="选择' + esc(d.nickname) + '"></td><td>' + btn(d.nickname,'查看详情') + '</td><td>' + btn(d.studentName,'查看详情') + '</td>' +
      cell(d.duplicate) + copyCell(d.phone) + [d.source,d.region,d.inSchool,d.firstConsult,d.course].map(cell).join('') +
      '<td class="crm-manage-action">' + btn('分配') + btn('无效') + '</td></tr>').join('') ||
      '<tr><td class="crm-empty" colspan="11">暂无符合条件的线索</td></tr>';
  }
  function renderFollow(rows) {
    $('crmHead').innerHTML = '<tr><th class="crm-follow-action">操作</th><th>最近沟通记录</th><th>聊天记录</th><th>客户意向度</th><th>跟进人</th><th>学生姓名</th><th>学生编号</th><th>手机号</th><th>是否重复</th><th>来源</th><th>线索状态</th><th>年级</th><th>广告类型</th><th>首次咨询课程</th><th>pancake保存时间</th><th>下次跟进时间</th><th>分配时间</th>' +
      sortHead('跟进时间','followTime') + sortHead('系统创建时间','createdAt') + '<th>分配人</th></tr>';
    $('crmRows').innerHTML = rows.map(({row:r,d}) => '<tr data-id="' + esc(r.id) + '"><td class="crm-follow-action"><span class="crm-follow-actions">' +
      ['跟进','释放','无效','无意向','重新分配'].map(s => btn(s)).join('') + '</span></td>' + cell(d.note) +
      '<td>' + btn('查看记录') + '</td>' + [d.intent,d.assignee].map(cell).join('') +
      '<td>' + btn(d.studentName,'查看详情') + '</td>' + copyCell(d.studentCode) + copyCell(d.phone) +
      [d.duplicate,d.source,d.leadStatus,d.grade,d.adType,d.course,d.pancakeTime,d.nextFollow,d.assignedAt,d.followTime,d.createdAt,d.assigner].map(cell).join('') + '</tr>').join('') ||
      '<tr><td class="crm-empty" colspan="20">暂无符合条件的线索</td></tr>';
  }
  function renderPages(total) {
    const size = Number($('crmPageSize').value), pages = Math.max(1,Math.ceil(total/size));
    pageNumber = Math.min(pageNumber,pages);
    const start = Math.max(1,Math.min(pageNumber-2,pages-4));
    const numbers = Array.from({length:Math.min(5,pages)},(_,i) => start+i);
    $('crmCount').textContent = '总记录数: ' + total;
    $('crmPages').innerHTML = '<button data-page="' + (pageNumber-1) + '" ' + (pageNumber===1?'disabled':'') + ' aria-label="上一页">‹</button>' +
      numbers.map(n => '<button data-page="' + n + '" ' + (n===pageNumber?'aria-current="page"':'') + '>' + n + '</button>').join('') +
      '<button data-page="' + (pageNumber+1) + '" ' + (pageNumber===pages?'disabled':'') + ' aria-label="下一页">›</button>';
  }
  function render() {
    renderFilters(); renderToolbar();
    $('crmPage').dataset.view = page;
    const rows = visibleRows();
    renderPages(rows.length);
    const size = Number($('crmPageSize').value);
    const current = rows.slice((pageNumber-1)*size,pageNumber*size);
    if (page === 'leads') renderManage(current); else renderFollow(current);
  }
  function edit(kind,selected) {
    action=kind; ids=selected;
    if (kind === '批量分配' && !ids.length) { showToast('请先选择线索'); return; }
    const row = ScanLeads.readAll().find(r => r.id === ids[0]) || {};
    const fields = $('crmFields');
    $('crmDialogTitle').textContent=kind;
    $('crmSave').hidden=['查看记录','查看详情'].includes(kind);
    if (kind === '新增线索') fields.innerHTML='<label>昵称<input name="person" required maxlength="60"></label><label>学生姓名<input name="student" maxlength="60"></label><label>第一联系人电话<input name="phone" maxlength="30"></label><label>地区<input name="region" maxlength="40"></label>';
    else if (kind.includes('分配')) fields.innerHTML='<label>跟进人<input name="owner" required maxlength="60" value="' + esc(row.assignee || '') + '"></label>';
    else if (kind === '跟进') fields.innerHTML='<label>沟通记录<textarea name="note" required maxlength="500"></textarea></label><label>下次跟进日期<input name="nextFollow" type="date"></label>';
    else if (kind === '查看记录') {
      const notes=(row.history||[]).map(h => h.time+' · '+h.text);
      if (row.note && !notes.some(n => n.includes(row.note))) notes.push(row.note);
      fields.innerHTML=notes.map(n => '<p>'+esc(n)+'</p>').join('') || '<p>暂无沟通记录</p>';
    } else if (kind === '查看详情') {
      const d=display(row,ScanLeads.readAll());
      fields.innerHTML='<dl class="crm-details">'+[['昵称',d.nickname],['学生姓名',d.studentName],['第一联系人电话',d.phone],['客户来源',d.source],['地区',d.region],['线索状态',d.leadStatus],['首次咨询时间',d.firstConsult],['沟通记录',d.note]].map(([k,v]) => '<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>';
    } else fields.textContent='确认对「'+(row.parentName||'所选线索')+'」执行「'+kind+'」？';
    $('crmDialog').showModal();
  }
  function exportRows() {
    const values=[['昵称','学生姓名','是否重复','第一联系人电话','客户来源','地区','线索状态','首次咨询时间'],...visibleRows().map(({d}) => [d.nickname,d.studentName,d.duplicate,d.phone,d.source,d.region,d.leadStatus,d.firstConsult])];
    const csv=values.map(cols => cols.map(v => '"'+String(v||'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='线索管理.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('crmFilters').addEventListener('submit',e => {e.preventDefault();query=Object.fromEntries(new FormData(e.currentTarget));pageNumber=1;render()});
  $('crmFilters').addEventListener('reset',() => {query={};pageNumber=1;status='新线索';followGroup='全部';queueMicrotask(render)});
  $('crmPage').addEventListener('click',e => {
    const copy=e.target.closest('[data-copy]');
    if(copy){navigator.clipboard.writeText(copy.dataset.copy).then(()=>showToast('已复制')).catch(()=>showToast('复制失败，请手动复制'));return}
    if(e.target.id==='crmAll'){$('crmRows').querySelectorAll('.crm-select').forEach(i=>i.checked=e.target.checked);return}
    const pageBtn=e.target.closest('[data-page]');if(pageBtn){pageNumber=Number(pageBtn.dataset.page);render();return}
    const sortBtn=e.target.closest('[data-sort]');if(sortBtn){sortAsc=sortKey===sortBtn.dataset.sort?!sortAsc:false;sortKey=sortBtn.dataset.sort;render();return}
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.status){if(page==='leads')status=b.dataset.status;else followGroup=b.dataset.status;pageNumber=1;render();return}
    if(b.dataset.action==='导出'){exportRows();return}
    const row=b.closest('tr');
    if(b.dataset.action)edit(b.dataset.action,row?[row.dataset.id]:Array.from($('crmRows').querySelectorAll('.crm-select:checked'),i=>i.closest('tr').dataset.id));
  });
  $('crmPageSize').addEventListener('change',()=>{pageNumber=1;render()});
  $('crmClose').onclick=()=>$('crmDialog').close();
  $('crmForm').onsubmit=e=>{
    e.preventDefault();const data=new FormData(e.target),rows=ScanLeads.readAll(),time=new Date().toLocaleString('zh-CN');
    const value=k=>String(data.get(k)||'').trim();
    if(['person','owner','note'].some(k=>data.has(k)&&!value(k))){showToast('请填写有效内容');return}
    if(action==='新增线索')rows.unshift({id:'CRM-'+Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-'),origin:'manual',parentName:value('person'),studentName:value('student'),phone:value('phone'),region:value('region'),time,status:'新线索'});
    for(const row of rows.filter(r=>ids.includes(r.id))){
      if(action.includes('分配')){row.assignee=value('owner');row.status='跟进中';row.assignedAt=time}
      else if(action==='跟进'){row.note=value('note');row.history=[...(row.history||[]),{time,text:row.note}];row.status='跟进中';row.nextFollow=value('nextFollow');row.updatedAt=time}
      else if(action==='无意向')row.intent='无意向';
      else if(action==='释放'){row.status='释放线索';row.assignee=''}
      else if(action==='无效')row.status='无效';
    }
    try{ScanLeads.writeAll(rows);$('crmDialog').close();showToast('已保存');render()}catch{showToast('保存失败，请重试')}
  };
  function navigate(name){const url=new URL(location.href);url.searchParams.set('page',name);history.pushState(null,'',url);showAdminPage(name)}
  document.querySelectorAll('[data-crm]').forEach(b=>b.onclick=()=>navigate(b.dataset.crm));
  $('tabCrmLeads').onclick=()=>navigate('leads');$('tabCrmFollow').onclick=()=>navigate('follow');
  for(const id of ['navShareGift','tabShareGift','navOrderList','tabOrderList'])$(id).addEventListener('click',()=>{
    const url=new URL(location.href);if(id.includes('Order'))url.searchParams.set('page','orders');else url.searchParams.delete('page');history.replaceState(null,'',url);
  });
  document.addEventListener('crm-page',e=>{page=e.detail;query={};pageNumber=1;$('crmFilters').dataset.page='';render()});
  window.addEventListener('leads-updated',render);window.addEventListener('storage',render);
  window.addEventListener('popstate',()=>showAdminPage(new URLSearchParams(location.search).get('page')||'invitations'));
  const initial=new URLSearchParams(location.search).get('page');
  if(['leads','follow'].includes(initial))showAdminPage(initial);
})();
