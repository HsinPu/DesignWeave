const {sources,citations}=base
const archive=sources.map(([name,quote])=>({name,quote,id:'N-'+pad(sources.findIndex(row=>row[0]===name)+1),version:1}))
const revised={...archive[0],version:2,quote:'小原改於週六試走河岸路線。'}
const notesFor=s=>citations(s).map(i=>({...(!i&&s.version===2?revised:archive[i]),summary:s['note'+i],owner:['小原','安和','志工組','導覽組'][i]}))
const sync=s=>{sources[0][1]=(s.version===2?revised:archive[0]).quote}
let withdrawn=false,focus=0
const library=place('library','quotes',()=>`<div class="stack"><h2>共用摘錄　/　逐段引用</h2><p>只採用以下四則共用筆記及其修訂。私人便條留在原清單。</p>
  ${[...archive,revised].map((v,i)=>`<div class="note"><h3>${i===focus?'● ':''}${v.id} · ${v.name} v${v.version}</h3>
    ${msg(i===0&&withdrawn?'原版已撤回':'原句',i===0&&withdrawn?'請改採修訂版。':v.quote)}
    ${!i&&withdrawn?'':button('cite:'+i,'帶入引文')}</div>`).join('')}</div>`
,{cite(i){
  const row=+i===4?0:+i,s=draft()
  if(row===0){s.version=+i===4?2:1;sync(s)}
  open({row,['use'+row]:true,['note'+row]:sources[row][1],['ref'+row]:true,confirmed:false})
}},{label:'具版本的共用來源'})
const tasks=[...document.querySelectorAll('.task')]
place('tasks','verified',()=>{
  const list=records(),r=list.at(-1)
  return `<div class="stack"><h2>待辦依據</h2>${r?r.evidence.map(q=>`<div class="note">${msg(q.owner+' · '+q.id+' v'+q.version,q.id==='N-01'&&withdrawn&&q.version===1?'已撤回 · 暫緩，請重新核對':q.quote)}
    ${button('find:'+q.id+':'+q.version,'查看共用原文')}</div>`).join(''):jump('workbench','核對整理內容')}
    ${links(list,r=>r.title)}</div>`
},{find(id,v){focus=+v===2?4:archive.findIndex(q=>q.id===id);location.hash='library';library()}},{label:'待辦來源'})
place('saved','sources',()=>'<div class="stack"><h2>已核對的摘要</h2>'+links(records(),(v,i)=>'第 '+(i+1)+' 版 · '+v.title)+jump('library','回查來源')+'</div>')
function invalidate(s){
  withdrawn=true;s.confirmed=false;s.version=0
  tasks[0].querySelector('b').textContent='待查'
  tasks[0].querySelector('input').disabled=true
}
Object.assign(p,{
  initial:{...base.initial,version:1},enter:sync,
  draw(s){
    const panelHtml=s.version===2?msg('已採 v2',revised.quote):
      s.version===0?msg('v1 已撤回，時間待查',revised.quote)+action('adopt','改引 v2'):
      msg('v1 · 會議原訂週四，活動異動時須重新核對。',archive[0].quote)+action('withdraw','模擬撤回 v1 並收到新日期')
    return base.draw(s)+panel('版本核對',panelHtml+jump('library','檢視共用來源')+'<p>手寫摘要須由整理人比對原句。此頁不會自動判斷重述是否正確。</p>')
  },
  click(s,c){
    if(c==='withdraw'){invalidate(s);return}
    if(c==='adopt'){s.version=2;sync(s);s.note0=revised.quote;s.ref0=true;s.confirmed=false;return}
    base.click(s,c)
  },
  issue(s){
    if(s.use0&&withdrawn&&s.version!==2)return ['來源已撤回，試走日期待查。','改引可見的 v2',v=>p.click(v,'adopt')]
    return base.issue(s)
  },
  reviewIssue(s){return p.issue(s)||base.reviewIssue(s)},
  apply(r){
    r.evidence=notesFor(r)
    if(r.use0){
      const box=tasks[0].querySelector('input')
      if(tasks[0].querySelector('b').textContent!==(r.version===2?'週六':'週四'))box.checked=false
      tasks[0].querySelector('b').textContent=r.version===2?'週六':'週四'
      box.disabled=false;progress()
    }
  },
  reopen(s){sync(s);if(withdrawn&&s.version===1)s.version=0},
  receipt:r=>line(r.evidence.map(q=>[q.id+' v'+q.version,q.quote])),
  after:()=>jump('tasks','追蹤待辦與原句'),
  export:r=>({paragraphs:r.evidence}),
  reset(){withdrawn=false;sources[0][1]=archive[0].quote;tasks[0].querySelector('b').textContent='週四';tasks[0].querySelector('input').disabled=false}
})
