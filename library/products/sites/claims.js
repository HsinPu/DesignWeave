const source=proof=>claims[[0,2,3][proof]]
const approved=new Map(),trail=[]
const latest=c=>approved.get(c.id)
const amount=s=>[s.exhibit,s.launch]
const allocated=()=>[...approved.values()].filter(v=>!v.sendBack)
const row=c=>[
  ['申請單','#'+c.id+' · '+c.author],['支出',money(c.total)],['憑證',c.proof?'已附 '+c.items.length+' 項':'尚缺收據'],
  ['覆核',c.result||'未核准'],['正式分攤',latest(c)&&!latest(c).sendBack?amount(latest(c)).map(money).join(' ＋ '):'尚未入帳']]
function plan(i){
  const c=source(i),old=latest(c)
  open({proof:i,exhibit:old?.exhibit??Math.min(3200,c.total),launch:old?.launch??Math.max(0,c.total-3200),sendBack:0,
    reason:old?.reason||'請補上第二聯。',revision:old?.number||0})
}
const view=place('home','voucher',()=>current?`<div class="stack"><h2>憑證核對</h2>${fields(row(current))}
  ${current.proof?button('plan','分攤 #'+current.id+' 至兩項計畫'):'<p>缺少單據，請退回申請人。</p>'}</div>`:'',{
  plan(){plan([0,2,3].indexOf(claims.indexOf(current)))}
},{where:'#case',label:'計畫分攤'})
for(const key of ['#queue','#approve','#return','#group'])$(key).addEventListener(key==='#group'?'change':'click',view)
$('#records').addEventListener('click',e=>{
  if(!e.target.dataset.undo)return
  const id=+e.target.dataset.undo
  if(approved.delete(id))trail.unshift('撤銷 #'+id+' · 部門支出及分攤同時還原')
})
place('archive','ledger',()=>`<h2>憑單與補件</h2><div class="grid">${[0,1,2].map(i=>{
  const c=source(i),r=latest(c)
  return `<article>${msg(c.name,r?.sendBack?r.reason:'單筆展覽上限 4,000 元，新作上限 3,000 元。')}
    ${fields(row(c))}${button('edit:'+i,c.result==='已退回'?'已補件，重新送審':'核對分攤')}</article>`
}).join('')}</div><ol>${trail.map(v=>'<li>'+esc(v)+'</li>').join('')}</ol>${links(records(),r=>'#'+source(r.proof).id+' · v'+r.number)}`,
  {edit:i=>plan(+i)},{label:'費用覆核紀錄'})
place('budget','costs',()=>'<h2>本班已核准分攤</h2>'+fields([['展覽計畫',money(sum(allocated().map(r=>r.exhibit)))],['新作發表',money(sum(allocated().map(r=>r.launch)))]])+jump('archive','查原始憑單'))
Object.assign(p,{
  initial:{...base.initial,sendBack:0,reason:'請補上第二聯。',revision:0},
  draw:s=>base.draw(s)+panel('部門簽核與試算',line(row(source(s.proof)))+'<p>退回不入帳。變更同一張申請時，確認後才會取代原分攤。</p>'),
  change(s,k){base.change(s,k);if(k==='proof'){const v=latest(source(s.proof));s.revision=v?.number||0;if(v)Object.assign(s,{exhibit:v.exhibit,launch:v.launch})}},
  review:s=>base.review(s)+seg(s,'sendBack',['核准分攤','退回補件'],'會計處理')+(s.sendBack?area(s,'reason','待補資料'):''),
  summary:s=>[['申請單','#'+source(s.proof).id],...base.summary(s),['處理',s.sendBack?'退回補件':'核准分攤']],
  reviewIssue(s){
    const c=source(s.proof)
    if(s.sendBack&&!s.reason.trim())return ['請列出待補資料。','返回意見',null,'reason']
    if(!s.sendBack&&c.result!=='已核准'&&c.total>left(c.group))return ['部門餘額不足。','改為退回補件',{sendBack:1},'sendBack']
    if((latest(c)?.number||0)!==s.revision)return ['分攤已變更。','讀取最新分攤',()=>plan(s.proof)]
  },
  apply(r,s){
    const c=source(r.proof)
    c.result=r.sendBack?'已退回':'已核准';c.note=r.sendBack?r.reason:'計畫分攤 '+amount(r).map(money).join(' ＋ ')
    r.number=records().filter(v=>v.proof===s.proof).length+1
    approved.set(c.id,r)
    historyRows=[c,...historyRows.filter(v=>v!==c)]
    trail.unshift('#'+c.id+' v'+r.number+' · '+c.result+' · '+c.note)
    render()
  },
  reopen(s){s.revision=latest(source(s.proof))?.number||0},
  after:()=>jump('archive','查看申請單及補件'),
  export:s=>({claim:source(s.proof).id,allocations:amount(s),applied:!s.sendBack,revision:s.number}),
  reset(){
    for(const c of claims)if(approved.has(c.id)){delete c.result;c.note=''}
    historyRows=historyRows.filter(c=>!approved.has(c.id));approved.clear();trail.length=0;render()
  }
})
