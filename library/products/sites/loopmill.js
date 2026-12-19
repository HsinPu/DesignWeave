const {kilos,stock}=base
const installations=['果汁店 · 取餐桌','餐廳 · 入口矮牆','書店 · 結帳檯']
const alternate=['#90ac65','#e97c43','#153e93']
const batch=s=>'LM-'+(s.mix+1)+(s.lot?'B':'A')
const review=s=>[...base.summary(s),['參考',installations[s.mix]],['批號',batch(s)],['基底',round(s.area*4-kilos(s),2)+' kg'],['庫存試算餘量',round(stock(s)-kilos(s),2)+' kg']]
function start(i){
  current=+i;render()
  open({mix:current,lot:0,compared:false})
}
place('process','fittings',()=>`<div class="grid">${installations.map((v,i)=>`<article>${photo('loopmill',i,materials[i][0])}${msg(v,materials[i][2])}${button('try:'+i,'從'+materials[i][0]+'試配')}</article>`).join('')}</div>`,{try:start},{label:'完工案例'})
const kits=place('kit','batches',()=>{
  const items=[...tray],all=records()
  return `<div class="stack"><h3>寄樣需求 · 每款一片</h3>${items.map(i=>{
    const n=all.findLastIndex(r=>r.mix===i)
    return `<article>${n<0?'<h3>'+materials[i][0]+'</h3>':fields(review(all[n]))}
      ${actionRow(n<0?'':button('record:'+n,'查原配方'),button('try:'+i,'調整 '+materials[i][0]))}</article>`
  }).join('')||jump('process','從完工案例挑材料')}<p>庫存為每份需求獨立估算。試算不保留原料。</p></div>`
},{try:start},{where:'#tray',after:true,label:'批號與用料'})
Object.assign(p,{
  initial:{...base.initial,lot:0,compared:false},
  ready(){
    $('#dots').addEventListener('click',()=>{Object.assign(draft(),{mix:current,lot:0,compared:false})})
    document.addEventListener('click',e=>{
      const b=e.target.closest('[data-add]')
      if(!b)return
      const i=+b.dataset.add
      Object.assign(draft(),{mix:tray.has(i)?i:[...tray].at(-1)??current,lot:0,compared:false});kits()
    })
  },
  change(s,k){if(k==='mix')s.lot=0;if(['mix','lot'].includes(k))s.compared=false},
  draw(s){
    return base.draw(s)+panel('批次對色 · '+batch(s),seg(s,'lot',['原批次','替代批次'],'備料')+
      line([['案例',installations[s.mix]],['原批',materials[s.mix][1]],['替代',alternate[s.mix]]])+
      `<div class="row">${[materials[s.mix][1],alternate[s.mix]].map((c,i)=>`<span style="border-left:3em solid ${c};padding:.6em">${i?'B · 較深':'A · 原色'}</span>`).join('')}</div>`+
      (s.lot?tick(s,'compared','已比較色差，同意以替代批次試樣'):''))
  },
  issue(s){return base.issue(s)||(s.lot&&!s.compared?['請先確認批次色差。','檢視批次',null,'compared']:null)},
  summary:review,save(r){current=r.mix;tray.add(current);render()},
  after:()=>jump('kit','查看寄樣需求'),
  export:r=>({lot:batch(r),area:r.area,ratio:r.ratio,recycled:kilos(r),base:round(r.area*4-kilos(r),2),remaining:round(stock(r)-kilos(r),2)})
})
