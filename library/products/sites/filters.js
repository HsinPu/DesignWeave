// Order, store, amount and status are the same rows used by the search form.
const shops=['南港','板橋','桃園']
const catalog=[
  ['A6','潮汐手記 · A6 方格本',120,'本',8],
  ['TR','旅行筆組',360,'組',24],
  ['FL','半透明資料夾',120,'個',30],
  ['PO','海港明信片',60,'張',50]
]
const initialStock=catalog.map(x=>x[4])
const makeLine=(id,index,kind,qty)=>{
  const [sku,name,unitPrice,unit]=catalog[kind]
  return {id,line:id+'-'+index,sku,kind,name,qty,unitPrice,unit}
}
const list=orders.map(([id,shop,total,status],i)=>{
  const n=i+1
  const kind=[0,1,2,3,0,2][Math.floor(i/2)%6]
  const k=n*120%catalog[kind][2]===0?kind:0
  const parts=n%5===0&&n>=25?[makeLine(id,1,2,1),makeLine(id,2,0,n-1)]:
    [makeLine(id,1,k,total/catalog[k][2])]
  return {id,shop,total,status,parts}
})
const queue=list.filter(x=>x.status==='待出貨').concat(list.filter(x=>x.status!=='待出貨'))
const lookup=new Map(list.flatMap(o=>o.parts.map(l=>[l.line,l])))
const allRows=list.flatMap(o=>o.parts)
const summaryOf=(o,lines=o.parts)=>({
  item:lines.map(l=>l.name).join('、'),qty:lines.map(l=>l.qty+' '+l.unit).join(' + '),
  total:money(sum(lines.map(l=>l.qty*l.unitPrice)))
})
const stock=createJournal({
  site:'filters',scenario:'batch-07',
  initial:{left:initialStock,sent:list.filter(o=>o.status==='已完成').flatMap(o=>o.parts.map(l=>l.line)),moves:[]},
  allow:(_,r)=>r.role==='operator'&&['ship','undo','receive'].includes(r.action),
  reduce(d,r){
    const lines=r.payload
    if(!lines.length||new Set(lines.map(l=>l.line)).size!==lines.length)return {error:'empty'}
    for(const l of lines){
      const source=lookup.get(l.line)
      if(!source||!matchLines([source],[l],['id','line'],['kind','sku','qty','unit','unitPrice']))return {error:'mismatch'}
      const used=d.sent.includes(l.line)
      if(r.action==='receive'){
        if(used||l.qty<=d.left[l.kind])return {error:'stale'}
      }else if(used!==(r.action==='undo'))return {error:'stale'}
      const delta=r.action==='receive'?l.qty-d.left[l.kind]:r.action==='undo'?l.qty:-l.qty
      if(d.left[l.kind]+delta<0)return {error:'short'}
      d.left[l.kind]+=delta
      if(r.action==='undo')d.sent.splice(d.sent.indexOf(l.line),1)
      if(r.action==='ship')d.sent.push(l.line)
      d.moves.unshift({...l,delta,balance:d.left[l.kind],action:r.action,batch:r.operation})
    }
    return {result:{lines,left:d.left}}
  }
})
const snapshot=()=>stock.snapshot().data
const available=(d,o)=>o.parts.filter(l=>!d.sent.includes(l.line))
function sync(change){
  for(const [i,row] of orders.entries()){
    const left=available(change,list[i])
    const status=left.length?'待出貨':'已完成'
    if(row[3]!==status){row[3]=status;updates.unshift([row,status])}
  }
  render()
  if(!page('stores').hidden)report()
}
function transact(op,lines,expect){
  if(expect!=null&&expect!==stock.snapshot().revision)return false
  const result=stock.commit(stock.begin('operator',op,lines.map(l=>l.line).join(','),lines),'operator')
  if(result.ok)sync(snapshot())
  return result.ok
}
const indices=queue.map((_,i)=>i)
function allocate(s){
  const d=snapshot(),left=d.left.slice(),pass=[],failed=[],seen=new Set()
  for(const i of indices){
    if(!s['pick'+i])continue
    for(const l of available(d,queue[i])){
      seen.add(l.id)
      if(l.qty>left[l.kind])failed.push(l)
      else{pass.push(l);left[l.kind]-=l.qty}
    }
  }
  return {left,pass,failed,count:seen.size,d}
}
const deferred=s=>s.defer.map(key=>lookup.get(key)).filter(Boolean)
const names=items=>[...new Set(items.map(l=>l.id))].join('、')||'無'
function clear(s){for(const i of indices)s['pick'+i]=false}
function view(s){
  const a=allocate(s)
  const shown=indices.filter(i=>available(a.d,queue[i]).length&&(s.shop===3||queue[i].shop===shops[s.shop]))
  const rows=shown.map(i=>{
    const o=queue[i],lines=available(a.d,o),v=summaryOf(o,lines)
    const problem=a.failed.some(l=>l.id===o.id)
    const label=problem?(a.pass.some(l=>l.id===o.id)?'部分可配':'存量不足'):'可出貨'
    return [tick(s,'pick'+i,o.id),o.shop,v.item,v.qty,v.total,!s['pick'+i]?'未分配':pill(label,problem?'bad':'ok')]
  })
  const missing=deferred(s).filter(l=>!a.d.sent.includes(l.line))
  return `<div class="row stock-filter">${seg(s,'shop',[[3,'所有門市'],...shops.map((v,i)=>[i,v])],'門市')}
    <div class="row">${action('all-shown','選取本店')+action('none','清除本店')+action('empty','清空選取')}</div></div>`+
    split(`<div class="stock-list">${rows.length?table(['選取訂單','門市','品項','數量','金額','配貨結果'],rows,'各門市待出貨訂單'):'這間門市沒有待出貨訂單'}</div>`,
    panel('庫存與品項',catalog.map(([sku,name,,unit],i)=>`<div class="stack tight"><div class="row"><b>${name}</b><span>${a.left[i]} / ${a.d.left[i]} ${unit}</span></div>${meter(a.left[i]/Math.max(1,a.d.left[i])*100)}</div>`).join('')+
      line([['跨店已選',a.count+' 筆'],['可出貨',a.pass.length+' 行'],['缺貨',a.failed.length+' 行'],['已拆出',names(missing)]])+
      (missing.length?action('restore-held','只選未出貨的例外行')+missing.filter(l=>l.qty>a.d.left[l.kind]).map(l=>action('receive:'+l.line,'模擬補貨 '+l.id+' · '+l.sku)).join(''):'')+
      '<p>先按單號分配。核對不扣庫存，拆單後已出貨行不會再扣。模擬補貨立即記入台帳。</p>'))
}
const detailOf=a=>line(a.pass.map(l=>[l.line+' · '+list.find(o=>o.id===l.id).shop,l.name+' × '+l.qty+' '+l.unit+' · '+money(l.unitPrice*l.qty)]))
const reportBlock=()=>{const d=snapshot()
  return `<div class="stack"><h2>庫存台帳</h2>${fields(catalog.map(([sku,name,,unit],i)=>[sku+' · '+name,d.left[i]+' '+unit]))}${d.moves.length?
    table(['原單','品項','動作','增減','結存'],d.moves.map(m=>[button('order:'+m.id,m.id),m.sku,{ship:'出貨',receive:'收貨',undo:'撤銷'}[m.action],m.delta,m.balance]),'異動明細'):'<p>目前沒有異動。完成配貨後會在此列出每筆扣庫。</p>'}</div>`}
