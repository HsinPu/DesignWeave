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
  show(2)
}
$('#reset').onclick=()=>{ $('form').reset(); show(0) }
