(() => {
  const sections = {
    share: {
      path: '学员管理 / 分享邀请',
      title: '分享邀请',
      summary: '同一菜单内查看海报配置、邀请成果、登记资料和渠道效果。学生分享与新用户登记产生的记录，分别进入对应页面。',
      pages: [
        { kind: 'related', title: '赠课海报配置', href: 'admin.html?modal=config', update: '海报配置是学生分享页的数据来源，本图仅说明关联。', features: '提供海报、文案和赠堂数供学生端选择。', data: '海报配置 → 学生分享页。' },
        { kind: 'new', title: '邀请明细', href: 'admin.html?tab=invitations', update: '展示邀请人、被邀请人、分享渠道和邀请时间。', features: '按邀请双方、渠道及日期筛选。', data: '读取邀请关系；同一记录也供邀请统计汇总。' },
        { kind: 'new', title: '邀请统计', href: 'admin.html?tab=invite-stats', update: '展示参与邀请人数、邀请新用户数及邀请人成果。', features: '按日期、邀请人、学管、顾问和渠道筛选；人数、时间表头可切换升降序，可查看对应明细。', data: '按邀请人汇总邀请关系；人数按用户去重。' },
        { kind: 'new', title: '登记列表', href: 'admin.html?tab=registrations', update: '展示成功提交的咨询资料，并在线索管理状态旁标记深蓝色图标与“同步数据”。', features: '按登记人、邀请人、状态查询；线索处理在课程顾问页面进行。', data: '读取登记记录；线索状态由课程顾问处理后同步，跟进备注仅在课程顾问页面展示。' },
        { kind: 'new', title: '渠道统计', href: 'admin.html?tab=channels', update: '展示访问人数、登记人数、已试课人数、已报名人数、登记转化率和已报名转化率，并说明总体口径。', features: '按日期、渠道、邀请人筛选；点击渠道行查看该范围的登记明细。', data: '汇总访问事件与成功登记；渠道明细沿用当前筛选条件。' }
      ],
      relations: [
        { label: '课程顾问 / 线索管理', target: 'leads', note: '登记记录进入线索池，线索状态回写登记列表。' },
        { label: '课程顾问 / 线索跟进', target: 'follow', note: '跟进备注和状态使用同一条登记记录。' }
      ]
    },
    leads: {
      path: '课程顾问 / 线索管理',
      title: '线索管理',
      summary: '新用户成功提交咨询后形成登记记录，课程顾问在此处理线索；后台登记列表显示同一条记录的最新状态。',
      pages: [
        { kind: 'change', title: '线索列表', href: 'admin.html?page=leads', update: '客户来源增加“分享赠堂”选项及红色“需求”标识。', features: '查看联系人、学习需求、来源和当前状态；按状态处理线索。', data: '登记记录 → 线索管理；状态变化 → 登记列表同步显示。' }
      ],
      relations: [
        { label: '分享邀请 / 登记列表', target: 'share', note: '查看原始登记资料与同步后的状态。' },
        { label: '课程顾问 / 线索跟进', target: 'follow', note: '在同一线索上记录后续沟通。' }
      ]
    },
    follow: {
      path: '课程顾问 / 线索跟进',
      title: '线索跟进',
      summary: '顾问继续处理已登记的咨询线索；线索状态与登记列表同步，跟进备注保留在课程顾问页面。',
      pages: [
        { kind: 'change', title: '跟进记录', href: 'admin.html?page=follow', update: '客户来源增加“分享赠堂”选项及红色“需求”标识。', features: '查看线索详情，更新跟进状态，填写沟通备注并保存。', data: '线索跟进 → 状态同步至登记列表、线索管理；备注保留在课程顾问页面。' }
      ],
      relations: [
        { label: '课程顾问 / 线索管理', target: 'leads', note: '从线索池进入相应记录。' },
        { label: '分享邀请 / 登记列表', target: 'share', note: '核对登记人资料及状态回写。' }
      ]
    }
  };

  const nav = document.querySelector('.menu-map-nav');
  const content = document.getElementById('menu-map-content');
  if (!nav || !content) return;
  const menuOrder = ['share', 'leads', 'follow'];
  function render(key) {
    const selected = key === 'all' || key in sections ? key : 'all';
    const section = sections[selected];
    const rows = selected === 'all'
      ? menuOrder.flatMap(menu => sections[menu].pages.map(page => ({ menu: sections[menu].path, page })))
      : section.pages.map(page => ({ menu: section.path, page }));
    nav.querySelectorAll('[data-menu]').forEach(button => {
      const active = button.dataset.menu === selected;
      button.classList.toggle('active', active);
      button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    const title = selected === 'all' ? '全部页面汇总' : section.title;
    const description = selected === 'all'
      ? '按后台菜单汇总本轮相关页面；点击左侧菜单可只看该菜单。表格逐页标明新页面、需求调整或仅关联数据，并说明功能点与跨菜单数据关系。'
      : section.summary;
    const kindLabels = { new: '新页面', change: '需求调整', related: '仅关联数据' };
    const headingKind = { share: 'new', leads: 'change', follow: 'change' }[selected];
    content.innerHTML = `<div class="menu-map-heading"><p>${selected === 'all' ? '后台菜单 / 全部' : section.path}</p><h3>${title}${headingKind ? `<span class="menu-kind menu-kind-${headingKind}">${kindLabels[headingKind]}</span>` : ''}<span class="menu-map-count">共 ${rows.length} 个页面</span></h3><p>${description}</p></div><div class="menu-table-wrap"><table class="menu-table" aria-label="后台菜单需求汇总"><colgroup><col class="menu-col"><col class="page-col"><col class="update-col"><col class="feature-col"><col class="data-col"><col class="link-col"></colgroup><thead><tr><th scope="col">所属菜单</th><th scope="col">页面</th><th scope="col">页面需求／关系说明</th><th scope="col">功能点</th><th scope="col">数据与菜单关联</th><th scope="col">入口</th></tr></thead><tbody>${rows.map(({ menu, page }, index) => `<tr class="menu-row-${page.kind}${index && rows[index - 1].menu !== menu ? ' group-start' : ''}"><td class="menu-table-path">${menu.replace(' / ', '<br>› ')}</td><th scope="row">${page.title}<span class="menu-kind menu-kind-${page.kind}">${kindLabels[page.kind]}</span></th><td>${page.update}</td><td>${page.features}</td><td>${page.data}</td><td><a href="${page.href}" aria-label="打开${page.title}">打开 ↗</a></td></tr>`).join('')}</tbody></table></div>`;
  }
  nav.addEventListener('click', event => {
    const button = event.target.closest('[data-menu]');
    if (!button) return;
    location.hash = 'menu-' + button.dataset.menu;
    render(button.dataset.menu);
  });
  window.addEventListener('hashchange', () => render(location.hash.replace('#menu-', '')));
  render(location.hash.replace('#menu-', '') || 'all');
})();
