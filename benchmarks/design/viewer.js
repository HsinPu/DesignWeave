const $=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const {screens,briefs,names,summary}=JSON.parse($('#data').textContent)
const reasons={
  'accent-contrast':'按鈕或重點文字的色彩對比不足','text-contrast':'內文對比不足',
  'cross-panel':'切換面板後遺失選取','switch':'切換時未保留選取','corners':'圓角設定不符',
  'invalid-json':'無可讀設定','invalid-component':'元件設定不完整','budget':'超過預算'
}
const add=(parent,tag,text,cls='')=>{
  const el=document.createElement(tag)
  el.textContent=text
  el.className=cls
  parent.append(el)
  return el
}
let selected,repeat,width,state
const controls=['repeat','width','state']
const device=w=>Number(w)===390?'手機':'桌機'
const mobile=matchMedia('(max-width:960px)')
$('#tasks').open=!mobile.matches
mobile.onchange=()=>{$('#tasks').open=!mobile.matches}
$('#decision').textContent='依預定門檻，建議採用'+names[summary.recommended]+'。'
function preference(group){
  const p=summary[group]
  const vote=p.perTask.find(r=>r.id===selected.id).outcome
  const verdict=vote>0?'勝':vote<0?'負':'平手'
  return p.candidate+' 對 '+p.base+' 本題'+verdict+'，全部任務 '+p.wins+' 勝、'+p.ties+' 平、'+p.loss+' 負'
}
function panel(row){
  const panel=add($('.views'),'section','','panel')
  const heading=add(panel,'div','','head')
  add(heading,'h3',row.mode+'　'+names[row.mode])
  add(heading,'span',row.pass?'通過':'未通過',row.pass?'ok':'bad')
  const leaf=width+(state==='end'?'-end':'')+'.png'
  if(row.files.includes(leaf)){
    const a=add(panel,'a','','screen')
    a.href='frames/'+row.id+'-'+leaf
    const img=add(a,'img','')
    img.alt=selected.topic+'，'+names[row.mode]+'，第 '+repeat+' 輪'+device(width)+(state==='end'?'操作後':'初始')+'畫面。開原圖'
    img.src=a.href
  }else add(panel,'p','此步驟沒有可驗證的畫面。','absent')
  const info=add(panel,'div','','info')
  const issues=[...new Set([...row.errors,...row.conflicts,...row.flags,...row.checks.flatMap(c=>c.issues)])]
  if(issues.includes('cross-panel')&&issues.includes('switch'))issues.splice(issues.indexOf('switch'),1)
  add(info,'p',issues.length?issues.map(x=>reasons[x]||x).join('、'):row.pass?'兩種尺寸均符合條件。':'證據不完整。')
  add(info,'small',(row.ms/1000).toFixed(2)+' 秒　·　'+(row.tokens?.toLocaleString('en-US')||'無用量')+' tokens')
  const details=add(info,'details','')
  add(details,'summary','查證紀錄')
  for(const check of row.checks)add(details,'p',device(check.width)+'操作'+(check.issues.length?'失敗':'通過')+
    '，保護頁'+(check.protected==='passed'?'通過':'未通過')+'。')
  add(details,'p',row.read.length?'讀取 '+row.read.join('、')+'，附圖 '+row.images+' 張。':'沒有讀取案例。')
  if(row.uses.length)add(details,'p','自述採用 '+row.uses.join('、'))
  if(row.warnings.includes('long-adoption-note'))add(details,'p','取捨說明超出建議長度，此項只作提醒。')
}
function render(){
  const [id,round,size,when]=location.hash.slice(1).split('/')
  if(id==='brief'&&selected)return
  selected=briefs.find(b=>b.id===id)||briefs[0]
  repeat=round==='2'?2:1
  width=['390','1440'].includes(size)?Number(size):selected.device==='mobile'?390:1440
  state=when==='end'?'end':'initial'
  const index=briefs.indexOf(selected)
  $('#prev').disabled=index===0
  $('#next').disabled=index===briefs.length-1
  $('#seq').textContent=selected.id+'　／　'+selected.brand+'　·　'+(selected.mode==='create'?'新建':'改版')
  $('#topic').textContent=selected.topic
  $('#request').textContent=selected.brief+(selected.accent?'　品牌主色 '+selected.accent:'')
  $('#current').textContent='第 '+repeat+' 輪　·　'+device(width)+'，寬 '+width+' px　·　'+(state==='end'?'操作後':'初始畫面')+'　·　點圖可看原尺寸'
  $('#preference').textContent=preference('summary')+'。'+preference('full')+'。'+
    (selected.id==='T06'?'本題只寫圓角，計分指定 round，soft 也有圓角。拿掉這項要求後仍維持原流程。':'')
  for(const link of all('nav a')){
    if(link.dataset.link===selected.id)link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  for(const [i,attr] of controls.entries())for(const el of all('[data-'+attr+']')){
    el.setAttribute('aria-pressed',String(el.dataset[attr]===String([repeat,width,state][i])))
  }
  $('.views').replaceChildren()
  for(const mode of Object.keys(names))panel(screens.find(r=>r.task===selected.id&&r.repeat===repeat&&r.mode===mode))
  if(mobile.matches)$('#tasks').open=false
}
for(const [i,attr] of controls.entries())for(const el of all('[data-'+attr+']')){
  el.onclick=()=>{
    const args=[repeat,width,state]
    args[i]=el.dataset[attr]
    location.hash=[selected.id,...args].join('/')
  }
}
for(const [id,step] of [['prev',-1],['next',1]]){
  $('#'+id).onclick=()=>{location.hash=briefs[briefs.indexOf(selected)+step].id}
}
for(const link of all('nav a'))link.onclick=()=>{
  if(mobile.matches)$('#tasks').open=false
  $('#brief').focus({preventScroll:true})
}
$('.skip').onclick=event=>{
  event.preventDefault()
  $('#brief').focus()
}
window.onhashchange=render
render()
