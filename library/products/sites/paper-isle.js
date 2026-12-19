const {stories,duration}=base
const events=['只排閱讀','4/10 · 海上的信','4/24 · 旅行的顏色']
const deadlines=[Infinity,9,23]
let selection=-1,enrolled=-1
function windows(s){
  let day=0
  return s.bag.flatMap(i=>{
    const last=s['part'+i]?32:stories[i][2],days=[]
    for(let n=(s.start?.[i]||0)+1;n<=last;n+=s.pace)days.push({day:++day,book:books[i].id,first:n,last:Math.min(last,n+s.pace-1)})
    return days
  })
}
const timetable=s=>table(['4 月','書名','頁碼'],windows(s).map(w=>[w.day+' 日',books.find(b=>b.id===w.book).name,w.first+'–'+w.last]))
function bookmarks(){
  const s=draft()
  s.start=books.map(b=>b.page)
  s.bag=books.flatMap((b,i)=>shelf.has(b.id)?[i]:[])
}
const plans=place('shelf','calendar',()=>`<div class="stack">${shelf.size?button('read','依書架與目前頁碼安排閱讀'):jump('books','選一本試讀')}
  <p>從書籤指向的頁面開始，前面頁數視為已讀。閱讀計畫從 4 月 1 日開始。只有收藏與試讀頁碼會由瀏覽器儲存。</p>
  ${links(records(),s=>s.name+' · '+duration(s)+' 天')}</div>`,{
  read(){bookmarks();open({})}
},{where:'#bookmarks',after:true,label:'閱讀月曆'})
place('events','club',()=>{
  const r=records()[enrolled>=0?enrolled:selection]
  if(!r)return jump('shelf','從書架排行程')
  return `<div class="stack">${msg(r.name,events[r.meet]+' ／ '+r.bag.map(i=>books[i].name).join('、'))}
    ${fields(windows(r).map(w=>['4 月 '+w.day+' 日',books.find(b=>b.id===w.book).name+' · '+w.first+'–'+w.last+' 頁']))}
    ${r.meet&&enrolled<0?button('choose','選擇規劃場次'):''}${button('record:'+(enrolled>=0?enrolled:selection),'回到這份月曆')}</div>`
},{choose(){eventForm.querySelectorAll('input')[records()[selection].meet===1?0:2].click()}},{where:'#pass',after:true,label:'讀書會準備'})
Object.assign(p,{
  initial:{...base.initial,start:[0,0,0],meet:0,keep:false},
  ready(){
    if(shelf.size)bookmarks()
    for(const a of document.querySelectorAll('[data-save],.turns button'))a.addEventListener('click',()=>{if(a.hasAttribute('data-save')||shelf.size)bookmarks()})
    $('#bookmarks').addEventListener('click',e=>{if(e.target.closest('button')){bookmarks();plans()}})
    eventForm.addEventListener('submit',()=>{
      const r=records()[selection]
      enrolled=r?.meet&&eventForm.querySelectorAll('input')[r.meet===1?0:2].checked?selection:-1
      if(enrolled>=0)$('#booking').textContent+=' ／ '+r.name
    })
    $('#cancel').addEventListener('click',()=>{enrolled=-1})
  },
  draw(s){
    return base.draw(s)+panel('共讀時程',seg(s,'meet',events,'讀書會')+
      '<small>選讀從書籤起讀到第 32 頁。報名前一天須讀完。場次要到活動頁另行確認。</small>'+live(timetable(s)))
  },
  issue(s){
    if(!s.bag.length)return base.issue(s)
    if(duration(s)>deadlines[s.meet])return ['讀不完，會超過共讀日期。','改參加 4/24，保留目前頁數',{meet:2},'meet']
    return base.issue(s)
  },
  summary:s=>[...base.summary(s),['共讀',events[s.meet]],['頁數',sum(windows(s).map(w=>w.last-w.first+1))+' 頁']],
  review:s=>base.review(s)+tick(s,'keep','把本次選書加入本機書架')+timetable(s),
  save(r){
    selection=records().length
    if(r.keep){for(const i of r.bag)shelf.add(books[i].id);save()}
  },
  export:r=>({...base.export(r),pages:windows(r),event:events[r.meet]}),
  after:()=>jump('events','選擇讀書會')+jump('shelf','回到書架'),
  reset(){selection=enrolled=-1}
})
