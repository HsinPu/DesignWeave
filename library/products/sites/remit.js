const payment=i=>'PAY-'+(230+i)
const bill=i=>'INV-'+(230+i)
const allocations=i=>pairs.find(v=>v.to.includes(i))
const available=i=>!pairs.some(r=>r.from===i)
const total=i=>sum(i.map(k=>invoices[k][1]))
const changes=[]
const number=s=>total(s.picked)-s.fee
const selectOpen=()=>{current=bank.findIndex((_,i)=>available(i));if(current<0)current=undefined;picks.clear();render()}
const close=()=>{
  const gross=sum(pairs.map(v=>total(v.to)))
  const net=sum(pairs.map(v=>bank[v.from][1]))
  const openBills=sum(invoices.map((v,i)=>allocations(i)?0:v[1]))
  $('#balance').lastElementChild.querySelector('strong').textContent=money(openBills)
  return fields([['應收沖銷',money(gross)],['手續費',money(gross-net)],['銀行淨額',money(net)],['未結餘額',money(openBills)]])
}
const trace=()=>`<div class="stack"><h2>應收款逐張核對</h2>${table(['發票','客戶','應收','未結','流水'],invoices.map(([client,v],i)=>{
  const r=allocations(i)
  return [bill(i),client,money(v),money(r?0:v),r?payment(r.from):'未收']
}),'發票餘額')}${close()}
  ${pairs.map((v,j)=>`<div class="head"><b>${payment(v.from)} · ${money(total(v.to))} − ${money(v.fee||0)} ＝ ${money(bank[v.from][1])}</b>${button('undo:'+j,'撤銷核銷')}</div>`).join('')}
  <ol>${changes.map(n=>'<li>'+n+'</li>').join('')}</ol>${links(records(),v=>payment(v.pay)+'　'+v.picked.map(bill).join(' ＋ '))}</div>`
function undo(i){
  const pair=pairs[i]
  if(!pair)return
  changes.unshift('撤銷 '+payment(pair.from)+' · '+pair.to.map(bill).join('、'))
  pairs.splice(i,1);current=pair.from;picks.clear();pair.to.forEach(j=>picks.add(j));render()
}
const fromHome=place('home','allocate',()=>current==null?'<p>本期已核銷。</p>':msg('勾選分配 · '+payment(current),[...picks].map(bill).join(' ＋ ')||'可在核對時選擇同名發票')+button('plan','計入匯費並預覽分錄'),
  {plan(){open({pay:current,picked:[...picks],fee:0})}},{label:'按發票核銷'})
for(const id of ['#bank','#invoices'])$(id).addEventListener('change',fromHome)
$('#match').addEventListener('click',fromHome)
$('#links').addEventListener('click',e=>{
  const n=e.target.dataset.remove
  if(n!=null&&pairs[n])changes.unshift('取消配對 '+payment(pairs[n].from))
},true)
place('close','accounts',trace,{undo:i=>undo(+i)},{label:'核銷餘額'})
place('matches','trail',()=>close()+jump('close','檢查發票餘額及撤銷'))
Object.assign(p,{
  draw:s=>base.draw(s)+panel('流水對照',line([['銀行',payment(s.pay)],['沖銷',s.picked.map(bill).join('、')||'未勾選'],['狀態',available(s.pay)?'可核銷':'已核銷']])+jump('close','看未結餘額')),
  issue(s){
    if(!available(s.pay)||s.picked.some(allocations))return ['款項或發票已配對。請查看結算表。','返回選款']
    return base.issue(s)
  },
  reviewIssue(s){return this.issue(s)},
  apply(r,s){
    pairs.push({from:s.pay,to:[...s.picked],fee:s.fee,owned:true})
    changes.unshift('核銷 '+payment(s.pay)+' · '+s.picked.map(bill).join('、'))
    selectOpen()
  },
  reopen(s){
    const i=bank.findIndex((_,k)=>available(k))
    if(i>=0){s.pay=i;s.picked=invoices.flatMap(([n],k)=>n===bank[i][0]?[k]:[]);s.fee=total(s.picked)-bank[i][1]}
  },
  summary:s=>[['流水',payment(s.pay)],...base.summary(s)],
  proof:s=>line(s.picked.map(i=>[bill(i),money(invoices[i][1])])),
  after:()=>jump('close','發票餘額及分錄'),export:s=>({payment:payment(s.pay),invoices:s.picked.map(bill),gross:total(s.picked),fee:s.fee,net:number(s)}),
  reset(){for(let i=pairs.length-1;i>=0;i--)if(pairs[i].owned)pairs.splice(i,1);changes.length=0;selectOpen()}
})
