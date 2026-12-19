const {entries}=base
const quarters=['2026 Q4','2027 Q1']
const reasons=['未取得預算','改由內部執行','時程無法配合']
let committed=structuredClone(p.initial),shown=0,follow='',reason=0
const id=i=>'D-'+(301+i)
const openDeal=i=>{
  current=+i
  detail();location.hash='detail'
}
const included=(s,q)=>entries({...s,quarter:q}).filter(c=>c.included)
const weighted=list=>sum(list.map(l=>l.projected))
const finish=s=>{
  committed=structuredClone(s);shown=s.quarter;current=s.deal
  for(const [i,lead] of leads.entries())lead[2]=s['stage'+i]
}
const trace=Array.from(leads,()=>[])
const nameFor=r=>quarters[r.quarter]+' · '+amount(weighted(included(r,r.quarter)))
function refreshForecast(){
  const list=included(committed,shown)
  $('#volume').textContent=amount(sum(list.map(v=>v.value)))
  document.querySelector('.funnel small').textContent=quarters[shown]+'　／　TWD'
  for(const [i,el] of [...$('#steps').children].entries())el.querySelector('b').textContent=list.filter(l=>l.stage===i).length+' 筆'
  const each=phases.map((n,i)=>{
    const part=list.filter(l=>l.stage===i),money=sum(part.map(l=>l.value))
    return `<div class="record"><b>${n}</b><span>${amount(money)} · ${part.length} 案</span><strong>${amount(weighted(part))}</strong></div>`
  })
  $('#summary').innerHTML=each.join('')
  $('#summary').previousElementSibling.textContent=quarters[shown]+'　逐案金額 × 目前信心。排除失單，包含成交金額。'
  $('#estimate').textContent='加權預測　'+amount(weighted(list))
  for(const a of $('#list').querySelectorAll('a')){
    const i=+a.dataset.lead
    if(committed['lost'+i])a.querySelector('em').textContent='失單'
    if(+$('#stage').value>=0&&!list.some(v=>v.idx===i))a.hidden=true
  }
}
function start(i){
  const v=entries(committed)[i]
  open({...structuredClone(committed),deal:i,quarter:+(v.month>12)})
}
const detailRefresh=place('detail','next-call',()=>{
  const i=current,v=entries(committed)[i]
  return `<div class="stack">${fields([['編號',id(i)],['預計簽約',quarters[+(v.month>12)]+' · '+(v.month%12||12)+' 月 '+(v.day||18)+' 日'],
    ['預測',v.lost?'失單 · '+v.lost:v.chance+'%　'+amount(v.projected)],['待辦',v.follow||'尚未安排']])}
    <label>跟進事項<input data-key="follow" value="${esc(follow)}" maxlength="70" placeholder="週五與採購確認報價"></label>
    <div class="row">${button('note','安排跟進')}${button('edit','調整信心與簽約日')}</div>
    ${v.lost?button('undo','撤回失單'):`<label>結案理由<select data-key="reason">${options(reasons,reason)}</select></label>${button('close','標為失單')}`}
    <article><h3>商機歷程</h3>${trace[i].slice().reverse().map(x=>'<p>'+esc(x)+'</p>').join('')||'尚無變更'}</article></div>`
},{
  input(k,el){if(k==='follow')follow=el.value},
  change(k,el){if(k==='reason')reason=+el.value},
  edit(){start(current)},
  note(){
    if(!follow.trim())return
    draft()['follow'+current]=committed['follow'+current]=follow.trim()
    trace[current].push('跟進 · '+follow.trim());follow=''
  },
  close(){if(!committed['lost'+current])mark(reasons[reason])},
  undo(){if(committed['lost'+current])mark('')}
},{where:'#status',after:true,label:'跟進與結案'})
function mark(value){
  const i=current
  committed['lost'+i]=draft()['lost'+i]=value
  trace[i].push(value?'失單 · '+value:'撤回失單，恢復原有機率')
  refreshForecast()
}
place('forecast','outlook',()=>{
  const rows=included(committed,shown)
  return `<div class="stack"><div class="row">${quarters.map((q,i)=>button('quarter:'+i,q+' · '+amount(weighted(included(committed,i))))).join('')}</div>
    ${rows.map(row=>`<div class="head">${button('lead:'+row.idx,row.name)}<span>${amount(row.value)} × ${row.chance}% → ${amount(row.projected)}</span></div>`).join('')||'本季尚無商機。'}
    <article><h3>已存快照</h3>${links(records(),nameFor)}</article></div>`
},{lead:openDeal,quarter(i){shown=+i;refreshForecast()}},{where:'#estimate',after:true,label:'逐季查帳'})
Object.assign(p,{
  ready(){
    $('#stage').addEventListener('change',refreshForecast)
    $('#save').addEventListener('click',()=>{
      const i=current,k=leads[i][2]
      for(const s of [draft(),committed]){
        if(s['stage'+i]!==k)s['chance'+i]=odds[k]
        s['stage'+i]=k
      }
      trace[i].push(phases[k]+' · '+leads[i][3]);refreshForecast();detailRefresh()
    })
  },
  visit(s,key){refreshForecast();if(key==='#detail'){s.deal=current;follow='';reason=0}},
  draw(s){
    const i=s.deal
    return base.draw(s)+panel(id(i)+' · 簽約日',seg({...s,['day'+i]:s['day'+i]||18},'day'+i,[[6,'6 日'],[18,'18 日'],[26,'26 日']],'當月日期')+
      (s['lost'+i]?'<p>已失單 · '+esc(s['lost'+i])+'</p>':line([['跟進',s['follow'+i]||'尚未安排']])))
  },
  issue(s){
    if(s['lost'+s.deal])return ['失單已排除，請先撤回或選擇其他商機。','返回商機',()=>openDeal(s.deal),'deal']
    return base.issue(s)
  },
  save(r){
    finish(r)
    for(const v of entries(r))if(v.idx===current||v.included)trace[v.idx].push('預測 '+quarters[+(v.month>12)]+' · '+(v.month%12||12)+'/'+v.day+' · '+v.chance+'%')
  },
  summary:r=>r.scope?base.summary(r):[...base.summary(r),['簽約日',entries(r)[r.deal].name+' · '+(r['month'+r.deal]%12||12)+'/'+(r['day'+r.deal]||18)]],
  after:()=>jump('forecast','對照季度預測'),
  reset(){finish(p.initial);for(const a of trace)a.length=0}
})
