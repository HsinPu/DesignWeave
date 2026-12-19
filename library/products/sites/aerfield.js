const {farms,mw,year}=base
const sites=['sea','hill','sun']
const season=[[13,11,10,8,6,4,4,5,7,9,11,12],[11,11,10,9,7,6,5,5,7,9,10,10],[6,6,8,9,11,10,11,10,9,8,6,6]]
const demand=[7,7,7,8,8,10,11,11,9,8,7,7]
const numbers=v=>v.toLocaleString('en-US')
let planId=-1
function allocate(total,shares){
  let start=0
  return shares.map((_,i)=>{
    const end=Math.round(total*sum(shares.slice(0,i+1))/sum(shares))
    const delta=end-start;start=end;return delta
  })
}
function totals(s){
  const capacity=mw(s),generation=Math.round(year(capacity,s.factor)*1e6)
  const target=Math.round(s.demand*s.share/100)
  const need=allocate(target,demand),made=allocate(generation,season[s.site])
  const months=need.map((n,i)=>({month:i+1,demand:n,generation:made[i],missing:Math.max(0,n-made[i])}))
  return {capacity,generation,target,months,shortfall:sum(months.map(m=>m.missing))}
}
function rows(s){
  const v=totals(s)
  return fields([['發電',numbers(v.generation)+' kWh'],['目標',numbers(v.target)+' kWh'],['逐月缺口合計',numbers(v.shortfall)+' kWh']])+
    table(['月份','需求 kWh','發電 kWh','缺口 kWh'],v.months.map(m=>[m.month,...[m.demand,m.generation,m.missing].map(numbers)]))+
    '<small>示範季節權重，先以年量四捨五入至 0.01 GWh，再依累進權重分配整度。結餘不跨月抵用。</small>'
}
function trySite(i){
  if(!usage.reportValidity())return
  open({site:+i,demand:+usage.value,share:+target.value,factor:farms[i][3]})
}
for(const [i,key] of sites.entries())place(key,'site-'+i,()=>button('model','用'+farms[i][0]+'推算逐月供需'),{model:()=>trySite(i)})
place('estimate','compare',()=>`<div class="stack"><h3>以目前年度用電與目標，比較單一場址</h3>
  <div class="row">${farms.map(([name],i)=>button('model:'+i,name)).join('')}</div><small>混合方案可分別選擇風場、光電站進行單站比較。</small></div>`,{model:trySite},{where:'#calc',after:true})
place('plan','monthly',()=>{
  const r=records()[planId]
  return `<div class="stack">${r?'<h3>'+farms[r.site][0]+' · '+mw(r)+' MW</h3>'+rows(r):''}
    ${links(records(),s=>farms[s.site][0]+' · '+s.units+' 台')}</div>`
},{},{where:'#brief',after:true,label:'逐月供需'})
function proposal(s){
  const v=totals(s)
  saved=[String(s.demand),String(s.share),sites[s.site]]
  $('#source').textContent=farms[s.site][0]
  $('#result').textContent='每年用電 '+numbers(s.demand)+' 度，目標 '+s.share+'%，共 '+numbers(v.target)+' 度。'
  $('#energy').textContent='可按月供應 '+numbers(v.target-v.shortfall)+' 度'
  $('#empty').hidden=true;$('#brief').hidden=$('[data-print]').hidden=false
  $('#edit').textContent='修改這份提案'
}
Object.assign(p,{
  initial:{...base.initial,demand:+usage.value,share:+target.value},
  ready(){
    $('#calc').addEventListener('submit',()=>{planId=-1})
    for(const link of document.querySelectorAll('[data-source]'))link.addEventListener('click',()=>{
      const i=sites.indexOf(mix.value);if(i>=0)Object.assign(draft(),{site:i,factor:farms[i][3]})
    })
  },
  enter(s,key){
    if(key==='#estimate'&&usage.validity.valid){s.demand=+usage.value;s.share=+target.value}
  },
  change(s,k){if(k==='site')s.factor=farms[s.site][3]},
  draw(s){
    return base.draw(s)+panel('全年綠電目標',num(s,'demand','年度用電',1,999999999,'kWh')+range(s,'share','目標比例',5,100,'%',5)+live(rows(s)))
  },
  summary:s=>[...base.summary(s),['裝置容量',mw(s)+' MW'],['需求缺口',numbers(totals(s).shortfall)+' kWh']],
  export:r=>({facility:farms[r.site][0],units:{capacity:'MW',energy:'kWh'},...totals(r)}),
  save(r){planId=records().length;proposal(r)},
  after:()=>jump('plan','查看年度提案'),
  reset(){planId=-1}
})
