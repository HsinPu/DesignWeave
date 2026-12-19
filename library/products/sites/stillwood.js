const {dimension}=base
const plans=[null,null,null]
const seats=r=>Array.from({length:r.seats},(_,i)=>(i<r.seats/2?'窗側':'門側')+(i%(r.seats/2)+1))
function problems(s){
  const {x,y,pitch}=dimension(s)
  return seats(s).filter((_,i)=>y<40||pitch<60||x<40&&[0,s.seats/2-1].includes(i%(s.seats/2))||s.measured&&((i%(s.seats/2))+1)*64>s.span)
}
function tally(){
  const n=sum(units),pads=sum(plans.map(v=>v?.mat?v.active.length:0))
  const total=units.reduce((cost,k,i)=>cost+k*woods[i][1],pads*180)
  if(n)$('#subtotal').textContent='共 '+n+' 張　'+money(total)
  return [pads,total]
}
function change(i,j){
  const plan=plans[i]
  if(!plan||!plan.active.includes(j))return
  plan.active=plan.active.filter(n=>n!==j);units[i]--;basket();tally()
}
const purchases=place('list','selection',()=>{
  const [pads,total]=tally()
  return `<div class="stack"><h3>按位置核對</h3>${plans.map((plan,i)=>{
    if(!plan?.active.length)return ''
    return `<article>${msg(woods[i][0],plan.active.length+' 張 · '+(plan.mat?'加腳墊':'原椅腳'))}
      <div class="row">${plan.active.map(n=>button('remove:'+i+':'+n,'移除'+seats(plan)[n])).join('')}${button('record:'+plan.index,'原配置')}</div></article>`
  }).join('')}${fields([['椅腳墊',pads+' 組 · '+money(pads*180)],['清單總額',money(total)]])}</div>`
},{remove:(i,j)=>change(+i,+j)},{where:'#subtotal',after:true,label:'清單與座席'})
const woodRefresh=place('build','feel',()=>`<div class="stack">${msg('比較木色與坐感',woods[tone][0]+' · 弧背支撐，硬質座面。可另選靜音椅腳墊。')}
  ${button('fit','試擺 '+woods[tone][0])}</div>`,{fit(){open({wood:tone,measured:false})}},{where:'#notice',after:true})
place('size','inside',()=>button('room','帶入實測內寬與木色'),{room(){
  const span=+$('#span').value
  open({wood:tone,measured:true,span,seats:clamp(Math.floor(span/64)*2,4,8)})
}},{where:'#fit',after:true})
Object.assign(p,{
  ready(){
    tones.forEach(el=>el.addEventListener('click',()=>{draft().wood=tone;woodRefresh()}))
    $('#basket').addEventListener('click',()=>{
      for(const [i,v] of units.entries())if(!v)plans[i]=null
      purchases()
    })
  },
  draw(s){
    return base.draw(s)+panel('座位與動線',live(line([['坐感',woods[s.wood][0]+' · 54 cm 弧背椅'],
      ['需調整',problems(s).join('、')||'所有座位都能放入'],['桌腳實測',s.measured?s.span+' cm · 每席預留 64 cm':'桌板試算 · 每席 60 cm']]))+
      '<p>每種木色保留最近的配置。從型錄另加的椅子分開計算。</p>')
  },
  issue(s){
    const problem=base.issue(s)
    if(problem)return problem
    if(s.measured&&s.seats*32>s.span){
      const n=Math.floor(s.span/64)*2
      return n<4?['實測內寬不足四席。','另用示範餐桌',{measured:false},'size']:['桌腳內寬不足，請減少座位。','改為 '+n+' 席',{seats:n},'seats']
    }
  },
  save(r){
    const i=r.wood
    units[i]+=r.seats-(plans[i]?.active.length||0)
    plans[i]={...r,index:records().length,active:seats(r).map((_,k)=>k)}
    tones[i].click();basket();tally()
  },
  export:s=>({...base.export(s),chairs:seats(s).map(seat=>({seat,wood:woods[s.wood][0],unit:woods[s.wood][1]+(s.mat?180:0)}))}),
  after:()=>jump('list','檢查選購清單'),
  reset(){for(const [i,v] of plans.entries()){units[i]-=v?.active.length||0;plans[i]=null}basket()}
})
