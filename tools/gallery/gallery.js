const $=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const data=JSON.parse($('#data').textContent)
const saved=new URLSearchParams(location.hash.slice(1))
const catalog=Array.isArray(data)
const fields=all('.tools select')
const normalize=text=>text.normalize('NFKC').toLowerCase().replaceAll('後臺','後台').trim()
// A Latin prefix must start a word. In particular, SSO must not match "lesson".
function includesTerm(text, word) {
  if (!/^[a-z0-9]/.test(word)) return text.includes(word)
  for (let pos = text.indexOf(word); pos !== -1; pos = text.indexOf(word, pos + 1)) {
    if (!pos || !/[a-z0-9]/.test(text[pos - 1])) return true
  }
  return false
}
let device=saved.get('device')==='mobile'?'mobile':'desktop'
function updateDevice(next){
  device=next
  document.body.dataset.device=next
  for(const button of all('[data-device] button[data-device]'))button.setAttribute('aria-pressed',String(button.dataset.device===device))
  write('device',device==='mobile'?device:'')
}
function write(key,value){
  if(value)saved.set(key,value)
  else saved.delete(key)
  const hash=saved.toString()
  if(location.hash.slice(1)!==hash)history.replaceState(null,'',hash?'#'+hash:'#')
}
for(const button of all('button[data-device]'))button.onclick=()=>updateDevice(button.dataset.device)
updateDevice(device)
if(catalog){
  const cards=all('.card')
  const tags=data.map(entry=>normalize(entry.tags))
  const query=$('.search input')
  const checks=all('.card input')
  const dialog=$('dialog')
  const picked=()=>checks.filter(box=>box.checked).map(box=>box.value)
  const ids=new Set((saved.get('items')||'').split(',').slice(0,3))
  const state=$('[name=state]')
  const shared=$('[name=shared]')
  const toggle=$('.toggle')
  toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'))
  function refresh(){
    const applied=fields.filter(f=>f.value).length
    toggle.textContent=applied?'篩選 ('+applied+')':'篩選'
    const params=Object.fromEntries(fields.map(f=>[f.name,f.value]))
    const words=normalize(query.value).split(/\s+/)
    let count=0
    for(const [i,entry] of data.entries()){
      const card=cards[i]
      const frame=entry.states.find(s=>s.id===params.state)
      const matches=words.every(word=>includesTerm(tags[i],word))
        &&(!params.page||entry.page===params.page)&&(!params.industry||entry.industry===params.industry)
        &&(!params.style||entry.style.includes(params.style))&&(!params.state||frame)
        &&(!params.action||entry.states.some(s=>s.actions.includes(params.action)))
      card.hidden=!matches
      if(!matches)continue
      count++
      const focus=frame||entry.states.find(s=>s.actions.includes(params.action))||entry.states.find(s=>s.id==='start')
      const next=new URLSearchParams({state:focus.id,device,return:saved.toString()})
      next.set('focus',entry.id)
      for(const link of card.querySelectorAll('.cover, h2 a'))link.href='details/'+entry.id+'.html#'+next
      for(const img of card.querySelectorAll('img')){
        const mobile=img.className==='mobile'
        img.src='previews/'+entry.id+'/'+focus.id+'/'+(mobile?'390x844':'1440x900')+'.png'
        img.alt=entry.title+' · '+(mobile?'手機':'桌面')+' · '+focus.expect
      }
    }
    $('#result').textContent='共 '+count+' 個案例'
    $('#none').hidden=count!==0
  }
  function choose(changed){
    if(picked().length>3){
      changed.checked=false
      $('#feedback').textContent='最多比較三個案例，請先取消其中一個。'
    }
    const count=picked().length
    for(const box of checks)box.disabled=count===3&&!box.checked
    $('#compare').disabled=count<2
    $('#count').textContent=count+' / 3'
    $('#tray').hidden=count===0
    $('#pair').disabled=count<2
    $('#pair').textContent=count<2?'再選一案':'比較 ('+count+')'
    $('.selected').replaceChildren()
    for(const box of checks.filter(b=>b.checked)){
      const text=data.find(entry=>entry.id===box.value).title
      const button=node($('.selected'),'button',text+' ×')
      button.setAttribute('aria-label','取消比較'+text)
      button.onclick=()=>{
        box.checked=false
        choose()
        const target=$('.selected button')||(!box.closest('article').hidden?box:query)
        target.focus()
      }
    }
    $('#feedback').textContent='已選取 '+count+' 個案例，最多三個。'
    write('items',picked().join(','))
    refresh()
  }
  for(const field of fields){
    field.value=saved.get(field.name)||''
    if(field.selectedIndex<0)field.selectedIndex=0
    field.onchange=()=>{write(field.name,field.value);refresh()}
  }
  query.value=(saved.get('q')||'').slice(0,160)
  query.oninput=()=>{write('q',query.value);refresh()}
  $('#reset').onclick=$('#none button').onclick=()=>{
    query.value=''
    write('q','')
    for(const f of fields){f.selectedIndex=0;write(f.name,'')}
    refresh()
    query.focus()
  }
  for(const check of checks){
    check.checked=ids.has(check.value)
    check.onchange=()=>choose(check)
  }
  choose()
  function node(parent,tag,text){
    const el=document.createElement(tag)
    if(text!==undefined)el.textContent=text
    parent.append(el)
    return el
  }
  function compare(){
    const columns=$('#columns')
    columns.replaceChildren()
    for(const entry of data.filter(row=>picked().includes(row.id))){
      const article=node(columns,'article')
      node(article,'h3',entry.title)
      const sel=node(article,'select')
      sel.setAttribute('aria-label',entry.title+'的狀態')
      const id=shared.value||'start'
      if(!entry.states.some(s=>s.id===id))sel.add(new Option('未提供此狀態',''))
      for(const frame of entry.states)sel.add(new Option(frame.label,frame.id))
      sel.value=entry.states.some(s=>s.id===id)?id:''
      const wrap=node(article,'div')
      wrap.className='pictures'
      const caption=node(article,'p')
      function paint(){
        const frame=entry.states.find(s=>s.id===sel.value)
        wrap.replaceChildren()
        if(!frame){
          caption.textContent='未提供此狀態，可以另選上方的狀態。'
          return
        }
        caption.textContent=frame.expect
        for(const [name,size] of [['desktop','1440x900'],['mobile','390x844']]){
          const img=node(wrap,'img')
          img.alt=entry.title+' · '+frame.label
          img.className=name
          img.src='previews/'+entry.id+'/'+frame.id+'/'+size+'.png'
        }
      }
      sel.onchange=paint
      paint()
      node(article,'strong','設計理由')
      node(article,'p',entry.choice)
      node(article,'strong','使用限制')
      node(article,'p',entry.avoid)
    }
  }
  shared.onchange=compare
  $('#pair').onclick=$('#compare').onclick=()=>{
    shared.value=state.value==='start'?'':state.value
    compare()
    dialog.showModal()
  }
  $('#dismiss').onclick=()=>dialog.close()
  for(const button of all('button[data-device]'))button.addEventListener('click',refresh)
  const focus=cards.find(c=>c.dataset.case===saved.get('focus'))
  if(focus&&!focus.hidden)focus.querySelector('a').focus()
}else{
  const links=all('button[data-state]')
  function select(id){
    const current=links.some(b=>b.dataset.state===id)?id:'start'
    for(const b of links){
      b.setAttribute('aria-pressed',String(b.dataset.state===current))
      $('#view-'+b.dataset.state).hidden=b.dataset.state!==current
    }
    write('state',current)
  }
  for(const button of links)button.onclick=()=>select(button.dataset.state)
  select(saved.get('state'))
  const carry=new URLSearchParams(saved.get('return')||'')
  carry.set('focus',data.id)
  $('.back').href='../index.html#'+carry
}
document.documentElement.classList.add('ready')
