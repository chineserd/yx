(() => {
const form=document.getElementById('leadFilters'),body=document.getElementById('leadRows');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){
  const f=Object.fromEntries(new FormData(form));
  const rows=ScanLeads.read().filter(r=>(r.parentName+r.phone).includes(f.person.trim())&&(r.inviterName+r.inviter).includes(f.inviter.trim())&&(!f.status||r.status===f.status));
  document.getElementById('leadListCount').textContent='共 '+rows.length+' 条登记记录';
  body.innerHTML=rows.length?rows.map(r=>'<tr>'+[r.parentName,r.phone,r.age,r.needs||'—',r.inviterName+' / '+r.inviter,r.time,r.status||'待同步'].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="7" style="text-align:center;padding:32px">暂无符合条件的登记记录</td></tr>';
}
form.addEventListener('submit',e=>{e.preventDefault();render()});
form.addEventListener('reset',()=>setTimeout(render,0));
function heading(){
  if(document.querySelector('[data-tab="registrations"]').classList.contains('active'))document.querySelector('#shareGiftPage .page-header > div').innerHTML='<p class="breadcrumb">学员管理 / 分享邀请 / 登记列表</p><h1>登记列表</h1>';
}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',heading));
window.addEventListener('leads-updated',render);
window.addEventListener('storage',e=>{if(e.key===ScanLeads.key)render()});
window.addEventListener('focus',render);
heading();render();
})();
