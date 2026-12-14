'use strict'
const $ = selector => document.querySelector(selector)
const phases=['初談','提案','議價','成交']
const odds=[20,50,80,100]
const palette=['#ffc8c9','#f8a395','#f68474','#ffc76d']
const leads=[
  ['暮光家具',60000,0,'確認新品發表時程。'],['一月花藝',24000,1,'準備店面與網站的兩份報價。'],
  ['海潮小館',36000,2,'週二討論外帶點餐需求。'],['日心工房',80000,3,'下週啟動。'],
  ['島北設計',42000,0,'整理品牌案例。'],['星石旅店',90000,1,'等候團隊討論結果。'],
  ['春山農場',55000,2,'確認第二階段預算。'],['禾沐書房',30000,0,'月底前回覆。']
]
let current=1
const amount=n=>'NT$ '+n.toLocaleString('en-US')
function render(){
  const sum=leads.reduce((s,c)=>s+c[1],0)
  $('#volume').textContent=amount(sum)
  $('#steps').innerHTML=phases.map((p,i)=>`<a data-phase="${i}" href="#deals" style="--w:${100-i*16}%;--t:${palette[i]}">${p}<b>${leads.filter(c=>c[2]===i).length} 筆</b></a>`).join('')
  const stage=+$('#stage').value
  $('#list').innerHTML=leads.map(([name,cost,k],i)=>stage<0||stage===k?`<a class="record" href="#detail" data-lead="${i}"><b>${name}</b><em style="--t:${palette[k]}">${phases[k]}</em><span>${amount(cost)}</span>↗</a>`:'').join('')||'<p>這個階段尚無商機。</p>'
  let total=0
  $('#summary').innerHTML=phases.map((p,i)=>{
    const full=leads.reduce((s,c)=>s+(c[2]===i?c[1]:0),0)
    const weighted=full*odds[i]/100
    total+=weighted
    return `<div class="record"><b>${p}</b><span>${amount(full)} × ${odds[i]}%</span><strong>${amount(weighted)}</strong></div>`
  }).join('')
  $('#estimate').textContent='加權預測　'+amount(total)
}
function detail(){
  const [name,value,k,note]=leads[current]
  $('#client').textContent=name
  $('#value').textContent=amount(value)
  $('#last').textContent=phases[k]+'　／　'+note
  $('#current').value=k
  $('#memo').value=note
  $('#status').textContent=''
}
const options=phases.map((p,i)=>`<option value="${i}">${p}</option>`).join('')
$('#stage').innerHTML+=options
$('#current').innerHTML=options
$('#stage').onchange=render
document.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(!a)return
  if(a.hash==='#deals')$('#stage').value=a.dataset.phase??'-1'
  if(a.hasAttribute('data-lead'))current=+a.dataset.lead
})
$('#save').onclick=()=>{
  leads[current][2]=+$('#current').value
  leads[current][3]=$('#memo').value.trim()||'待補充'
  detail()
  render()
  $('#status').textContent='已更新 '+phases[leads[current][2]]
}
document.addEventListener('siteview',()=>{render();detail()})
