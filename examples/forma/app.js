const $ = s => document.querySelector(s)
const projects = [
  {id:'house', name:'海光宅', title:'House by the Sea', category:'住宅', specs:'苗栗　/　76 坪　/　2026', frame:'a',
    alt:'海景庭院的松樹和直條木格柵', material:'杉木清水模、橡木、洗石子', note:'留一扇看風的窗。', story:'屋主希望從每個房間看海，卻也想避開午後的西曬。我們把上層樓板向外延伸兩公尺，在客廳前留出細長的陰影。海風穿過木格柵，廊下的老松成了院裡的日晷。'},
  {id:'library', name:'樹下閱覽室', title:'Reading Grove', category:'公共空間', specs:'台中　/　98 坪　/　2025', frame:'b',
    alt:'樹影與木質階梯組成的閱覽空間', material:'白橡木、清玻璃、水磨石', note:'一棵樹，兩種閱讀的高度。', story:'老樹沿著街角長進基地。我們讓出一整面牆給它，再以階梯書架圍出兩層安靜的座席。底下的孩子伸手就能拿書，頂層的讀者抬頭就能看見樹冠。'},
  {id:'roastery', name:'磚弧烘焙所', title:'Brick & Bean', category:'商業空間', specs:'彰化　/　28 坪　/　2023', frame:'c',
    alt:'街角咖啡店的圓形開窗和紅磚牆', material:'紅磚、黑鐵、胡桃木', note:'把街道留在圓窗裡。', story:'細長的街屋只能從前方採光。圓弧磚牆往內退了一步，為騎樓添了一處停步的位置。店內的烘豆機隔著圓窗，成為巷子裡緩緩轉動的風景。'}
]
const image = p => '<div class="plate '+p.frame+'" role="img" aria-label="'+p.alt+'"></div>'
$('#list').innerHTML = projects.map((p,i)=>'<a class="listing" href="#'+p.id+'"><small>0'+(i+1)+'</small>'+image(p)+'<strong>'+p.name+'</strong><span>'+p.specs+'　↗</span></a>').join('')
$('#project').innerHTML = projects.map((p,i)=>'<article data-page="'+p.id+'" class="inside" data-title="'+p.name+'" hidden>'+
  '<small>0'+(i+1)+' / '+p.title+'</small><h2>'+p.name+'</h2><div class="pair">'+image(p)+'<div><h3>'+p.note+'</h3><p>'+p.story+'</p>'+
  '<dl><dt>類別</dt><dd>'+p.category+'</dd><dt>規模</dt><dd>'+p.specs+'</dd><dt>材料</dt><dd>'+p.material+'</dd></dl>'+
  '<a class="more" href="#brief" data-brief="'+i+'">以這件作品洽談　↗</a></div></div>'+
  '<a class="cta" href="#'+projects[(i+1)%projects.length].id+'">下一件作品 <span>'+projects[(i+1)%projects.length].name+'　→</span></a>'+
  '<a class="more" href="#works">← 所有作品</a></article>').join('')

let current = 0
function rotate(delta) {
  current = (current+delta+projects.length)%projects.length
  const project = projects[current]
  $('#open-project img').hidden = current!==0
  const frame=$('#open-project .plate')
  frame.hidden = current===0
  frame.className='plate '+project.frame
  frame.setAttribute('aria-label',project.alt)
  $('#number').textContent='0'+(current+1)+' — 03'
  $('#featured').textContent=project.name+'　'+project.title+'　↗'
  $('#featured').href=$('#open-project').href='#'+project.id
}
$('#next').onclick=()=>rotate(1)
$('#prev').onclick=()=>rotate(-1)
$('#featured').setAttribute('aria-live','polite')

const filters=[...document.querySelectorAll('[data-filter]')]
for (const button of filters) {
  button.setAttribute('aria-pressed',String(button.dataset.filter==='all'))
  button.onclick=()=>{
    for (const item of filters) item.setAttribute('aria-pressed',String(button===item))
    const type=button.dataset.filter
    projects.forEach((p,i)=>{ $('#list').children[i].hidden=type!=='all' && p.id!==type })
  }
}

const ref=$('#ref')
function update() {
  const project=projects[ref.selectedIndex]
  $('#inspiration').className='plate '+project.frame
  $('#inspiration').setAttribute('aria-label',project.alt)
}
ref.onchange=update
update()
for (const link of document.querySelectorAll('[data-brief]')) {
  link.onclick=()=>{
    ref.selectedIndex=$('#kind').selectedIndex=Number(link.dataset.brief)
    update()
  }
}
$('form').onsubmit = e => {
  e.preventDefault()
  const area=$('#area')
  const note=$('#request')
  const field=!area.validity.valid ? area : !note.value.trim() ? note : null
  $('#hint').textContent=field===area ? '請填寫 1 至 9999 坪，最多一位小數。' : field ? '請留下至少一項空間需求。' : ''
  for (const control of [area,note]) control.setAttribute('aria-invalid',String(control===field))
  if (field) return field.focus()
  $('#inspired').textContent=projects[ref.selectedIndex].name
  $('#scope').textContent=$('#kind').value+'　/　'+area.valueAsNumber+' 坪'
  $('#idea').textContent=note.value.trim()
  $('#sheet').hidden=false
  $('#empty').hidden=true
  location.hash='summary'
}
