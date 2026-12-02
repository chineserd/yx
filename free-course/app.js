const courses = [
  {id:'monkey-moon',name:'猴子撈月',duration:'0:01:52',x:'6%',y:'15.7%'},
  {id:'fox-tiger',name:'狐假虎威',duration:'0:02:18',x:'94%',y:'15.7%'},
  {id:'frog-well',name:'井底之蛙',duration:'0:01:52',x:'6%',y:'35.5%'},
  {id:'snake-feet',name:'畫蛇添足',duration:'0:01:42',x:'94%',y:'35.5%'},
  {id:'rabbit-stump',name:'守株待兔',duration:'0:02:22',x:'6%',y:'55.3%'},
  {id:'cover-ears',name:'掩耳盜鈴',duration:'0:01:43',x:'94%',y:'55.3%'},
  {id:'worry-sky',name:'杞人憂天',duration:'0:02:20',x:'6%',y:'75%'},
  {id:'help-seedlings',name:'揠苗助長',duration:'0:02:11',x:'94%',y:'75%'},
  {id:'mend-pen',name:'亡羊補牢',duration:'0:02:11',x:'6%',y:'94.7%'},
  {id:'fool-move',name:'愚公移山',duration:'0:02:05',x:'94%',y:'94.7%'}
];

const storageKey = 'chineserd-free-course-events-v1';
const visitorKey = 'chineserd-free-course-visitor-v1';
const views = {form:document.getElementById('formView'),claim:document.getElementById('claimView'),courses:document.getElementById('coursesView'),player:document.getElementById('playerView')};
const isEmbed = new URLSearchParams(location.search).get('embed') === '1';
document.body.classList.toggle('embed',isEmbed);
let currentView = '';
let currentCourse = courses[0];
let playTimer = null;

function visitorId(){
  let id = localStorage.getItem(visitorKey);
  if(!id){id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);localStorage.setItem(visitorKey,id)}
  return id;
}
function events(){try{return JSON.parse(localStorage.getItem(storageKey)) || []}catch{return []}}
function record(type,courseId=''){
  const list=events();
  list.push({type,courseId,visitor:visitorId(),at:new Date().toISOString()});
  localStorage.setItem(storageKey,JSON.stringify(list));
}
function urlFor(view,courseId,{preserveEmbed=false}={}){
  const url=new URL(location.href);
  url.search='';url.hash='';url.searchParams.set('view',view);
  if(courseId)url.searchParams.set('course',courseId);
  if(preserveEmbed&&isEmbed)url.searchParams.set('embed','1');
  if(activeLanguage!=='zh-Hant')url.searchParams.set('lang',activeLanguage);
  return url;
}
function show(view,{push=true,count=true,courseId}={}){
  if(view==='admin'){location.href='admin.html';return}
  const next=views[view]?view:'form';
  if(next==='player')currentCourse=courses.find(c=>c.id===courseId)||courses[0];
  if(push)history.pushState({},'',urlFor(next,next==='player'?currentCourse.id:'',{preserveEmbed:true}));
  currentView=next;
  Object.entries(views).forEach(([key,el])=>{el.hidden=key!==next});
  document.querySelectorAll('.prototype-tab').forEach(tab=>{
    const active=(next==='claim'?'form':next==='player'?'courses':next)===tab.dataset.nav;
    if(active)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
  });
  if(next==='courses'&&count)record('page_view');
  if(next==='player')renderPlayer();
  document.title=(next==='player'?courseName(courses.indexOf(currentCourse)):i18nText('pageTitle'))+'｜中文路';
  window.scrollTo(0,0);
}

