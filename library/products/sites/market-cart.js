const {pottery,cartons,pieces,boxFits,packing,totalBy}=base
let bound=null,completed=null
const exchanged=new Map()
const signature=()=>products.map(q=>q.count).join('-')
const same=r=>r&&pieces(r).join('-')===signature()
const splitRows=s=>pieces(s).map((n,i)=>clamp(s['split'+i],0,n))
function boxes(s){
  const more=splitRows(s)
  const make=(box,a)=>({box,n0:a[0],n1:a[1],n2:a[2]})
  const a=make(s.box,pieces(s).map((n,i)=>n-more[i]))
  return sum(more)?[a,make(s.second,more)]:[a]
}
const shipCost=s=>boxes(s).length*s.ship*120
const amount=s=>totalBy(s,3)+shipCost(s)
const packageList=s=>boxes(s).map((q,i)=>`<section><h3>${i+1} · ${cartons[q.box][0]}</h3>
  ${packing(q)}${line(pottery.map((v,j)=>[v[0],pieces(q)[j]+' 件']))}</section>`).join('')
const summary=s=>[...base.summary(s).slice(0,4),['箱數',boxes(s).length+' 箱'],['運費',money(shipCost(s))],['含運總計',money(amount(s))]]
const orderInfo=place('basket','gifts',()=>{
  const draftOrder=phase===2?completed:same(bound)?bound:null
  const active=draftOrder?{...draftOrder,ship:Number(picker.value!=='0')}:null
  return `<div class="stack">${msg('分箱與換貨','每個有效禮盒運費 120 元，自取免運。購物袋調整數量後請重新核對分箱。')}
    ${!phase&&signature()!=='0-0-0'?button('pack','將購物袋排入禮盒'):''}
    ${active?fields(summary(active))+packageList(active):''}
    ${phase===2&&active?products.map((q,i)=>!q.count?'':`<article>${fields([[q.name,'已換 '+(exchanged.get(i)||0)+' / '+q.count]])}
      ${(exchanged.get(i)||0)<q.count?button('return:'+i,'同款換貨一件'):'已達原數量'}</article>`).join(''):''}
    ${links(records(),(r,i)=>'裝箱單 '+(i+1)+' · '+money(amount(r)))}</div>`
},{
  pack(){
    if(phase)return
    const [n0,n1,n2]=products.map(q=>q.count)
    const values={n0,n1,n2,ship:Number(picker.value!=='0'),signature:signature()}
    if(!same(bound))Object.assign(values,{split0:0,split1:0,split2:0})
    open({...(same(bound)?bound:{}),...values})
  },
  return(i){
    const n=exchanged.get(+i)||0
    if(completed&&phase===2&&n<products[i].count)exchanged.set(+i,n+1)
  }
},{where:'#back',after:true,label:'禮盒試裝'})
function bill(){
  if(!same(bound))bound=null
  if(phase===2&&bound&&!completed)completed=structuredClone(bound)
  if(phase!==2){completed=null;exchanged.clear()}
  if(bound){
    const r={...bound,ship:Number(picker.value!=='0')}
    $('#fee').textContent=money(shipCost(r))
    $('#total').textContent=money(amount(r))
    if(phase)$('#review').textContent=picker.selectedOptions[0].text+' · '+sum(pieces(r))+' 件 · '+boxes(r).length+' 箱 · '+money(amount(r))
  }
  orderInfo()
}
Object.assign(p,{
  initial:{...base.initial,signature:null,second:0,split0:0,split1:0,split2:0},
  ready(){new MutationObserver(bill).observe($('#units'),{childList:true})},
  visit(s,k){if(k==='#basket')bill()},
  draw:s=>base.draw(s,packageList)+panel('將指定品項移入第二箱',
    seg(s,'second',cartons.map(v=>v[0]),'第二箱型')+pottery.map(([n,,,,,max],i)=>range(s,'split'+i,n,0,max,' 件')).join('')+
    live(line([['第二箱實裝',sum(splitRows(s))+' 件'],['試算運費',money(shipCost(s))]]))),
  change(s,k){if(/^n\d$/.test(k)){const key='split'+k[1];s[key]=Math.min(s[key],s[k])}},
  issue(s){
    if(!sum(pieces(s)))return base.issue(s)
    const more=splitRows(s)
    if(more.some((n,i)=>s['split'+i]!==n))return ['移入數量超過購物袋。','按現有數量分箱',{split0:more[0],split1:more[1],split2:more[2]}]
    const list=boxes(s)
    if(!sum(pieces(list[0])))return ['第一箱不能是空的。','整批改裝第一箱',{box:s.second,split0:0,split1:0,split2:0}]
    const idx=list.findIndex(v=>!boxFits(v,v.box))
    if(idx>=0){
      const box=cartons.findIndex((v,i)=>boxFits(list[idx],i))
      return ['第 '+(idx+1)+' 箱超過格數或重量。','換成'+cartons[box][0],{[idx?'second':'box']:box}]
    }
    if(s.signature&&(phase||s.signature!==signature()))return ['原購物袋已變更。','改存獨立草圖',{signature:null}]
    if(s.signature&&!same(s))return ['件數與購物袋不同。','還原購物袋件數',v=>products.forEach((q,i)=>{v['n'+i]=q.count})]
  },
  proof:packageList,summary,
  review:s=>seg(s,'ship',['自取','宅配每箱 +120'],'取貨方式')+line([['範圍',s.signature?'套用至購物袋':'獨立裝箱草圖']]),
  save(r){if(r.signature&&same(r)&&!phase){bound=structuredClone(r);picker.value=r.ship?'120':'0';render();bill()}},
  export:s=>({...base.export(s),packages:boxes(s).map(q=>({carton:cartons[q.box][0],pieces:pieces(q),weight:totalBy(q,2)})),shipping:shipCost(s),cost:amount(s)}),
  after:()=>jump('basket','回購物袋核對費用'),
  reset(){if(!phase){bound=null;completed=null;exchanged.clear();render()}}
})
