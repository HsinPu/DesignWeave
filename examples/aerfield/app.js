const $ = s => document.querySelector(s)
const fields = [
  {id:'sea',name:'澄海離岸風場',type:'wind',zone:'西部外海',mw:96,cover:'a',alt:'離岸風機與海霧',detail:'漁船出港後，會先從海平面看見機艙。這座風場的服務船與港區小船共用岸邊補給站。'},
  {id:'hill',name:'青丘陸域風場',type:'wind',zone:'西北丘陵',mw:48,cover:'b',alt:'綠色丘陵上的風車',detail:'在牧草地與海岸交界，白色葉片沿著山稜排列。山腳的展示站整理了十餘年的風向變化。'},
  {id:'sun',name:'南野光電站',type:'solar',zone:'南部平原',mw:24,cover:'c',alt:'陽光下的太陽能板',detail:'光電板之間留出草溝，跟著田地原有的紋理走。每個月的發電紀錄與雨量一起放進在地觀察報告。'}
]
for (const site of fields) {
  const image = '<div class="plate '+site.cover+'" role="img" aria-label="'+site.alt+'"></div>'
  const label = site.zone+'　/　'+site.mw+' MW'
  $('#sites').insertAdjacentHTML('beforeend','<a data-kind="'+site.type+'" href="#'+site.id+'">'+image+'<h3>'+site.name+' ↗</h3><small>'+label+'</small></a>')
  $('#profiles').insertAdjacentHTML('beforeend','<section hidden class="wrap" data-page="'+site.id+'" data-title="'+site.name+'">'+
    '<a class="tag" href="#projects">返回場址列表</a><h2>'+site.name+'</h2><div class="split">'+image+
    '<div><h3>'+label+'</h3><p>'+site.detail+'</p><a href="#estimate" class="more" data-source="'+site.id+'">以此場址試算　→</a></div></div></section>')
  $('#mix').add(new Option(site.name,site.id))
}
const types = document.querySelectorAll('[data-type]')
for (const type of types) type.onclick = () => {
  for (const button of types) button.setAttribute('aria-pressed', String(button === type))
  for (const link of $('#sites').children) link.hidden = type.dataset.type !== 'all' && link.dataset.kind !== type.dataset.type
}
const usage = $('#usage'), target = $('#target'), mix = $('#mix')
const number = n => n.toLocaleString('en-US')
function update() {
  const goal = Math.round(usage.valueAsNumber * Number(target.value) / 100)
  const fraction = {blend:0.6, sea:1, hill:1, sun:0}[mix.value]
  const wind = Math.round(goal * fraction)
  const valid = usage.validity.valid
  $('#ratio').textContent = target.value+'%'
  $('.ring').style.setProperty('--amount', valid ? target.value+'%' : '0%')
  $('#kwh').textContent = valid ? number(goal) : '—'
  $('#share').textContent = valid ? '風力 '+number(wind)+' 度　光電 '+number(goal-wind)+' 度' : '請填入 1 到 999,999,999 間的整數。'
}
$('#calc').oninput = update
update()
for (const link of document.querySelectorAll('[data-source],#combo')) link.onclick = () => {
  mix.value = link.dataset.source || 'blend'
  update()
}
let saved
$('#calc').onsubmit = event => {
  event.preventDefault()
  update()
  saved = [usage.value, target.value, mix.value]
  $('#source').textContent = mix.selectedOptions[0].text
  $('#result').textContent = '每年用電 '+number(usage.valueAsNumber)+' 度，目標 '+target.value+'%，共 '+$('#kwh').textContent+' 度。'
  $('#energy').textContent = $('#share').textContent
  $('#empty').hidden = true
  $('#brief').hidden = $('[data-print]').hidden = false
  $('#edit').textContent = '修改這份提案'
  location.hash = 'plan'
}
$('#edit').onclick = () => {
  if (!saved) return
  ;[usage.value, target.value, mix.value] = saved
  update()
}
