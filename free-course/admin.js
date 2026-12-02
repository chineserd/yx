const {createApp,ref,computed,watch,onMounted,onUnmounted} = Vue;
const eventStore = 'chineserd-free-course-events-v1';
const sampleMarker = 'chineserd-free-course-sample-v2';
const courseList = [
  {id:'monkey-moon',name:'猴子撈月',duration:'0:01:52'},
  {id:'fox-tiger',name:'狐假虎威',duration:'0:02:18'},
  {id:'frog-well',name:'井底之蛙',duration:'0:01:52'},
  {id:'snake-feet',name:'畫蛇添足',duration:'0:01:42'},
  {id:'rabbit-stump',name:'守株待兔',duration:'0:02:22'},
  {id:'cover-ears',name:'掩耳盜鈴',duration:'0:01:43'},
  {id:'worry-sky',name:'杞人憂天',duration:'0:02:20'},
  {id:'help-seedlings',name:'揠苗助長',duration:'0:02:11'},
  {id:'mend-pen',name:'亡羊補牢',duration:'0:02:11'},
  {id:'fool-move',name:'愚公移山',duration:'0:02:05'}
];

function readEvents(){try{const value=JSON.parse(localStorage.getItem(eventStore));return Array.isArray(value)?value:[]}catch{return []}}
function seedSampleEvents(){
  if(localStorage.getItem(sampleMarker))return;
  const list=readEvents();
  const today=dayjs().startOf('day');
  for(let offset=0;offset<45;offset++){
    const count=4+(offset%5)*2;
    for(let index=0;index<count;index++){
      const visitor=`sample-visitor-${String((offset*3+index)%53).padStart(2,'0')}`;
      const at=today.subtract(offset,'day').add(8+(index%10),'hour').add((index*7)%60,'minute').toISOString();
      list.push({type:'page_view',courseId:'',visitor,at});
      if(index%2===0)list.push({type:'video_play',courseId:courseList[(offset+index*3)%10].id,visitor,at});
      if(index%5===0)list.push({type:'video_play',courseId:courseList[(offset+index*3)%10].id,visitor,at});
    }
  }
  courseList.forEach((course,index)=>{
    const visitor=`sample-course-${index}`;
    const at=today.subtract(index%7,'day').add(15,'hour').toISOString();
    list.push({type:'page_view',courseId:'',visitor,at});
    for(let repeat=0;repeat<1+index%3;repeat++)list.push({type:'video_play',courseId:course.id,visitor,at});
  });
  localStorage.setItem(eventStore,JSON.stringify(list));
  localStorage.setItem(sampleMarker,'1');
}
function uniqueCount(list){return new Set(list.map(item=>item.visitor)).size}

