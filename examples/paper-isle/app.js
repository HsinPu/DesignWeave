const $ = selector => document.querySelector(selector)
const books = [
  {id:'ferry', frame:'a', name:'末班船的郵差', author:'林夏', type:'海洋小說', alt:'一盞粉紅月亮下的黃色渡輪',
    lead:'郵袋裡有一封沒有門牌的信，收信人叫做「今天不想回家的人」。',
    pages:[
      '船長說，月亮出來以前就會靠岸。我坐在甲板上，膝頭放著今天最後一封信。信封是藍的，封口黏著一小片乾掉的海藻。收件人的地址只有三個字，末班船。',
      '船上有一個拎著菜籃的婆婆、一個鼓手，還有我。我問婆婆，她說家裡的湯還在爐上。鼓手搖了搖頭，從口袋裡拿出一張畫著三個牽手小人的紙。',
      '輪船進港的時候，我才想起今天是搬家第一天。我在新房間的紙箱上拆開那封信，裡面是一張舊家的鑰匙拓印。背面寫著，路還認得你。'
    ]},
  {id:'cat', frame:'b', name:'貓的早餐時間', author:'禾安', type:'生活散文', alt:'薑黃色的貓坐在灑滿陽光的窗前',
    lead:'一隻貓如何用每天早上的五分鐘，重新安排一個家的時鐘。',
    pages:[
      '牠總在水壺響的前一刻跳上窗臺。第一天，我以為是巧合。第二天，我故意晚了十分鐘才開火，牠也晚了十分鐘才出現。',
      '後來我發現，牠等的不是聲音，是光。水壺的圓肚子會把窗外的晨光折成一小塊亮斑，正好落在牠最喜歡的那塊花磚上。',
      '入冬後，光斑挪到了桌面。於是我們挪開果盤，換了一張淺色的桌布。每天早餐，窗邊便多了一位安靜的客人。'
    ]},
  {id:'bike', frame:'c', name:'巷口以南', author:'江早', type:'單車旅行', alt:'粉紅色腳踏車停在橘紅牆前，車籃裝滿白花',
    lead:'一場沒有里程目標的旅行，一條只在午後出現的路。',
    pages:[
      '腳踏車的鈴壞了，每次轉彎才響一下。從旅店出發，我聽見三聲叮，遇見兩隻狗，經過一家剛出爐的麵包店。',
      '午後的巷子很窄。一面紅牆替我擋了太陽，牆上的花垂得很低。賣花的人看見空車籃，問我要不要順路送一束到南邊。',
      '我騎到路的盡頭，發現那間花店就在旅店正後方。收花的人教我一條回去的近路，只有一個轉彎，一聲很輕的叮。'
    ]}
]
const art = book => '<span class="plate '+book.frame+'" role="img" aria-label="'+book.alt+'"></span>'
const cover = book => '<div class="jacket">'+art(book)+'<span class="band">'+book.name+'</span></div>'
const cards = books.map(book=>'<a href="#'+book.id+'">'+cover(book)+'<h3>'+book.name+'　↗</h3><span>'+book.author+'　／　'+book.type+'</span></a>').join('')
$('#picks').innerHTML=cards
$('#collection').innerHTML=cards
const input=$('#keyword')
function search() {
  const keyword=input.value.trim()
  let matches=0
  books.forEach((book,i)=>{
    const match=[book.name,book.author,book.type].some(label=>label.includes(keyword))
    $('#collection').children[i].hidden=!match
    if (match) matches++
  })
  $('#result').textContent=matches ? '共 '+matches+' 本書' : '沒找到，試試「貓」或清除搜尋。'
}
input.oninput=search
$('#clear').onclick=()=>{ input.value='';search();input.focus() }
search()

const shelf = new Set()
const storageKey='designweave.paper-isle.v1'
function storageNotice() {
  $('#persistence').textContent='瀏覽器未提供儲存空間，書架只保留到重新整理。'
}
try {
  const saved=JSON.parse(localStorage.getItem(storageKey)||'{}')
  for (const book of books) {
    const index=saved?.[book.id]
    if (Number.isInteger(index) && index>=0 && index<book.pages.length) {
      shelf.add(book.id)
      book.page=index
    }
  }
} catch { storageNotice() }
function save() {
  const saved=Object.fromEntries(books.filter(b=>shelf.has(b.id)).map(b=>[b.id,b.page]))
  try { localStorage.setItem(storageKey,JSON.stringify(saved)) } catch { storageNotice() }
  renderShelf()
}
function renderShelf() {
  $('#count').textContent=shelf.size
  $('#message').textContent=shelf.size ? '收藏了 '+shelf.size+' 本書。打開就能繼續讀。' : '書架上還沒有書。從本月選書挑一本吧。'
  $('#bookmarks').replaceChildren()
  for (const book of books) {
    const saved=shelf.has(book.id)
    const button=$('[data-save="'+book.id+'"]')
    button.textContent=saved?'✓ 已收藏 · 移除':'＋ 收藏到書架'
    button.setAttribute('aria-pressed',String(saved))
    if (!saved) continue
    const row=document.createElement('div')
    row.className='bookmark'
    row.innerHTML=art(book)+'<a href="#'+book.id+'">'+book.name+'<br>接續第 '+(book.page+1)+' 頁　→</a><button>移除</button>'
    row.querySelector('button').onclick=()=>{
      shelf.delete(book.id)
      save()
      ;($('#bookmarks button') || $('[data-page=shelf] .go')).focus()
    }
    $('#bookmarks').append(row)
  }
}
for (const book of books) {
  book.page ??= 0
  const section=document.createElement('section')
  section.className='wrap inside'
  section.dataset.page=book.id
  section.dataset.title=book.name
  section.hidden=true
  section.innerHTML='<div class="book">'+cover(book)+'<div><span class="edition">'+book.author+'　/　'+book.type+'</span>'+
    '<h2>'+book.name+'</h2><p>'+book.lead+'</p><button data-save="'+book.id+'"></button> <a class="link" href="#shelf">我的書架　→</a></div></div>'+
    '<div class="reader"><small>原創短篇　/　全文試讀</small><p aria-live="polite"></p>'+
    '<div class="turns"><button class="prev">← 上頁</button><b></b><button class="next">下頁 →</button></div></div>'+
    '<a class="link" href="#books">← 本月選書</a>'
  $('#stories').append(section)
  const prev=section.querySelector('.prev')
  const next=section.querySelector('.next')
  function turn(delta) {
    book.page+=delta
    section.querySelector('.reader p').textContent=book.pages[book.page]
    section.querySelector('.turns b').textContent=(book.page+1)+' / '+book.pages.length
    prev.disabled=book.page===0
    next.disabled=book.page===book.pages.length-1
    if (delta && (next.disabled || prev.disabled)) (next.disabled?prev:next).focus({preventScroll:true})
    if (delta && shelf.has(book.id)) save()
  }
  prev.onclick=()=>turn(-1)
  next.onclick=()=>turn(1)
  section.querySelector('[data-save]').onclick=()=>{
    if (shelf.has(book.id)) shelf.delete(book.id)
    else shelf.add(book.id)
    save()
  }
  turn(0)
}
renderShelf()

const eventForm=$('#event')
eventForm.onsubmit=e=>{
  e.preventDefault()
  $('#booking').textContent='已模擬報名　'+eventForm.elements.slot.value
  eventForm.hidden=true
  $('#pass').hidden=false
  $('#cancel').focus()
}
$('#cancel').onclick=()=>{
  $('#pass').hidden=true
  eventForm.hidden=false
  eventForm.querySelector(':checked').focus()
}