let card,ledger
function showOrder(){
  const o=list[orders.indexOf(selected)],v=summaryOf(o)
  const info=page('detail').querySelectorAll('dd')
  info[0].textContent=v.item
  info[1].textContent=o.parts.map(l=>money(l.unitPrice)).join(' / ')
  info[2].textContent=v.qty
  const left=available(snapshot(),o)
  if(left.length&&left.length<o.parts.length)document.querySelector('#state').textContent='部分履約 · 待出貨 '+left.length+' 行'
  card.refresh()
}
Object.assign(p,{
  icon:'layers',kicker:'潮汐商行　/　營運中心　·　庫存台帳',steps:['配貨','出貨批次','履約紀錄'],
  resetNote:'包括原站的模擬出貨、補貨和庫存異動。',
  cta:'核對庫存',commit:'確認出貨',initial:{shop:3,defer:[],ship:0,...Object.fromEntries(indices.map(i=>['pick'+i,i<4]))},
  ready(){
    card=port(page('detail').querySelector('.sheet'),'lines',()=>{
      const o=list[orders.indexOf(selected)],left=available(snapshot(),o)
      return `<div class="stack"><h3>原單品項 · ${o.id}</h3>${fields(o.parts.map(l=>[l.line+'　'+l.name,l.qty+' '+l.unit+' × '+money(l.unitPrice)+'　'+(left.includes(l)?'待出貨':'已完成')]))}
        <div class="row">${left.length?button('add','加入分批履約'):''}${jump('stores','核對台帳')}</div></div>`
    },{add(){const s=draft();if(!s.manual)clear(s);s.manual=true;s.shop=3;s['pick'+queue.findIndex(o=>o.id===selected[0])]=true;open({})}})
    ledger=port(page('stores'),'ledger',reportBlock,{order(id){selected=orders.find(o=>o[0]===id);location.hash='detail'}})
    document.querySelector('#ship').onclick=()=>{
      const o=list[orders.indexOf(selected)],left=available(snapshot(),o)
      const ok=transact(left.length?'ship':'undo',left.length?left:o.parts)
      detail();showOrder()
      document.querySelector('#notice').textContent=ok?o.id+' 已更新為「'+selected[3]+'」。':'目前存量不足。可加入分批履約，將可出貨行和缺貨行分開。'
    }
  },
  visit(s,key){if(key==='#detail')showOrder();if(key==='#stores')ledger.refresh()},
  enter(s){
    const query=committed.state&&shops.includes(committed.query)?shops.indexOf(committed.query):3
    if(s.fromShop!==query){s.shop=query;s.fromShop=query}
  },
  draw:view,
  change(s,key){if(key.startsWith('pick'))s.defer=s.defer.filter(k=>lookup.get(k).id!==queue[Number(key.slice(4))].id)},
  click(s,cmd,args){
    if(cmd==='empty'){clear(s);s.defer=[];return}
    if(cmd==='receive'){
      const l=lookup.get(args[0])
      if(!l||!s.defer.includes(l.line))return '此行已處理。'
      return transact('receive',[l])?'補貨完成，已寫入台帳。':'此行無需補貨。'
    }
    if(cmd==='restore-held'){
      clear(s);s.shop=3
      for(const l of deferred(s))if(!snapshot().sent.includes(l.line))s['pick'+queue.findIndex(o=>o.id===l.id)]=true
      s.defer=[];return
    }
    for(const i of indices)if(s.shop===3||queue[i].shop===shops[s.shop])s['pick'+i]=cmd==='all-shown'
  },
  issue(s){
    const a=allocate(s)
    if(!a.count)return ['沒有待處理訂單。','返回選單']
    const lacking=a.failed.filter(l=>!s.defer.includes(l.line))
    if(lacking.length)return [names(lacking)+' 的存量不足。','拆出例外，保留可出貨行',v=>{
      for(const item of lacking){
        v.defer.push(item.line)
        if(!a.pass.some(l=>l.id===item.id))v['pick'+queue.findIndex(o=>o.id===item.id)]=false
      }
    }]
    if(!a.pass.length)return ['尚無可出貨行。請先補貨。','返回修改']
  },
  prepare(s){s.rev=stock.snapshot().revision},
  proof:s=>detailOf(s.batch||allocate(s)),
  summary(s){
    const v=s.batch||allocate(s)
    return [['本批出貨',new Set(v.pass.map(l=>l.id)).size+' 筆'],['合計',money(sum(v.pass.map(l=>l.qty*l.unitPrice)))],['另行處理',names(deferred(s))],['出貨時段',s.ship?'下午':'上午']]
  },
  review:s=>seg(s,'ship',['上午','下午'],'出貨時段')+line(catalog.map(([,name],i)=>[name+' 剩餘',allocate(s).left[i]+' 件'])),
  apply(r,s){
    const {left,pass}=allocate(s)
    if(!transact('ship',pass,s.rev))return ['單據或庫存已變動，請返回核對。','返回配貨',()=>ctx.open({})]
    r.batch={left,pass}
    r.defer=s.defer=s.defer.filter(k=>!snapshot().sent.includes(k))
    clear(s);s.manual=true
  },
  reopen(s){clear(s);s.shop=3;s.manual=true;delete s.batch},
  reset(){stock.reset();updates.length=0;orders.forEach((o,i)=>o[3]=list[i].status);render()},
  after:s=>jump('stores','由門市報表查回原單'),
  export:s=>({orders:s.batch.pass,exceptions:deferred(s),remaining:s.batch.left})
})
