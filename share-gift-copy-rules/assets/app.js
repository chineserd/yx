(() => {
  const students = [
    {name:'何嘉嘉',code:'HKC47044',manager:'彭分兰',advisor:'谢丽莎',total:100,expired:0,shareMonth:'2026-11',grants:[['2026-12-01',5],['2026-12-02',6],['2026-12-03',6]]},
    {name:'陈馨芯',code:'HKC103237',manager:'彭分兰',advisor:'卢行飞',total:110,expired:1,shareMonth:'2026-11',grants:[['2026-12-04',8],['2026-12-05',9]]},
    {name:'静颜Jayda',code:'HKC107099',manager:'彭分兰',advisor:'彭分兰',total:128,expired:1,shareMonth:'2026-11',grants:[['2026-12-06',10],['2026-12-07',17]]}
  ];
  const form = document.getElementById('statsFilters');
  const mode = document.getElementById('periodMode');
  const startInput = document.getElementById('dateStart');
  const endInput = document.getElementById('dateEnd');
  const error = document.getElementById('filterError');
  const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const utcDate = value => new Date(`${value}T00:00:00Z`);
  const iso = value => value.toISOString().slice(0,10);
  const monthStart = value => `${value.slice(0,7)}-01`;
  const monday = value => {const date=utcDate(value);date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);return iso(date);};
  const lifetime = student => student.grants.reduce((sum,[,count])=>sum+count,0);
  const inRange = (student,start,end) => student.grants.reduce((sum,[date,count])=>sum+(date>=start&&date<=end?count:0),0);
  const parts = value => {const [year,month,day]=value.split('-').map(Number);return {year,month,day};};
  function displayRange(start,end){
    const a=parts(start),b=parts(end);
    return a.year===b.year?`${a.month}月${a.day}日—${b.month}月${b.day}日`:`${a.year}年${a.month}月${a.day}日—${b.year}年${b.month}月${b.day}日`;
  }
  function defaultDates(){const current=today();mode.value='custom';startInput.value=monthStart(current);endInput.value=current;}
  function filteredStudents(){
    const name=form.elements.name.value.trim();
    const code=form.elements.code.value.trim().toLowerCase();
    const manager=form.elements.manager.value;
    const advisor=form.elements.advisor.value;
    const share=form.elements.share.value;
    const remaining=form.elements.remaining.value;
    const currentMonth=today().slice(0,7);
    return students.filter(student=>{
      const left=student.total-lifetime(student)-student.expired;
      const shared=student.shareMonth===currentMonth;
      return student.name.includes(name)&&student.code.toLowerCase().includes(code)&&(!manager||student.manager===manager)&&(!advisor||student.advisor===advisor)&&(share==='all'||(share==='shared'?shared:!shared))&&(remaining===''||left>Number(remaining));
    });
  }
  function render(){
    const start=startInput.value,end=endInput.value;
    if(!start||!end){error.textContent='请选择完整的开始和结束日期';return;}
    if(start>end){error.textContent='开始日期不能晚于结束日期';return;}
    error.textContent='';
    const rows=filteredStudents();
    const count=rows.reduce((sum,student)=>sum+inRange(student,start,end),0);
    document.getElementById('periodCount').textContent=String(count);
    document.getElementById('periodRangeLabel').textContent=`（${displayRange(start,end)}）`;
    document.getElementById('resultCount').textContent=`共 ${rows.length} 条记录`;
    document.getElementById('statsRows').innerHTML=rows.length?rows.map(student=>{
      const left=student.total-lifetime(student)-student.expired;
      return `<tr><td>${student.name}</td><td>${student.code}</td><td>${student.manager}</td><td>${student.advisor}</td><td>${left}</td><td>${lifetime(student)}</td><td>${inRange(student,start,end)}</td><td>${student.shareMonth}</td><td>${student.expired}</td><td>${student.total}</td></tr>`;
    }).join(''):'<tr><td colspan="10" style="text-align:center;padding:22px">暂无符合条件的学员</td></tr>';
  }
  mode.addEventListener('change',()=>{
    const current=today();
    if(mode.value==='month'){startInput.value=monthStart(current);endInput.value=current;}
    if(mode.value==='week'){startInput.value=monday(current);endInput.value=current;}
  });
  form.addEventListener('submit',event=>{event.preventDefault();render();});
  form.addEventListener('reset',()=>setTimeout(()=>{defaultDates();render();},0));
  const help=document.getElementById('helpDialog');
  document.getElementById('helpButton').addEventListener('click',()=>help.showModal());
  document.getElementById('closeHelp').addEventListener('click',()=>help.close());
  const cards=[...document.querySelectorAll('.req-card')];
  function focusRequirement(id){
    cards.forEach(card=>card.classList.toggle('active',card.dataset.target===id));
    document.querySelectorAll('.requirement-focus').forEach(element=>element.classList.remove('requirement-focus'));
    const target=document.querySelector(`[data-requirement="${id}"]`);
    if(target){target.classList.add('requirement-focus');target.scrollIntoView({behavior:'smooth',block:'nearest'});}
  }
  cards.forEach(card=>card.addEventListener('click',()=>focusRequirement(card.dataset.target)));
  document.querySelectorAll('[data-requirement]').forEach(element=>element.addEventListener('click',event=>{
    event.stopPropagation();
    const id=element.dataset.requirement;
    cards.forEach(card=>card.classList.toggle('active',card.dataset.target===id));
  }));
  defaultDates();
  render();
})();
