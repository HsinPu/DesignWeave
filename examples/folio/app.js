const $=s=>document.querySelector(s)
const works=[
  ['潮汐之前','橙紅日輪從遠岬升起，白色潮線交疊在墨綠海面。','天還沒亮就抵達港口。我用重複的弧線記錄風向，只在最遠的岬角留一點安靜的橙色。'],
  ['風過稜線','赭色山稜與深色松林在午後的米黃天光下交疊。','這段山路沒有明顯的終點。我把每一次轉彎刻成一片岩層，讓稜線承接最後的光。'],
  ['夜渡','月亮映在深藍水面，一艘小船穿過兩岸。','回程渡輪只剩引擎聲。把兩岸壓成深色的剪影，在水面留出一條可以回家的路。']
]
const palettes=[
  ['#e5d7b4','#ce4928','#809d90','#306c65','#123f3c','#f2dbac'],
  ['#efcd87','#f9e6b2','#da6637','#9d3d28','#462f2c','#f5be67'],
  ['#244257','#f6dda8','#415d75','#367482','#112f41','#94c7ba']
]
const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>'
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function woodcut(index){
  const [paper,sun,far,mid,near,line]=palettes[index]
  const grain=repeat(170,i=>'<path d="M'+((i*151)%500)+' '+((i*283)%540)+'h'+(2+i%9)+'" stroke="'+near+'" stroke-width=".65" opacity=".16"/>')
  let image='<rect width="500" height="540" fill="'+paper+'"/><circle cx="'+[310,180,328][index]+'" cy="144" r="'+[82,99,64][index]+'" fill="'+sun+'"/>'
  if(index===1){
    image+=path('M0 244 92 165 167 197 308 72 382 144 500 104V540H0Z',far)
    image+=path('M0 200 83 257 162 292 326 196 381 224 500 144V540H0Z',mid)
    image+=repeat(25,i=>'<path d="M0 '+(206+i*9)+'l162 92 164 -96 55 28 119 -80" fill="none" stroke="'+line+'" opacity=".5"/>')
    image+=path('M0 322 218 427 500 263V540H0Z',near)
    image+=repeat(39,i=>{
      const x=i*14,y=458-Math.abs(210-x)*.52,h=35+(i*37)%90
      return path('M'+x+' '+(y-h)+'l-17 '+h+'h34Z',near)
    })
  }else{
    image+=path('M0 157L68 175 130 211 236 226 347 205 500 245V346H0Z',far)
    image+=path('M0 267H500V540H0Z',mid)
    image+=repeat(40,i=>'<path d="M0 '+(270+i*7)+'q64 -12 126 0t125 0t125 0t125 0" fill="none" stroke="'+line+'" stroke-width="'+(1+i%3*.35)+'"/>')
    image+=path('M0 174Q84 204 118 249L252 285H0ZM500 164 441 197 415 247 349 268H500Z',near)
    if(index===2)image+=path('M209 341h108l-14 13h-78Zm48-6v-55l30 55Z',near)
    image+=path('M0 347 80 382 168 467 298 540H0ZM500 415 423 438 401 497 339 540H500Z',near)
    image+=repeat(3,i=>'<path d="M'+(86+i*41)+' '+(103+Math.sin(i*2)*23)+'q10 -4 19 5q8 -12 19 -10" stroke="'+(index===2?line:near)+'" fill="none" stroke-width="2.3"/>')
  }
  return '<svg role="img" aria-label="'+works[index][1]+'" viewBox="0 0 500 540" preserveAspectRatio="xMidYMid slice">'+image+grain+'</svg>'
}
let current=0
const dialog=$('dialog')
const missing=new URLSearchParams(location.search).has('missing')
function frame(i){
  return missing&&i===0?'<span class="fallback">圖像暫缺 · '+works[i][1]+'</span>':woodcut(i)
}
function show(i){
  current=i
  $('#counter').textContent='0'+(i+1)+' / 03'
  $('#title').textContent=works[i][0]
  $('#large').innerHTML=frame(i)
  $('#text').textContent=works[i][2]
}
document.querySelectorAll('[data-work]').forEach((button,i)=>{
  button.querySelector('.print').innerHTML=frame(i)
  button.onclick=()=>{show(i);dialog.showModal()}
})
$('#close').onclick=()=>dialog.close()
$('#next').onclick=()=>show((current+1)%works.length)

$('#process').innerHTML=frame(1)
const art=$('#art')
function update() {
  $('#proof').innerHTML=frame(art.selectedIndex)
  $('#caption').textContent=works[art.selectedIndex][2]
  $('#price').textContent=$('#format').selectedIndex?'NT$ 2,400':'NT$ 1,200'
}
art.onchange=$('#format').onchange=update
update()
$('#see-print').onclick=()=>{art.selectedIndex=current;update();dialog.close()}
const form=$('form')
const draft=$('#description')
const resetPreview=()=>{ $('#sheet').hidden=true;draft.setCustomValidity('') }
form.oninput=resetPreview
$('#choose').onclick=()=>{
  $('#type').selectedIndex=2
  $('#reference').textContent=[art.value,$('#format').value,$('#price').textContent].join('　·　')
  resetPreview()
}
$('#type').onchange=()=>{ $('#reference').textContent='' }
form.onsubmit=e=>{
  e.preventDefault()
  if (!draft.value.trim()) {
    draft.setCustomValidity('請填寫委託摘要。')
    draft.reportValidity()
    return
  }
  $('#draft').textContent=[$('#type').value,$('#reference').textContent,draft.value.trim()].filter(Boolean).join('\n')
  $('#sheet').hidden=false
  $('#sheet button').focus()
}