function renderCourses(){
  const grid=document.getElementById('courseGrid');
  grid.innerHTML='';
  courses.forEach((course,index)=>{
    const card=document.createElement('button');card.type='button';card.className='course-card';
    const title=courseName(index);
    card.innerHTML=`<span class="course-cover" style="--x:${course.x};--y:${course.y}" data-duration="${course.duration}" aria-hidden="true"></span><span class="course-name"></span>`;
    card.querySelector('.course-name').textContent=title;
    card.setAttribute('aria-label',`${i18nText('watch')} ${title}, ${i18nText('duration')} ${course.duration}`);
    card.addEventListener('click',()=>show('player',{courseId:course.id}));grid.appendChild(card);
  });
}
function renderPlayer(){
  clearTimeout(playTimer);
  const stage=document.getElementById('playerStage');
  stage.classList.remove('is-playing');
  stage.dataset.playing=i18nText('playing');
  stage.classList.toggle('primary-course',currentCourse.id==='monkey-moon');
  stage.style.backgroundImage=currentCourse.id==='monkey-moon'?'url("assets/course-player-reference.png")':'url("assets/course-grid-reference.png")';
  stage.style.backgroundSize=currentCourse.id==='monkey-moon'?'155% 127%':'220% 847%';
  stage.style.backgroundPosition=currentCourse.id==='monkey-moon'?'center center':`${currentCourse.x} ${currentCourse.y}`;
  const title=courseName(courses.indexOf(currentCourse));
  document.getElementById('playerHeading').textContent=title;
  document.getElementById('playerStatus').textContent='';
  document.getElementById('playButton').setAttribute('aria-label',`${i18nText('play')} ${title}`);
}
async function copyText(value){
  if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(value);return true}catch{}}
  const text=document.createElement('textarea');text.value=value;text.style.position='fixed';text.style.opacity='0';document.body.appendChild(text);text.select();
  const done=document.execCommand('copy');text.remove();return done;
}

document.querySelectorAll('[data-nav]').forEach(tab=>tab.addEventListener('click',()=>show(tab.dataset.nav)));
document.querySelector('.brand').href=urlFor('form','',{preserveEmbed:true}).href;
document.getElementById('languageSelect').addEventListener('change',event=>{
  setLanguage(event.target.value);
  renderCourses();
  if(currentView==='player')renderPlayer();
  document.querySelector('.brand').href=urlFor('form','',{preserveEmbed:true}).href;
  history.replaceState({},'',urlFor(currentView,currentView==='player'?currentCourse.id:'',{preserveEmbed:true}));
  document.title=(currentView==='player'?courseName(courses.indexOf(currentCourse)):i18nText('pageTitle'))+'｜中文路';
  document.getElementById('claimStatus').textContent='';
  document.getElementById('playerStatus').textContent='';
});
document.getElementById('leadForm').addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.currentTarget;
  if(!form.reportValidity())return;
  document.getElementById('formError').textContent='';
  sessionStorage.setItem('chineserd-free-course-claim','1');
  show('claim');
});
document.getElementById('copyCourseLink').addEventListener('click',async()=>{
  const status=document.getElementById('claimStatus');
  const link=urlFor('courses').href;
  try{const done=await copyText(link);status.textContent=i18nText(done?'copied':'copyFailed')}catch{status.textContent=i18nText('copyFailed')}
});
document.getElementById('viewCourseNow').addEventListener('click',()=>show('courses'));
document.getElementById('playerBack').addEventListener('click',()=>show('courses'));
document.getElementById('playButton').addEventListener('click',()=>{
  record('video_play',currentCourse.id);
  const stage=document.getElementById('playerStage');stage.classList.add('is-playing');
  document.getElementById('playerStatus').textContent='';
  clearTimeout(playTimer);
  playTimer=setTimeout(()=>{stage.classList.remove('is-playing');document.getElementById('playerStatus').textContent=i18nText('finished')},4000);
});
window.addEventListener('popstate',()=>{const params=new URLSearchParams(location.search);show(params.get('view')||'form',{push:false,courseId:params.get('course')})});

applyLanguage();
renderCourses();
const initial=new URLSearchParams(location.search);
if(initial.get('view')==='admin')location.replace('admin.html');
else show(initial.get('view')||'form',{push:false,courseId:initial.get('course')});
