const form = document.querySelector('form')
const kind = document.querySelector('#kind')
const result = document.querySelector('#result')
const error = document.querySelector('#error')
const fields = [...form.querySelectorAll('[required]')]

function clearFeedback() {
  result.textContent = ''
  error.textContent = ''
  fields.forEach(field => {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  })
}

document.querySelectorAll('[data-kind]').forEach(link => {
  link.addEventListener('click', () => {
    kind.value = link.dataset.kind
    document.querySelector('#quote-note').textContent=''
    clearFeedback()
  })
})
form.addEventListener('input', clearFeedback)
form.addEventListener('submit', event => {
  event.preventDefault()
  clearFeedback()
  const missing = fields.find(field => !field.value.trim())
  if (missing) {
    error.textContent = '請填寫' + missing.labels[0].textContent + '。'
    missing.setAttribute('aria-invalid', 'true')
    missing.setAttribute('aria-describedby', 'error')
    missing.focus()
    return
  }
  result.textContent = '已完成模擬詢問・' + kind.selectedOptions[0].textContent + '，未寄送。'
  result.scrollIntoView({ block: 'nearest' })
})

const $ = selector=>document.querySelector(selector)
const gallery = [
  ['a','四月　／　咖啡館週花','有光的窗臺','橘色與白色的花朵伸向窗外，斜斜靠在枝條上。挑了寬口矮瓶，把視線留給來喝咖啡的人。','將花器放在明亮的散射光旁，隔天換一次水。'],
  ['b','五月　／　八人家宴','席間的小花園','用洋甘菊繞過燭臺，幾枝紅花做記號。從座位上望出去，還看得見對面的人。','入席前移開水滴多的葉片，為餐盤留出空間。'],
  ['c','六月　／　畢業花束','下一站見','用紙包起一小片黃昏。粉色、橙色和米白的花朵錯開高度，用一條麻繩輕輕收束。','到家拆開包裝，修掉一小段花腳再插水。']
]
let current=0
function show(i) {
  current=i
  const [frame,month,title,description,care]=gallery[i]
  $('#picture').className='plate '+frame
  $('#picture').setAttribute('aria-label',title+' · '+month)
  $('#month').textContent=month
  $('#title').textContent=title
  $('#description').textContent=description
  $('#care').textContent=care
  for(const button of document.querySelectorAll('[data-pick]')) button.setAttribute('aria-pressed',String(i===Number(button.dataset.pick)))
}
for(const button of document.querySelectorAll('[data-pick],[data-see]')) button.onclick=()=>show(Number(button.dataset.pick||button.dataset.see))
show(0)
const service=$('#service')
function quote() {
  const i=service.selectedIndex
  $('#unit').textContent=['週數','桌數','束數'][i]
  $('#budget').textContent='NT$ '+(Number($('#amount').value)*[1800,3600,1200][i]).toLocaleString('en-US')
}
service.onchange=$('#amount').onchange=quote
$('#quote').onclick=()=>{ service.selectedIndex=current;quote() }
$('#carry').onclick=()=>{
  kind.selectedIndex=service.selectedIndex
  $('#quote-note').textContent=$('#amount').value+[' 週',' 桌',' 束'][kind.selectedIndex]+'　·　'+$('#budget').textContent
  clearFeedback()
}
kind.addEventListener('input',()=>{ $('#quote-note').textContent='' })
quote()