createApp({
  setup(){
    const collapsed=ref(innerWidth<760);
    const selectedKeys=ref(['free-course-data']);
    const openKeys=ref(innerWidth<760?[]:['data-center']);
    watch(collapsed,value=>{openKeys.value=value?[]:['data-center']});
    const activeTab=ref('overview');
    const defaultDates=()=>[dayjs().subtract(6,'day'),dayjs()];
    const draftDates=ref(defaultDates());
    const appliedDates=ref(defaultDates());
    const draftCourse=ref('all');
    const appliedCourse=ref('all');
    const allEvents=ref([]);
    const videoColumns=[
      {title:'視頻',dataIndex:'name',key:'name',width:210},
      {title:'時長',dataIndex:'duration',key:'duration',width:110},
      {title:'觀看 PV',dataIndex:'pv',key:'pv',align:'right',width:130,sorter:(a,b)=>a.pv-b.pv},
      {title:'觀看 UV',dataIndex:'uv',key:'uv',align:'right',width:130,sorter:(a,b)=>a.uv-b.uv}
    ];
    const dailyColumns=[
      {title:'日期',dataIndex:'date',key:'date',width:170},
      {title:'主頁訪問 PV',dataIndex:'pagePv',key:'pagePv',align:'right',width:150},
      {title:'主頁訪問 UV',dataIndex:'pageUv',key:'pageUv',align:'right',width:150},
      {title:'視頻觀看 PV',dataIndex:'videoPv',key:'videoPv',align:'right',width:150},
      {title:'視頻觀看 UV',dataIndex:'videoUv',key:'videoUv',align:'right',width:150}
    ];
    const dateEvents=computed(()=>{
      const range=appliedDates.value;
      const start=range?.[0]?range[0].startOf('day').valueOf():-Infinity;
      const end=range?.[1]?range[1].endOf('day').valueOf():Infinity;
      return allEvents.value.filter(item=>{const time=dayjs(item.at).valueOf();return Number.isFinite(time)&&time>=start&&time<=end});
    });
    const pageEvents=computed(()=>dateEvents.value.filter(item=>item.type==='page_view'));
    const playEvents=computed(()=>dateEvents.value.filter(item=>item.type==='video_play'&&(appliedCourse.value==='all'||item.courseId===appliedCourse.value)));
    const pagePv=computed(()=>pageEvents.value.length);
    const pageUv=computed(()=>uniqueCount(pageEvents.value));
    const videoPv=computed(()=>playEvents.value.length);
    const videoUv=computed(()=>uniqueCount(playEvents.value));
    const videoRows=computed(()=>courseList.filter(course=>appliedCourse.value==='all'||course.id===appliedCourse.value).map(course=>{
      const selected=playEvents.value.filter(item=>item.courseId===course.id);
      return {...course,key:course.id,pv:selected.length,uv:uniqueCount(selected)};
    }));
    const dailyRows=computed(()=>{
      const days=new Set(dateEvents.value.map(item=>dayjs(item.at).format('YYYY-MM-DD')));
      return [...days].sort((a,b)=>b.localeCompare(a)).map(date=>{
        const page=pageEvents.value.filter(item=>dayjs(item.at).format('YYYY-MM-DD')===date);
        const video=playEvents.value.filter(item=>dayjs(item.at).format('YYYY-MM-DD')===date);
        return {key:date,date,pagePv:page.length,pageUv:uniqueCount(page),videoPv:video.length,videoUv:uniqueCount(video)};
      });
    });
    function refresh(){allEvents.value=readEvents()}
    function query(){appliedDates.value=draftDates.value?[...draftDates.value]:[];appliedCourse.value=draftCourse.value||'all';refresh()}
    function reset(){draftDates.value=defaultDates();draftCourse.value='all';query()}
    function onResize(){if(innerWidth<760)collapsed.value=true}
    onMounted(()=>{seedSampleEvents();refresh();window.addEventListener('storage',refresh);window.addEventListener('resize',onResize)});
    onUnmounted(()=>{window.removeEventListener('storage',refresh);window.removeEventListener('resize',onResize)});
    return {collapsed,selectedKeys,openKeys,activeTab,draftDates,draftCourse,courseList,videoColumns,dailyColumns,pagePv,pageUv,videoPv,videoUv,videoRows,dailyRows,query,reset,refresh};
  },
  template:`
    <a-layout class="ops-layout">
      <a-layout-sider class="ops-sider" theme="dark" :width="220" :collapsed-width="0" :trigger="null" v-model:collapsed="collapsed">
        <div class="ops-logo"><img src="assets/chineserd-logo.png" alt="中文路 CHINESERD"><span>運營後台</span><button class="ops-close" type="button" aria-label="關閉後台選單" @click="collapsed=true">×</button></div>
        <a-menu mode="inline" theme="dark" v-model:selectedKeys="selectedKeys" v-model:openKeys="openKeys">
          <a-sub-menu key="data-center" title="數據圖表">
            <a-menu-item key="free-course-data" @click="collapsed=true">免費課數據</a-menu-item>
          </a-sub-menu>
        </a-menu>
      </a-layout-sider>
      <a-layout>
        <a-layout-header class="ops-top">
          <a-button type="text" aria-label="切換後台選單" @click="collapsed=!collapsed">☰</a-button>
          <a-breadcrumb><a-breadcrumb-item>數據圖表</a-breadcrumb-item><a-breadcrumb-item>免費課數據</a-breadcrumb-item></a-breadcrumb>
        </a-layout-header>
        <a-layout-content class="ops-main">
          <div class="ops-title"><h1>免費課數據</h1><a-button @click="refresh">刷新數據</a-button></div>
          <a-tabs v-model:activeKey="activeTab" class="data-tabs">
            <a-tab-pane key="overview" tab="數據總覽">
              <a-card title="篩選條件" class="filter-card">
                <div class="filter-grid">
                  <div class="filter-field"><label for="overviewDates">日期範圍</label><a-range-picker id="overviewDates" v-model:value="draftDates" format="YYYY-MM-DD" :allow-clear="true" /></div>
                  <div class="filter-field"><label for="overviewCourse">視頻</label><a-select id="overviewCourse" v-model:value="draftCourse"><a-select-option value="all">全部視頻</a-select-option><a-select-option v-for="course in courseList" :key="course.id" :value="course.id">{{ course.name }}</a-select-option></a-select></div>
                  <div class="filter-actions"><a-button type="primary" @click="query">查詢</a-button><a-button @click="reset">重置</a-button></div>
                </div>
              </a-card>
              <div class="metrics-grid">
                <a-card><a-statistic title="主頁訪問 PV" :value="pagePv" /><div class="metric-hint">每次進入課程列表頁計一次</div></a-card>
                <a-card><a-statistic title="主頁訪問 UV" :value="pageUv" /><div class="metric-hint">同一訪客去重</div></a-card>
                <a-card><a-statistic title="視頻觀看 PV" :value="videoPv" /><div class="metric-hint">每次點擊播放計一次</div></a-card>
                <a-card><a-statistic title="視頻觀看 UV" :value="videoUv" /><div class="metric-hint">觀看訪客去重</div></a-card>
              </div>
              <a-card title="各視頻觀看數據" class="table-card">
                <a-table :columns="videoColumns" :data-source="videoRows" :pagination="{pageSize:10,showSizeChanger:false}" :scroll="{x:580}" size="middle" />
              </a-card>
            </a-tab-pane>
            <a-tab-pane key="daily" tab="每日趨勢">
              <a-card title="篩選條件" class="filter-card">
                <div class="filter-grid">
                  <div class="filter-field"><label for="dailyDates">日期範圍</label><a-range-picker id="dailyDates" v-model:value="draftDates" format="YYYY-MM-DD" :allow-clear="true" /></div>
                  <div class="filter-field"><label for="dailyCourse">視頻</label><a-select id="dailyCourse" v-model:value="draftCourse"><a-select-option value="all">全部視頻</a-select-option><a-select-option v-for="course in courseList" :key="course.id" :value="course.id">{{ course.name }}</a-select-option></a-select></div>
                  <div class="filter-actions"><a-button type="primary" @click="query">查詢</a-button><a-button @click="reset">重置</a-button></div>
                </div>
              </a-card>
              <a-card title="每日數據" class="table-card">
                <a-table :columns="dailyColumns" :data-source="dailyRows" :pagination="{pageSize:10,showSizeChanger:false}" :scroll="{x:770}" size="middle" />
              </a-card>
            </a-tab-pane>
          </a-tabs>
        </a-layout-content>
      </a-layout>
    </a-layout>`
}).use(antd).mount('#adminApp');
