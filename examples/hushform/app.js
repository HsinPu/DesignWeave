const $ = s => document.querySelector(s)
const models = [
  {id:'solo',name:'Solo',people:1,size:'108 × 110 × 220',price:88000,tone:'紅陶',use:'私人電話和短時間視訊。靠牆的小桌剛好放下一台筆電。'},
  {id:'duo',name:'Duo',people:2,size:'192 × 135 × 220',price:138000,tone:'鼠尾草',use:'面對面談一件事。兩張椅子和一張共用桌，留出攤開文件的空間。'},
  {id:'team',name:'Team',people:4,size:'238 × 182 × 220',price:198000,tone:'燕麥',use:'為四人討論準備的長椅與寬桌，方便把樣品擺在桌面中央。'}
]
const money = value => 'NT$ '+value.toLocaleString('en-US')
const counts = [0,0,0]
models.forEach((m,i) => {
  const cover = '<div role="img" aria-label="'+m.tone+'色 '+m.name+' 辦公艙" class="plate '+'abc'[i]+'"></div>'
  const intro = '<a href="#'+m.id+'">'+cover+'<h3>0'+(i+1)+'　'+m.name+'　↗</h3>'+m.people+' 人　／　'+m.tone+'</a>'
  const specs = '<dl><dt>寬 × 深 × 高</dt><dd>'+m.size+'</dd><dt>單價</dt><dd>'+money(m.price)+'</dd></dl>'
  const add = '<button data-add="'+i+'" class="buy">加入詢價單 ＋</button>'
  $('#collection').insertAdjacentHTML('beforeend',intro)
  $('#models').insertAdjacentHTML('beforeend','<article>'+intro+'<p>'+money(m.price)+'</p></article>')
  $('#specs').insertAdjacentHTML('beforeend','<article>'+intro+specs+add+'</article>')
  $('#detail').insertAdjacentHTML('beforeend','<section data-page="'+m.id+'" hidden class="wrap" data-title="'+m.name+'"><a class="serial" href="#range">←　全系列</a>'+
    '<h2>'+m.name+'　/　'+m.people+' 人艙</h2><div class="profile">'+cover+'<div><h3>'+m.tone+'</h3><p>'+m.use+'</p>'+specs+
    '<p class="hint">尺寸單位為公分，含桌椅與基本組裝。</p>'+add+'<a class="line" href="#compare">比較三款規格</a>　<a class="line" href="#quote">前往詢價單</a></div></div></section>')
  const options = Array.from({length:9},(_,j)=>'<option value="'+(j+1)+'">'+(j+1)+' 台</option>').join('')
  $('#lines').insertAdjacentHTML('beforeend','<div class="row" id="line-'+i+'"><b>'+m.name+'　/　'+m.tone+'</b>'+
    '<label>數量 <select data-count="'+i+'" aria-label="'+m.name+' 數量">'+options+'</select></label><span></span><button class="no-print" data-remove="'+i+'">移除 '+m.name+'</button></div>')
})
$('#seats').onchange = e => {
  models.forEach((m,i)=>$('#models').children[i].hidden = m.people < Number(e.target.value))
}
$('#lines').insertAdjacentHTML('beforeend','<p id="empty">詢價單是空的。先到全系列選擇適合的艙型。</p>')
const move = $('#move')
function price() {
  const qty = counts.reduce((sum,n)=>sum+n,0)
  $('#badge').textContent = qty
  $('#empty').hidden = qty > 0
  $('#costs').hidden = !qty
  if (!qty) move.checked = false
  let total = move.checked ? 6000 : 0
  models.forEach((m,i) => {
    const n = counts[i]
    const line = $('#line-'+i)
    line.hidden = !n
    line.querySelector('select').value = String(n)
    line.querySelector('span').textContent = money(n*m.price)
    total += n*m.price
    for (const button of document.querySelectorAll('[data-add="'+i+'"]')) {
      button.disabled = n >= 9
      button.textContent = n === 9 ? '已達上限 9 台' : n ? '再加一台（已選 '+n+'）' : '加入詢價單 ＋'
    }
  })
  $('#service-note').textContent = '共 '+qty+' 台　'+(move.checked?'含移位 NT$ 6,000':'基本組裝')
  $('#due').textContent = money(total)
}
for (const button of document.querySelectorAll('[data-add]')) button.onclick = () => {
  const key = button.dataset.add
  if (counts[key]<9) counts[key]++
  price()
}
for (const select of document.querySelectorAll('[data-count]')) select.onchange = () => {
  counts[select.dataset.count] = Number(select.value)
  price()
}
for (const button of document.querySelectorAll('[data-remove]')) button.onclick = () => {
  counts[button.dataset.remove] = 0
  price()
  const next = $('#lines .row:not([hidden]) select') || $('.lean[data-page=quote] .line')
  next.focus()
}
move.onchange = price
price()
