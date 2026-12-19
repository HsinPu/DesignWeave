const {fieldwork}=base
const phases=[...$('#phase').options].map(o=>o.textContent)
const questions=['分區開放如何保持通行？','交接期間要保留哪些設施？','遇到雨天如何改道？']
const drafts=works.map((_,i)=>({phase:0,ask:questions[i]}))
let ticket=-1
function pick(i){
  const s=draft()
  if(s.site!==i){s.site=i;base.change(s,'site')}
  choose(i);$('#project').selectedIndex=i;$('#phase').selectedIndex=drafts[i].phase
  s.phase=drafts[i].phase;s.ask=drafts[i].ask;summary()
}
function start(i){pick(i);open({})}
const entry=place('projects','field',()=>{
  const d=drafts[current]
  return `<div class="stack">${msg(works[current][1],fieldwork[current][4]+' · '+fieldwork[current][5][fieldwork[current][6]]+' 封閉')}
    <label>合作階段<select data-key="phase">${options(phases,d.phase)}</select></label>
    <label>現場想問的事<input data-key="ask" maxlength="80" value="${esc(d.ask)}"></label>
    ${button('visit','以這個工程安排參訪')}</div>`
},{input(k,el){if(k==='ask')drafts[current].ask=el.value},change(k,el){if(k==='phase')drafts[current].phase=+el.value},visit(){start(current)}},{where:'#description',after:true})
function outline(r){
  return fields([['工程',works[r.site][1]],['階段',phases[r.phase]],['動線',r.stops.map(i=>fieldwork[r.site][5][i]).join(' → ')],['參訪',r.people+' 人 · '+(r.slot?'14:00':'09:30')],['提問',r.ask]])
}
const report=place('brief','brief',()=>{
  const i=$('#project').selectedIndex,j=$('#phase').selectedIndex
  const list=records(),n=list.findLastIndex(r=>r.site===i&&r.phase===j)
  return `<div class="stack">${n<0?'<p>此工程與階段尚無訪客單。</p>':outline(list[n])+button('record:'+n,'核對訪客單')}
    ${button('edit','安排這個階段的動線')}</div>`
},{edit(){const i=$('#project').selectedIndex;drafts[i].phase=$('#phase').selectedIndex;start(i)}},{where:'#summary',after:true})
place('field','bookings',()=>links(records(),r=>works[r.site][1]+' · '+phases[r.phase]),{},{label:'參訪紀錄'})
Object.assign(p,{
  initial:{...base.initial,phase:0,ask:questions[0]},
  ready(){
    for(const id of ['#choose','#prev','#next'])$(id).addEventListener('click',()=>{pick(current);entry()})
    for(const id of ['#project','#phase'])$(id).addEventListener('change',report)
    $('#compile').addEventListener('click',report)
  },
  visit(s,key){
    if(key==='#brief'&&ticket>=0){
      const r=records()[ticket]
      $('#project').selectedIndex=r.site;$('#phase').selectedIndex=r.phase;summary();ticket=-1
    }
  },
  change(s,k){
    if(k==='site'){base.change(s,k);pick(s.site)}
    if(k==='phase')drafts[s.site].phase=s.phase
  },
  draw(s){return base.draw(s)+panel('合作需求',seg(s,'phase',phases,'進度')+input(s,'ask','提問',80))},
  issue(s){return base.issue(s)||(!s.ask.trim()?['請留下參訪問題。','帶入本案問題',{ask:questions[s.site]},'ask']:null)},
  summary:s=>[...base.summary(s),['階段',phases[s.phase]],['提問',s.ask]],
  review:s=>base.review(s)+tick(s,'blocked','模擬上午臨時暫停開放'),
  reviewIssue:s=>s.blocked&&!s.slot?['上午臨時封閉。','改至下午，保留人數',{slot:1},'slot']:null,
  save(r){ticket=records().length;drafts[r.site]={phase:r.phase,ask:r.ask};pick(r.site)},
  export:r=>({siteName:works[r.site][1],phase:phases[r.phase],route:r.stops.map(i=>fieldwork[r.site][5][i]),people:r.people,question:r.ask}),
  after:()=>jump('brief','整理合作需求'),
  reset(){ticket=-1;choose(0)}
})
