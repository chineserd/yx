/* Review fixture only: qualification and reward rules remain undecided. */
(() => {
  const records = [
    {id:'INV20261029001',owner:'林雅晴',ownerId:'HKC108625',name:'陈**',userId:'U203891',phone:'+852 6*** 2186',source:'暑假中文陪学',poster:'P001',channel:'WhatsApp',shared:'2026-10-28 18:30',time:'2026-10-29 09:26'},
    {id:'INV20261027002',owner:'林雅晴',ownerId:'HKC108625',name:'李**',userId:'U203756',phone:'+852 9*** 3062',source:'趣味中文启蒙',poster:'P002',channel:'Facebook',shared:'2026-10-26 12:15',time:'2026-10-27 14:18'},
    {id:'INV20261023003',owner:'林雅晴',ownerId:'HKC108625',name:'王**',userId:'U203602',phone:'+852 5*** 1893',source:'暑假中文陪学',poster:'P001',channel:'朋友圈',shared:'2026-10-22 19:06',time:'2026-10-23 10:42'},
    {id:'INV20261022004',owner:'黄钰莹',ownerId:'HKC107276',name:'林**',userId:'U203521',phone:'+852 6*** 7520',source:'趣味中文启蒙',poster:'P002',channel:'WhatsApp',shared:'2026-10-21 16:25',time:'2026-10-22 11:08'}
  ];
  if(window.ScanLeads){
    ScanLeads.read().filter(r=>r.id.startsWith('DEMO-CHANNEL-WEEK-')).forEach((r,i)=>records.push({
      id:'INV-'+r.id,owner:r.inviterName,ownerId:r.inviter,name:r.parentName.slice(0,1)+'**',
      userId:'U2045'+r.id.slice(-10).replace(/\D/g,''),phone:'+852 5*** '+r.phone.slice(-4),
      source:r.poster,poster:'P'+String(r.posterId).padStart(3,'0'),channel:r.channel,shared:r.time,time:r.time
    }));
  }
  records.sort((a,b)=>b.time.localeCompare(a.time)||b.id.localeCompare(a.id));
  window.invitationRecords = records;
  const own = records.filter(r=>r.ownerId==='HKC108625');
  const appList=document.getElementById('appInviteList');
  if(appList){
    appList.innerHTML=own.map(r=>`<article class="invite-record"><strong>${r.name}</strong><div class="invite-record-time"><span>邀請時間</span><time datetime="${r.time.replace(' ','T')}">${r.time}</time></div></article>`).join('');
    document.querySelector('.invite-summary > strong').innerHTML=own.length+' <small>人</small>';
    document.querySelector('.invite-app-heading span').textContent='共 '+own.length+' 位好友';
  }
  const form=document.getElementById('inviteFilters');
  if(form){
    function render(){
      const data=new FormData(form), start=data.get('start'),end=data.get('end');
      document.getElementById('inviteFilterError').textContent=start&&end&&start>end?'开始日期不能晚于结束日期':'';
      if(start&&end&&start>end)return;
      const rows=records.filter(r=>(r.owner+r.ownerId).includes(data.get('inviter').trim())&&(r.name+r.userId).includes(data.get('invitee').trim())&&(!data.get('channel')||r.channel===data.get('channel'))&&(!start||r.time.slice(0,10)>=start)&&(!end||r.time.slice(0,10)<=end));
      document.getElementById('adminInviteSummary').innerHTML=`<span>当前结果 · 邀请人数<strong>${new Set(rows.map(r=>r.ownerId)).size}</strong></span><span>被邀请人数<strong>${new Set(rows.map(r=>r.userId)).size}</strong></span>`;
      document.getElementById('adminInviteList').innerHTML=rows.length?rows.map(r=>`<tr><td><span class="invite-person">${r.owner}<small>${r.ownerId}</small></span></td><td><span class="invite-person">${r.name}<small>${r.userId}</small></span></td><td>${r.channel}</td><td>${r.time}</td></tr>`).join(''):'<tr><td colspan="4" style="text-align:center;padding:48px">暂无符合条件的邀请记录，请调整筛选条件</td></tr>';
      document.getElementById('inviteCount').textContent=`共 ${rows.length} 条邀请记录`;
    }
    form.addEventListener('submit',e=>{e.preventDefault();render()});
    form.addEventListener('reset',()=>setTimeout(render,0));
    const header=document.querySelector('#shareGiftPage .page-header > div');
    const oldHeader=header.innerHTML;
    function heading(){if(document.querySelector('[data-tab="invitations"]').classList.contains('active'))header.innerHTML='<p class="breadcrumb">学员管理 / 分享邀请 / 邀请明细</p><h1>邀请明细</h1>';else header.innerHTML=oldHeader;}
    document.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',heading));heading();render();
  }
})();
