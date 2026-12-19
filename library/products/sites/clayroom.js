const {glazes,bodies,vessels}=base
let enrollment=null,serial=0
const match=()=>({form:shape,glaze,body:glaze===0?0:1,temp:glaze===0?1040:1200})
const name=r=>glazes[r.glaze][0]+' · '+vessels[r.form]
const stages=['排窯中','燒製中','冷卻完成','可領件']
function dataFor(i){
  return {key:'K-'+(401+serial),day:slots[i][0],qty,fire:7+7*i,stage:0,pick:0,late:false,tags:[]}
}
const date=n=>n>30?'10.'+pad(n-30):'09.'+pad(n)
function receipt(){
  const e=enrollment
  if(!e)return ''
  const r=records()[e.tags.at(-1)]
  return `<div class="stack">${msg(e.key+' · '+stages[e.stage],e.day+' · '+e.qty+' 位 · 同一堂課')}
    ${r?fields([['作品',name(r)],['泥料',bodies[r.body][0]],['溫度標記',r.temp+' °C'],['落款',r.mark],['窯次',date(e.fire)],['領件',date(e.fire+5+e.pick)]]):''}
    <div class="row">${!e.stage?button('create',r?'調整配釉':'製作本次作品籤'):''}
    ${r&&e.stage<3?button('next','模擬進入'+stages[e.stage+1]):''}${r&&!e.stage&&!e.late?button('delay','模擬窯期延後七天'):''}</div>
    ${r?`<label>領件時段<select data-key="pickup">${options([5,6,7].map(k=>date(e.fire+k)+' 下午'),e.pick)}</select></label>
      <div class="row">${e.tags.map(n=>button('record:'+n,records()[n].mark+' · '+name(records()[n]))).join('')}</div>`:''}</div>`
}
const refresh=place('ticket','kiln',receipt,{
  create(){open({...enrollment.design,booking:enrollment.key})},
  next(){if(enrollment.stage<3)enrollment.stage++},
  delay(){if(!enrollment.stage&&!enrollment.late){enrollment.fire+=7;enrollment.late=true;enrollment.pick=0}},
  change(k,el){enrollment.pick=+el.value;return true}
},{where:'#drop',after:true,label:'窯次與領件'})
place('studio','studio-tags',()=>`<div class="stack">${button('label','試配這件作品的釉色')}${links(records(),r=>name(r)+' · '+r.mark)}</div>`,{
  label(){open({...match(),booking:null})}
},{where:'#piece',after:true})
Object.assign(p,{
  ready(){
    Object.assign(draft(),match())
    for(const b of [...forms,...colors])b.addEventListener('click',()=>Object.assign(draft(),match(),{booking:null}))
    $('#book').addEventListener('click',()=>{
      if(!enrollment){enrollment=dataFor(selected);serial++}
      else Object.assign(enrollment,{day:slots[selected][0],qty,fire:7+selected*7+(enrollment.late?7:0)})
      enrollment.design=match()
      Object.assign(draft(),enrollment.design,{booking:enrollment.key})
    })
    $('#drop').addEventListener('click',()=>{enrollment=null;draft().booking=null;refresh()})
  },
  issue(s){
    if(s.booking&&(!enrollment||s.booking!==enrollment.key||enrollment.stage))return ['課程已變更或作品入窯。','另存試片',{booking:null}]
    return base.issue(s)
  },
  summary:s=>[...base.summary(s),['課程',s.booking||'獨立試片']],
  save(r){
    shape=r.form;glaze=r.glaze;draw()
    if(r.booking&&enrollment){
      enrollment.design=structuredClone(r);enrollment.tags.push(records().length)
      $('#receipt').textContent=name(r)+'　／　'+enrollment.day+' · '+enrollment.qty+' 位 · NT$ '+(1200*enrollment.qty).toLocaleString('en-US')
    }
  },
  after:r=>r.booking?jump('ticket','追蹤這一窯'):jump('calendar','選擇時段'),
  reset(){if(enrollment)enrollment.tags=[]}
})
