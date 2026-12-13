const $ = s=>document.querySelector(s)
const seed = [
  ['活動調查','最想參加哪種活動？',['手沖咖啡','活版印刷','其他想法'],'lilac'],
  ['體驗回饋','今天的工作坊如何？',['很有收穫','還可以','希望改善'],'peach'],
  ['團隊票選','哪天方便一起午餐？',['星期三','星期五','另外找時間'],'lime']
]
const forms = seed.map(([title,question,options,theme])=>({
  title, history:[{question,options,theme,branch:true,responses:[]}]
}))
const fields = ['#question','#a','#b','#c'].map($)
const branch = $('#branch'), theme = $('#theme'), version = $('#version')
let active=0
const latest = ()=>forms[active].history.at(-1)
const key = ()=>active+'-'+(forms[active].history.length-1)
const letter = i=>'ABC'[i]+'　'
function element(tag,text) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}
function preview() {
  $('#preview').dataset.theme = theme.value
  $('#preview').replaceChildren(element('h3',fields[0].value || '問題'))
  fields.slice(1).forEach((field,i)=>$('#preview').append(element('div',letter(i)+field.value)))
  $('#hint').textContent = branch.checked ? '選 C 後會出現必填追問。' : '選完就能送出。'
  $('#warning').textContent = ''
}
function showAnswers() {
  const [i,j] = version.value.split('-').map(Number)
  const data = forms[i].history[j]
  $('#analysis').dataset.theme = data.theme
  $('#name').textContent = data.question
  const n = data.responses.length
  $('#amount').textContent = n ? '共 '+n+' 份回覆' : '目前沒有回覆。試填即可加入一筆。'
  $('#bars').replaceChildren()
  data.options.forEach((text,index)=>{
    const count = data.responses.filter(r=>r.index===index).length
    const pct = n?Math.round(100*count/n):0
    const bar=document.createElement('span')
    bar.style.width=pct+'%'
    $('#bars').append(element('p',letter(index)+text+'　'+count+' 票（'+pct+'%）'),bar)
  })
  const notes=data.responses.filter(r=>r.note).map(r=>element('li',r.note))
  $('#comments').replaceChildren(...notes)
  $('#comment-title').hidden = !notes.length
  $('#return').onclick=()=>choose(i)
}
function versions() {
  version.replaceChildren()
  forms.forEach((f,i)=>f.history.forEach((item,j)=>version.add(new Option(f.title+'　v'+(j+1),i+'-'+j))))
  version.value = key()
  showAnswers()
}
version.onchange=showAnswers
function conditional() {
  const visible = latest().branch && $('#choices input:checked')?.value==='2'
  $('#extra').hidden = !visible
  $('#comment').disabled = !visible
  $('#comment').required = visible
  $('#comment').setCustomValidity('')
}
function choose(index,selected=-1) {
  active = index
  const data=latest()
  fields.forEach((field,i)=>field.value=i===0?data.question:data.options[i-1])
  branch.checked=data.branch
  theme.value=data.theme
  preview()
  $('#edition').textContent=forms[index].title+'　／　v'+forms[index].history.length
  $('#prompt').textContent=data.question
  $('#poll').dataset.theme = data.theme
  $('#choices').replaceChildren()
  data.options.forEach((opt,i)=>{
    const label=document.createElement('label')
    const input=document.createElement('input')
    input.type='radio'
    input.name='choice'
    input.value=String(i)
    input.required=true
    input.checked=i===selected
    input.onchange=conditional
    label.append(input,'　'+letter(i)+opt)
    $('#choices').append(label)
  })
  $('#comment').value=''
  conditional()
  versions()
}
forms.forEach((form,i)=>{
  const item = document.createElement('article')
  item.dataset.theme = seed[i][3]
  item.append(element('small','0'+(i+1)+'　／　'+form.title),element('h3',seed[i][1]))
  const a=element('a','編輯這份問卷　↗')
  a.href='#build'
  a.className='line'
  a.onclick=()=>choose(i)
  item.append(a)
  $('#library').append(item)
})
for (const a of document.querySelectorAll('[data-example]')) a.onclick=()=>choose(0,Number(a.dataset.example))
$('#editor').oninput=preview
$('#editor').onsubmit=e=>{
  e.preventDefault()
  const [question,...options]=fields.map(field=>field.value.trim())
  const blank=fields.find(field=>!field.value.trim())
  const duplicate=options.findIndex((o,i)=>options.indexOf(o)!==i)
  if (blank || duplicate!==-1) {
    $('#warning').textContent=blank?'問題與選項不能只有空白。':'請讓三個選項各不相同。'
    const bad=blank || fields[duplicate+1]
    bad.focus()
    return
  }
  const old=latest()
  if (old.question!==question || old.options.some((o,i)=>o!==options[i]) || old.branch!==branch.checked) {
    forms[active].history.push({question,options,branch:branch.checked,theme:theme.value,responses:[]})
  } else old.theme=theme.value
  const saved=latest()
  const item=$('#library').children[active]
  item.dataset.theme=saved.theme
  item.querySelector('h3').textContent=saved.question
  if (active===0) {
    $('.stage .poster h3').textContent=saved.question
    for (const a of document.querySelectorAll('[data-example]')) {
      const i=Number(a.dataset.example)
      a.textContent=letter(i)+saved.options[i]
    }
  }
  choose(active)
  location.hash='fill'
}
$('#comment').oninput=conditional
$('#poll').onsubmit=e=>{
  e.preventDefault()
  const data=latest()
  const index=Number($('#choices input:checked').value)
  const comment=$('#comment')
  const note=comment.disabled?'':comment.value.trim()
  if (!comment.disabled && !note) {
    comment.setCustomValidity('請補充說明')
    comment.reportValidity()
    return
  }
  data.responses.push({index,note})
  $('#success').textContent = '謝謝，已記下一票！'
  $('#answer').textContent = data.question+'　'+data.options[index]+(note?'　／　'+note:'')
  $('#again').textContent = '再填一次'
  choose(active)
  location.hash='thanks'
}
choose(0)
