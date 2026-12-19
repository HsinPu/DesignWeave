// Slot numbers are half-hours on the organizer's clock. Use the event date for every city.
const series=['2027-03-17','2027-03-24','2027-03-31','2027-04-07']
const zones=['Asia/Taipei','Asia/Tokyo','Europe/London']
const fmt=zones.map(timeZone=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone}))
const when=(date,k)=>Date.parse(date+'T00:00:00+08:00')+k*1800000
const localTime=(date,k,i)=>fmt[i].format(when(date,k))
const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
const dates=s=>s.series?series:['2026-12-'+s.date]
const slot=(s,i)=>s['when'+i]??s.at
const stored=new Map()
let serial=0,recipient=2
function meetings(s){
  return dates(s).map((date,i)=>{
    const k=slot(s,i),start=when(date,k),end=when(date,k+s.length)
    return {i,date,k,start,end,uid:'slotty-'+s.uid+'-'+(i+1)+'@example.test',seq:s['seq'+i]||0,
      cities:cities.map(([name],j)=>[name,localTime(date,k,j)+' – '+localTime(date,k+s.length,j)])}
  })
}
function conflict(s,date,k){
  for(let b=k;b<k+s.length;b++){
    if(b<28||b>=39)return '跨出工作時間'
    const london=localTime(date,b,2)
    if(london<'07:00'||london>='12:30')return '倫敦非工作時段'
    if([30,31].includes(b))return '台北忙碌'
    if(b===34)return '東京忙碌'
    if(london==='11:00'||date==='2027-03-31'&&london>='09:00'&&london<'10:00')return '倫敦忙碌 · '+london
    if(!s.series&&events.some(e=>e.day===s.date&&e.hour===Math.floor(b/2)))return '已有本機行程'
  }
  const start=when(date,k),end=when(date,k+s.length)
  for(const other of stored.values()){
    if(other.uid===s.uid)continue
    if(meetings(other).some(e=>e.start<end&&e.end>start))return '已排入另一場會議'
  }
  return ''
}
const slots=Array.from({length:11},(_,i)=>i+28)
const free=(s,date)=>slots.filter(k=>!conflict(s,date,k))
const replaceTime=(s,i,k)=>{s['when'+i]=k}
function schedule(s,edit){
  return meetings(s).map(({i,date,cities:times,k,seq})=>{
    const clash=conflict(s,date,k)
    return panel(date+' · 第 '+(i+1)+' 次',line(times)+(edit?seg({...s,['when'+i]:k},'when'+i,
      [...new Set([k,...free(s,date)])].sort((a,b)=>a-b).map(m=>[m,clock(m*30)]),'台北時段')+
      (clash?pill(clash,'bad'):pill('三地有空','ok')):pill('更新序號 '+seq)))
  }).join('')
}
function openPlan(changes){
  openState(draft());open(changes)
}
function appointments(){
  const all=[...stored.values()]
  return `<div class="stack"><h2>跨區邀請</h2><label>收件者時區<select data-key="recipient">${options(cities.map(v=>v[0]),recipient)}</select></label>
    ${all.map(s=>`<article><h3>${esc(s.subject)} · ${s.channel?'語音':'視訊'}</h3>${fields(meetings(s).map(e=>[e.date,e.cities[recipient][1]+' · 更新 '+e.seq]))}
      ${actionRow(button('edit:'+s.uid,'調整這組邀請'),button('record:'+s.version,'查看本版行事曆'))}</article>`).join('')||'尚無跨區會議。'}
      ${button('series','安排跨夏令時間例會')}</div>`
}
const refresh=place('agenda','invites',appointments,{
  change(k,el){recipient=+el.value;return true},
  edit(i){openPlan(structuredClone(stored.get(+i)))},
  series(){openPlan({series:1,at:32})}
},{where:'#events',after:true,label:'收件方行程'})
place('invite','schedule',()=>actionRow(button('go','依這個時間排跨區會議'),button('series','排春季四週例會')),{
  go(){openPlan({series:0})},series(){openPlan({series:1,at:32})}
},{where:'#zones',after:true})
function checkSingle(){
  const overlap=[...stored.values()].filter(v=>!v.series&&v.date===day).flatMap(meetings)
  const overlaps=h=>overlap.some(v=>v.k<h*2+2&&v.k+(v.end-v.start)/1800000>h*2)
  for(const b of $('#choices').querySelectorAll('button'))if(overlaps(+b.dataset.hour)){b.disabled=true;b.textContent+=' · 跨區'}
  if(overlaps(hour)){$('#add').disabled=$('#prepare').hidden=true;$('#picked').textContent='已有跨區邀請'}
}
Object.assign(p,{
  initial:{...base.initial,series:0,date:16,subject:'每週進度'},
  ready(){
    for(const id of ['#days','#choices','#hour','#events'])$(id).addEventListener(id==='#hour'?'input':'click',checkSingle)
    $('#add').addEventListener('click',checkSingle)
  },
  visit(s,key){render();checkSingle();if(key==='#times'||key==='#invite')s.fromNative=true},
  enter(s,key){
    if(['#times','#invite'].includes(key)&&s.fromNative)openState(s)
  },
  draw(s){
    const pick=s.uid?pill(s.series?'四週 · 3/17 至 4/7':'12 月 '+s.date+' 日'):seg(s,'series',['單次 · 12 月 '+s.date+' 日','四週 · 3/17 至 4/7'],'行程範圍')
    if(!s.series)return base.draw(s).replaceAll('16 DEC 2026',s.date+' DEC 2026').replace('WED　・',['WED','THU','FRI'][s.date-16]+'　・').replace('12 月 16 日','12 月 '+s.date+' 日')+
      panel('主辦地 · 台北',pick+live(line(meetings(s)[0].cities)))
    return feature('ASIA / TAIPEI','跨區週會','固定台北時間，倫敦於第三週改用夏令時間。第三週倫敦 09:00–10:00 有例會。')+
      panel(s.subject,pick+seg(s,'length',[[1,'30 分鐘'],[2,'60 分鐘'],[3,'90 分鐘']],'每次會議')+action('find-time','逐次尋找交集'))+
      '<div class="grid">'+schedule(s,true)+'</div>'+action('review','檢查四次邀請','primary')
  },
  change(s,key){
    if(key==='series')for(let i=0;i<4;i++)delete s['when'+i]
    if(key==='at')delete s.when0
  },
  click(s,cmd){
    if(cmd!=='find-time')return
    for(const [i,d] of dates(s).entries()){
      const list=free(s,d),k=slot(s,i)
      if(s.series&&list.includes(k)||!list.length)continue
      const next=list.find(v=>v>k)??list[0]
      if(s.series)replaceTime(s,i,next);else s.at=next
    }
  },
  issue(s){
    const prev=stored.get(s.uid)
    if(prev&&s.version!==prev.version)return ['邀請已有新版。','取回目前版本',v=>Object.assign(v,structuredClone(prev)),'series']
    for(const {date,k,i} of meetings(s)){
      const why=conflict(s,date,k)
      if(!why)continue
      const list=free(s,date),fixed=list.find(n=>n>k)??list[0]
      return [date+'　'+why,fixed?'只調整第 '+(i+1)+' 次':'縮短會議再試',v=>{
        if(!fixed){v.length=1;return}
        if(s.series)replaceTime(v,i,fixed);else v.at=fixed
      },s.series?'when'+i:'at']
    }
  },
  proof:s=>schedule(s,false),
  review:s=>seg(s,'channel',['視訊','語音'],'會議類型')+'<p>主辦地為台北，以 UTC 儲存。只產生本機邀請，不會寄出。</p>',
  summary:s=>[['主題',s.subject],['日期',dates(s)[0]],['台北時間',clock(slot(s,0)*30)],['次數',dates(s).length+' 次'],['時長',s.length*30+' 分鐘'],['會議類型',s.channel?'語音':'視訊']],
  prepare(s){
    const old=stored.get(s.uid)
    for(const e of meetings(s)){
      const prev=old&&meetings(old)[e.i]
      s['seq'+e.i]=prev?prev.seq+Number(prev.start!==e.start||prev.end!==e.end||old.channel!==s.channel):0
    }
  },
  save(r,s){
    this.prepare(r)
    if(!r.uid)r.uid=++serial
    r.version=records().length
    stored.set(r.uid,structuredClone(r));Object.assign(s,r)
  },
  after:()=>jump('agenda','核對收件者行程'),
  file(s){
    return {ext:'ics',type:'text/calendar',body:['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DesignWeave//Slotty//ZH',
      ...meetings(s).flatMap(e=>['BEGIN:VEVENT','UID:'+e.uid,'SEQUENCE:'+e.seq,'DTSTAMP:20261201T000000Z','DTSTART:'+utc(e.start),'DTEND:'+utc(e.end),
        'SUMMARY:跨區'+(s.channel?'語音':'視訊')+'會議 · '+s.subject,'END:VEVENT']),'END:VCALENDAR',''].join('\r\n')}
  },
  reset(){stored.clear();serial=0;refresh()}
})
function openState(s){
  for(const k of Object.keys(s))delete s[k]
  Object.assign(s,structuredClone(p.initial),{date:day,at:hour*2,subject:$('#topic').value})
}
