// Bind each return to the actual cash sale, including its original prices and bag fee.
const historySale={id:'0837',shop:'小南門店',total:605,items:[3,2,1,1],prices:[70,85,130,95],
  paid:1000,prior:[1,0,0,1],fee:0}
const reasons=['品項誤選','重複結帳','包裝破損']
const book=()=>[historySale,...sales]
let returns=[],active=0,search='',lastSale=0
const entry=s=>s.original||book()[s.source]
const names=products.map(([name])=>name)
const prior=(o,i)=>(o.prior?.[i]||0)+sum(returns.filter(r=>r.id===o.id).map(r=>r.qty[i]))
const paidBack=o=>sum(o.prices.map((v,i)=>v*prior(o,i)))
const balanceOf=o=>o.total-paidBack(o)
const rows=s=>names.map((name,i)=>[name,s['q'+i],entry(s).prices[i]*s['q'+i]]).filter(([,n])=>n>0)
const amount=s=>sum(rows(s).map(r=>r[2]))
const invoice=o=>o.shop+' #'+o.id
function choose(s,index,first=true){
  s.source=active=index
  const bill=book()[index]
  delete s.original
  for(const i of names.keys())s['q'+i]=0
  const start=bill.items.findIndex((q,i)=>q>prior(bill,i))
  if(first&&start>=0)s['q'+start]=1
  p.kicker='麥角烘焙　/　'+invoice(bill)+'　·　'+(index?'當班':'歷史練習單')
}
const refundLine=s=>line(rows(s).map(([k,n,v])=>[k+' × '+n,money(v)]))
const ticket=o=>`<div class="stack"><h3>${invoice(o)}　·　現金</h3>
  ${fields(o.items.flatMap((n,i)=>n?[[names[i]+' × '+n+' · 已退 '+prior(o,i),money(n*o.prices[i])]]:[]))}
  ${fields([['紙袋（不退）',money(o.fee)],['實收 / 找零',money(o.paid)+' / '+money(o.paid-o.total)],['成交 / 已退',money(o.total)+' / '+money(paidBack(o))],['本單淨額',money(balanceOf(o))]])}
  ${returns.filter(r=>r.id===o.id).map(r=>`<p>R-${r.number}　${reasons[r.reason]}　−${money(r.refund)}</p>`).join('')}
  ${button('refund:'+o.id,'辦理這筆退貨')}</div>`
