const $ = s=>document.querySelector(s)
const views=Array.from(document.querySelectorAll('.booking form,.booking section'))
for (let row=0;row<49;row++) {
  const line=document.createElementNS('http://www.w3.org/2000/svg','path')
  let d=''
  for(let x=0;x<=560;x+=4) {
    const y=184+row*4.8 + 28*Math.sin(x/73+row*.041)+11*Math.sin(x/35-row*.064)+4*Math.sin(x/13+row*.12)
    d+=(x?'L':'M')+x+' '+y.toFixed(1)
  }
  line.setAttribute('d',d+'V450H0Z')
  line.setAttribute('stroke',row<14?'#87dbda':'#579fae')
  line.setAttribute('fill','#103249')
  $('#tide').append(line)
}
function show(index) {
  views.forEach((view,i)=>view.hidden=index!==i)
  $('#step').textContent=['01 / 03　選擇票券','02 / 03　核對資料','03 / 03　完成'][index]
  if(index) views[index].querySelector('h2').focus()
  else ($('input[name=date]:checked')||$('input[name=date]')).focus()
}
$('form').onsubmit=e=>{
  e.preventDefault()
  const date=$('input[name=date]:checked:not(:disabled)')
  if(!date) return
  const ticket=$('input[name=type]:checked')
  $('#details').textContent=['潮間帶　·　海岸美術館',date.value,ticket.value+' 1 張　'+ticket.nextElementSibling.textContent].join('\n')
  show(1)
}
$('#edit').onclick=()=>show(0)
$('#confirm').onclick=()=>{
  $('#summary').textContent=$('#details').textContent
  $('#pass').textContent=$('#summary').textContent+'\n展間 A · 模擬票券，入場時間 60 分鐘'
  $('#reserve').textContent='重新選擇場次　↗'
  show(2)
}
$('#reset').onclick=()=>{ $('form').reset(); show(0) }

const pieces=[
  ['沙洲','丁海　／　絹印，2025','潮退到最遠處，沙洲像一個逗點。深色和淺色的邊緣對不齊，那是兩次不同時間的海。','#103249','#ff7149','#85d6ce'],
  ['漂流','田青　／　數位版畫，2026','藝術家沿著河口收集漂流木。三十七條線分別代表木頭擱淺的時間，最密集的地方剛好是轉彎處。','#eb6e49','#f8e3a7','#172f46'],
  ['回聲','葉若　／　聲音裝置，2026','關掉視線，只聽一分鐘。兩組相隔四秒的潮聲在暗房重疊，偶爾浮出一聲海鳥的叫聲。','#204c58','#f8ebcf','#d9b171']
]
const selected=new Set()
let active=0
function art(i) {
  const [name,,,paper,sun,ink]=pieces[i]
  const lines=Array.from({length:37},(_,n)=>{
    const y=124+4*n
    return '<path d="M-2 '+y+' Q92 '+(y-88+Math.sin(n*.2+i)*58)+' 184 '+y+' T368 '+(y-20)+'" stroke="'+ink+'" fill="none" stroke-width="1.8"/>'
  }).join('')
  return '<svg viewBox="0 0 360 266" role="img" aria-label="'+name+'，海平面與交疊的潮線"><rect fill="'+paper+'" width="360" height="266"/><circle cx="'+(90+i*82)+'" cy="'+(104-i*15)+'" r="'+(60-i*10)+'" fill="'+sun+'"/>'+lines+'</svg>'
}
function choose(i) {
  active=i
  $('#piece').innerHTML=art(i)
  $('#artist').textContent=pieces[i][1]
  $('#work').textContent=pieces[i][0]
  $('#notes').textContent=pieces[i][2]
  for (const button of document.querySelectorAll('[data-piece]')) button.setAttribute('aria-pressed',String(Number(button.dataset.piece)===i))
  $('#save').textContent=selected.has(i)?'已加入 · 移除':'加入參觀清單'
  $('#save').setAttribute('aria-pressed',String(selected.has(i)))
  $('#saved').textContent=selected.size?[...selected].sort().map(n=>'0'+(n+1)+' '+pieces[n][0]).join('　→　'):'未選擇作品'
}
$('.prints').innerHTML=pieces.map(([name],i)=>'<a href="#guide" data-jump="'+i+'">'+art(i)+'0'+(i+1)+'　'+name+'　↗</a>').join('')
for (const link of document.querySelectorAll('[data-piece],[data-jump]')) link.onclick=()=>choose(Number(link.dataset.piece??link.dataset.jump))
$('#save').onclick=()=>{
  if (selected.has(active)) selected.delete(active)
  else selected.add(active)
  choose(active)
}
$('#reserve').onclick=()=>{ if (!views[2].hidden) { $('form').reset();show(0) } }
choose(0)
