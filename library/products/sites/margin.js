const {subjects,agenda,meeting}=base
const items=r=>agenda(r).map(([clock,task])=>({clock,task,caseId:stories[r.subject].id,evidence:stories[r.subject].find}))
let chosen=-1
function source(s){
  s.subject=topic.selectedIndex;s.group=size.value;s.day=large.checked?15:8
}
function arrange(){
  source(draft());open({})
}
place('workshop','timing',()=>button('plan','編排工作坊與休息時間'),{plan:arrange},{where:'#topics',after:true})
const briefView=place('brief','evidence',()=>{
  const r=records()[chosen]
  return `<div class="stack">${!r?'':`<article>${msg(stories[r.subject].name,stories[r.subject].find)}
    ${fields(items(r).map(x=>[x.clock,x.task]))}${jump(stories[r.subject].id,'原始觀察與試作')}</article>`}
    ${links(records(),r=>stories[r.subject].name+' · '+meeting(r)+' 分鐘')}</div>`
},{},{where:'#schedule',after:true,label:'本次議程與現場證據'})
Object.assign(p,{
  initial:{...base.initial,pause:0,day:8,group:'6'},
  ready(){
    for(const a of document.querySelectorAll('[data-use]'))a.addEventListener('click',()=>source(draft()))
    for(const b of [topic,size,small,large])b.addEventListener('change',()=>source(draft()))
    $('#prepare').addEventListener('submit',()=>{chosen=-1})
    $('#clear').addEventListener('click',()=>{chosen=-1;briefView()})
  },
  draw(s){
    const entry=stories[s.subject]
    return base.draw(s)+panel('安排與原始資料',seg(s,'pause',[[0,'不休息'],[5,'5 分鐘'],[10,'10 分鐘']],'第二輪後休息')+
      line([['日期','6 月 '+s.day+' 日'],['人數上限',s.group+' 人'],['方法',entry.type],['觀察',entry.find]])+'<p>每一輪至少保留 10 分鐘。所選場次在下午兩點開始，預約時段到下午五點。</p>')
  },
  save(r){
    topic.selectedIndex=r.subject;size.value=r.group;small.checked=r.day===8;large.checked=!small.checked;plan()
    booking={name:stories[r.subject].type,topic:topic.value,group:size.value,size:size.selectedOptions[0].text,day:r.day,
      agenda:agenda(r).map(([time,title])=>'<li>'+esc(time+'　'+title)+'</li>').join('')}
    chosen=records().length;brief()
  },
  summary:s=>[...base.summary(s),['休息',s.pause+' 分鐘'],['場次','6 月 '+s.day+' 日 · '+s.group+' 人以內']],
  export:r=>({agenda:agenda(r),minutes:meeting(r),evidence:items(r)}),
  after:()=>jump('brief','查看洽談提綱')
})