let current,reportPanel
const viewBook=()=>{
  const gross=sum(sales.map(o=>o.total)),refund=sum(sales.map(paidBack))
  const filtered=book().filter(o=>invoice(o).includes(search)||o.items.some((n,i)=>n&&names[i].includes(search)))
  return `<div class="stack"><h2>南門店 · 交班對帳</h2>
    ${fields([['銷售總額',money(gross)],['當班退貨','−'+money(refund)],['應交現金',money(gross-refund)]])}
    <label>收據號碼、分店或品項<input type="search" data-key="query" value="${esc(search)}" placeholder="例如 101"></label>
    <div class="row">${filtered.map(o=>button('find:'+o.id,'#'+o.id+(o===historySale?' 歷史':''))).join('')||'找不到收據'}</div>
    ${filtered.includes(book()[active])?ticket(book()[active]):''}
    <small>小南門店 #0837 是獨立的歷史練習單，不計入當班。</small></div>`
}
const actions={
  find(id){active=book().findIndex(o=>o.id===id)},
  refund(id){choose(draft(),book().findIndex(o=>o.id===id));open({})},
  input(key,field){
    search=field.value.trim()
    active=book().findIndex(o=>invoice(o).includes(search)||o.items.some((n,i)=>n&&names[i].includes(search)))
    if(active<0)active=0
    return true
  }
}
Object.assign(p,{
  icon:'file',kicker:'麥角烘焙　/　小南門店　·　歷史練習單',steps:['退貨選品','退款核對','退款憑單'],cta:'核對退款',commit:'登記退款',
  initial:{source:0,q0:1,q1:0,q2:0,q3:0,reason:0},
  ready(){
    const confirm=document.querySelector('#confirm')
    let cash
    confirm.addEventListener('click',()=>{cash=document.querySelector('#paid').valueAsNumber},true)
    confirm.addEventListener('click',()=>{
      const sale=sales.at(-1)
      if(!sale||sale.id)return
      const prices=products.map(([,price])=>price)
      Object.assign(sale,{id:String(100+sales.length),shop:'南門店',prices,paid:cash,
        fee:sale.total-sum(sale.items.map((n,i)=>n*prices[i]))})
      search='';lastSale=sales.length;choose(draft(),lastSale)
    })
    current=port('#printout','receipt',()=>sales.length?`<div class="stack"><p>本單淨額　${money(balanceOf(sales.at(-1)))}</p>${button('refund:'+sales.at(-1).id,'從 #'+sales.at(-1).id+' 辦理退貨')}</div>`:'',actions,{after:true})
    reportPanel=port('#report','shift',viewBook,actions,{after:true})
  },
  visit(s,key){if(key==='#receipt')current.refresh();if(key==='#sales')reportPanel.refresh()},
  enter(s){if(sales.length!==lastSale||s.source==null){choose(s,sales.length);lastSale=sales.length}},
  draw(s){
    const o=entry(s)
    return split(panel('原收據　#'+o.id,select(s,'source','選擇原交易',book().map(b=>invoice(b)+(b===historySale?' · 歷史練習':' · 當班')))+
      `<div class="bakery">${names.map((name,i)=>{
        const sold=o.items[i],done=prior(o,i)
        return `<div class="pastry stack tight">${base.art(i,name)}
        <div class="row"><h3>${name}</h3><b>${money(o.prices[i])}</b></div>
        <small>購買 ${sold}　·　已退 ${done}　·　可退 ${sold-done}</small>
        <div class="counter">${action('qty:'+i+':-1','−','',`aria-label="減少${name}" ${!s['q'+i]?'disabled':''}`)}
        <strong>${s['q'+i]}</strong>${action('qty:'+i+':1','＋','',`aria-label="增加${name}" ${!sold||s['q'+i]>=sold+1?'disabled':''}`)}</div></div>`
      }).join('')}</div>`,pill(o.shop+' · 現金')),
      panel('退貨明細',refundLine(s)+facts(['本次退款',money(amount(s))],['退後淨額',money(balanceOf(o)-amount(s))])+
        line([['原單含袋費',money(o.total)],['已退款',money(paidBack(o))],['找零',money(o.paid-o.total)]])+
        select(s,'reason','退貨原因',reasons)+action('clear-qty','清空退貨品項')+
        '<p>按原收據成交價計算。只更新本機交班報表，不執行金流。</p>'))
  },
  change(s,key){if(key==='source')choose(s,s.source)},
  click(s,cmd,[i,d]){
    if(cmd==='qty')s['q'+i]=clamp(s['q'+i]+Number(d),0,entry(s).items[i]+1)
    if(cmd==='clear-qty')choose(s,s.source,false)
  },
  issue(s){
    const o=entry(s)
    const i=names.findIndex((_,i)=>s['q'+i]>o.items[i]-prior(o,i))
    if(i>=0)return [names[i]+'超過可退數量。','調整至原單上限',{['q'+i]:o.items[i]-prior(o,i)}]
    if(!amount(s))return ['未指定可退商品。','返回選品']
  },
  reviewIssue(s){return p.issue(s)},
  summary:s=>[['原收據',invoice(entry(s))],['原因',reasons[s.reason]],['付款方式','現金'],['本次退款',money(amount(s))],['退後淨額',money(s.net??balanceOf(entry(s))-amount(s))]],
  proof:refundLine,
  review:s=>select(s,'reason','核對退貨原因',reasons)+line([['成交額',money(entry(s).total)],['此前已退',money(paidBack(entry(s)))]]),
  apply(r,s){
    const o=entry(s)
    r.original=structuredClone(o)
    r.net=balanceOf(o)-amount(s)
    returns.push({number:returns.length+1,id:o.id,qty:names.map((_,i)=>s['q'+i]),refund:amount(s),reason:s.reason})
    active=s.source;search='';choose(s,s.source,false)
  },
  reopen(s){delete s.net;choose(s,s.source,false)},
  reset(){returns=[];search='';lastSale=-1},
  after:()=>jump('sales','交班對帳'),
  export:s=>({shop:entry(s).shop,invoice:entry(s).id,gross:entry(s).total,refunds:rows(s),net:s.net})
})
