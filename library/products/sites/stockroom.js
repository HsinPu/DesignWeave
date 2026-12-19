const {goods}=base,transfers=[]
let nonce=1
const align=()=>products.forEach((v,i)=>{goods[i][2]=v.stock})
const delta=(i,location,n,text)=>{
  if(location)goods[i][4]+=n
  else{
    const product=products[i],before=product.stock
    product.stock+=n
    log(product,text,before)
    sync();align()
  }
}
const totalAt=i=>{
  const rows=transfers.filter(r=>r.product===i)
  const pending=sum(rows.map(r=>r.open)),missing=sum(rows.map(r=>r.lost))
  return [products[i].stock,goods[i][4],pending,missing]
}
const view=()=>`<div class="stack"><h2>調撥追蹤　/　與供應商到貨分列</h2>
  ${table(['品號','本店','物流倉','在途','待查','合計'],products.map((v,i)=>[v.sku,...totalAt(i),sum(totalAt(i))]),'跨倉實存')}
  ${transfers.slice().reverse().map(r=>`<article>${msg(r.code+' · '+products[r.product].name,'已收 '+(r.units-r.open-r.lost)+' 件 · 在途 '+r.open+' 件 · 待查 '+r.lost+' 件')}
    <div class="row">${r.open?button('all:'+r.i,'全數簽收')+button('short:'+r.i,'短收 1 件'):r.lost?button('find:'+r.i,'查回補收'):'收貨完成'}${button('record:'+r.i,'查調出時快照')}</div>
    <small>${r.history.join(' → ')}</small></article>`).join('')}</div>`
function accept(i,short,found=false){
  const r=transfers[i]
  if(found?!r.lost:!r.open)return
  const n=found?r.lost:r.open-(short?1:0)
  r.lost=short?1:0;r.open=0
  r.history.push((found?'補收':short?'短收，轉待查':'簽收')+' +'+n)
  if(n)delta(r.product,1-r.from,n,r.code+' 跨倉到貨')
}
const controls={all:i=>accept(+i,false),short:i=>accept(+i,true),find:i=>accept(+i,false,true)}
place('receive','delivery',view,controls,{label:'調撥簽收'})
place('history','movements',view,controls,{label:'調撥紀錄'})
place('orders','source',()=>`<h2>到貨前先查調撥</h2><div class="grid">${products.map((v,i)=>`<article>${msg(v.name,'本店 '+v.stock+' / '+v.target+' 件 · 物流倉可出 '+Math.max(0,goods[i][4]-goods[i][5])+' 件')}${button('pick:'+i,'試算 '+v.sku)}</article>`).join('')}</div>`,
  {pick(i){const s=draft();s.product=+i;align();base.change(s,'product');open({token:++nonce})}})
Object.assign(p,{
  initial:{...base.initial,token:1},enter:align,
  change(s,k){base.change(s,k);if(k==='product'||k==='from')s.token=++nonce},
  issue(s){
    if(transfers.some(r=>r.token===s.token))return ['這筆調撥已出倉。','準備下一筆',v=>{v.token=++nonce}]
    return base.issue(s)
  },
  reviewIssue(s){return this.issue(s)},
  apply(r){
    r.info=base.summary(r);r.start=totalAt(r.product)
    r.code='TR-'+(601+transfers.length)
    delta(r.product,r.from,-r.units,r.code+' 跨倉調出')
    transfers.push({...r,i:transfers.length,open:r.units,lost:0,history:['已出倉 '+r.units]})
    r.atSend=totalAt(r.product)
  },
  receipt:r=>fields([['單號',r.code],['調出時在途',r.atSend[2]+' 件'],['合計',sum(r.atSend)+' 件']]),
  summary:s=>s.info||base.summary(s),
  reopen(s){
    Object.assign(s,{token:++nonce,info:null})
    if(base.stock(s).start<=base.stock(s).limit){s.product=goods.findIndex(g=>g[2]>g[3]||g[4]>g[5]);if(s.product<0)s.product=0;base.change(s,'product')}
    base.click(s)
  },
  after:()=>jump('receive','簽收與短收追蹤'),
  export:s=>({transfer:s.code,sku:goods[s.product][1],before:s.start,after:s.atSend,units:s.units}),
  resetNote:'未到貨的調撥會退回來源倉，已簽收實存保留。',
  reset(){for(const r of transfers)if(r.open+r.lost)delta(r.product,r.from,r.open+r.lost,r.code+' 未收退回');transfers.length=0;nonce=1}
})
