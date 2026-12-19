(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const el = (tag, text, cls = '') => {
    const e = document.createElement(tag)
    e.textContent = text
    e.className = cls
    return e
  }
  const control = (text, cls, fn, pressed) => {
    const b = el('button', text, cls)
    b.onclick = fn
    if (pressed !== undefined) b.setAttribute('aria-pressed', pressed)
    return b
  }
  const rooms = ['A 日光棚', 'B 白棚', 'C 錄音室']
  const days = [...'一二三四五']
  const dates = [14,15,16,17,18,21,22,23,24,25]
  const hours = Array.from({length:9}, (_,i) => i+9)
  const clock = value => String(value).padStart(2,'0') + ':00'
  const when = b => clock(b.time) + '–' + clock(b.time + b.length)
  const describe = b => '12/' + b.date + '　' + when(b) + '　' + rooms[b.room] + '　' + b.name
  const overlaps = (a,b) => a.date === b.date && a.time < b.time + b.length && a.time + a.length > b.time
  const different = (a,b) => !b || describe(a) !== describe(b)
  let bookings = [
    [14,9,2,0,'冬季型錄'], [14,12,3,1,'品牌形象照'], [14,16,2,2,'廣告配音'],
    [15,10,3,2,'訪談錄製'], [15,14,2,0,'山茶特寫'],
    [16,9,2,1,'商品棚拍'], [16,11,3,0,'人像專訪'], [16,15,2,2,'節目後製'],
    [17,10,2,0,'自然光試鏡'], [17,13,3,1,'家具系列'],
    [18,9,3,2,'有聲書錄製'], [18,13,2,0,'甜點攝影'], [18,15,3,1,'新品發表'],
    [21,10,3,0,'人物肖像'], [22,14,2,1,'商品補拍'], [24,9,3,2,'片頭音樂']
  ].map(([date,time,length,room,name],id) => ({id,date,time,length,room,name}))
  let live = bookings.slice()
  let uid = bookings.length, version = 1, day = 14, filter = -1, editing = null
  const changes = () => [
    ...bookings.filter(b => different(b,live.find(x=>x.id===b.id))),
    ...live.filter(b => !bookings.some(x=>x.id===b.id))
  ]
  function choose(date) {
    day = date
    draw()
  }
  function draw() {
    const first = day < 21 ? 14 : 21
    $('week').textContent = '12 月 ' + first + ' – ' + (first+4) + ' 日'
    $('prev').disabled = first === 14
    $('next').disabled = first === 21
    $('review').textContent = '核對變更 (' + changes().length + ')'
    $('month').replaceChildren(...[...'一二三四五六日'].map(d=>el('b',d)), el('span',''))
    for (let date=1; date<=31; date++) {
      $('month').append(dates.includes(date)
        ? control(date, date>=first && date<first+5 ? 'on' : '', ()=>choose(date), date===day)
        : el('span',date))
    }
    $('rooms').replaceChildren(...['全部',...rooms].map((label,i)=>{
      const b = control(label, 'r'+(i-1), () => {
        filter = i-1
        draw()
        $('rooms').children[i].focus({preventScroll:true})
      }, filter===i-1)
      b.prepend(el('i',''))
      return b
    }))
    const visible = bookings.filter(b => (filter < 0 || b.room===filter) && b.date>=first && b.date<first+5)
    $('count').textContent = '本週 ' + visible.length + ' 筆'
    $('days').replaceChildren()
    $('events').replaceChildren()
    days.forEach((weekday,i)=>{
      const date = first+i
      const label = control('週'+weekday,'',()=>{
        choose(date)
        $('days').children[i].focus({preventScroll:true})
      },date===day)
      label.append(el('b',date))
      $('days').append(label)
      const column = el('div','','column' + (day===date?' active':''))
      const list = visible.filter(b=>b.date===date).sort((a,b)=>a.time-b.time || a.room-b.room)
      for (const h of hours) {
        const busy = list.some(b => b.time<=h && h<b.time+b.length)
        const slot = busy ? el('div','','slot') : control('','slot',()=>open(null,date,h))
        if (!busy) slot.setAttribute('aria-label','預約 12/'+date+' '+clock(h))
        column.append(slot)
      }
      // Overlapping chains need the same lane widths even when the first
      // and last events do not intersect. Touching endpoints start a new group.
      const groups = []
      for (const item of list) {
        if (!groups.length || item.time>=groups.at(-1).end) groups.push({end:0, rooms:new Set(), items:[]})
        const group = groups.at(-1)
        group.end = Math.max(group.end, item.time+item.length)
        group.rooms.add(item.room)
        group.items.push(item)
      }
      for (const group of groups) {
        const lanes = [...group.rooms].sort()
        for (const item of group.items) {
          const draft = different(item,live.find(b=>b.id===item.id))
          const event = control('', 'event r'+item.room+(draft?' draft':'')+(item.length===1?' short':''),()=>item.recurring ? location.hash='workbench' : open(item))
          const cols = lanes.length
          const s = event.style
          s.setProperty('--at', item.time-9)
          s.setProperty('--n', item.length)
          s.setProperty('--span',100/cols+'%')
          s.setProperty('--start',lanes.indexOf(item.room)*100/cols+'%')
          event.title = (draft?'草稿　':'')+describe(item)
          event.setAttribute('aria-label',event.title)
          event.append(el('time',when(item)),el('strong',item.name),el('small',(draft?'草稿 · ':'') + rooms[item.room]))
          event.append(el('b',rooms[item.room][0],'compact'))
          column.append(event)
        }
      }
      $('events').append(column)
    })
    $('hint').textContent = '點選預約可改期，點選空白時段可新增。虛線代表未發布的變更。'
  }
  $('prev').onclick = ()=>choose(day-7)
  $('next').onclick = ()=>choose(day+7)
  $('hours').append(...hours.map(h=>el('time',clock(h))))
  $('room').append(...rooms.map((name,i)=>new Option(name,i)))
  $('date').append(...dates.map((d,i)=>new Option('12/'+d+'（週'+days[i%5]+'）',d)))
  $('time').append(...hours.map(h=>new Option(clock(h),h)))
  $('length').append(...hours.map((_,i)=>new Option(i+1+' 小時',i+1)))
  function prepare(item, date=day, time) {
    // For a new booking, propose the first unoccupied hour for the chosen room.
    const room = item?.room ?? Math.max(0,filter)
    time ??= hours.find(h => !bookings.some(b=>b.room===room && overlaps(b,{date,time:h,length:1}))) ?? 9
    editing = item?.id ?? null
    $('editTitle').textContent = item ? '修改預約' : '新增預約'
    $('cancel').hidden = !item
    $('name').value = item?.name ?? ''
    $('room').value = room
    $('date').value = item?.date ?? date
    $('time').value = item?.time ?? time
    $('length').value = item?.length ?? 1
    validate()
  }
  function open(...args) {
    prepare(...args)
    location.hash = 'edit'
  }
  $('new').onclick = () => prepare(null)
  document.querySelector('nav [href="#edit"]').onclick = () => prepare(null)
  function validate() {
    const b = {name:$('name').value.trim(), id:editing}
    for (const key of ['room','date','time','length']) b[key] = Number($(key).value)
    const hit = bookings.find(x => x.id!==editing && x.room===b.room && overlaps(x,b))
    const message = b.time+b.length>18 ? '預約須在 18:00 前結束。' : hit ? '時段衝突　'+hit.name+' 已預約 '+when(hit)+'。' : ''
    $('availability').textContent = message || '可以預約　' + rooms[b.room]+'　'+when(b)
    $('availability').classList.toggle('bad',!!message)
    $('booking').querySelector('[type=submit]').disabled = !!message || !b.name
    return message || !b.name ? null : b
  }
  $('booking').oninput = validate
  $('booking').onsubmit = e=>{
    e.preventDefault()
    const item = validate()
    if (!item) return
    if (editing===null) bookings.push({...item,id:uid++})
    else bookings = bookings.map(b=>b.id===editing ? item : b)
    day = item.date
    if (filter>=0) filter = item.room
    location.hash = 'home'
  }
  $('cancel').onclick = ()=>{
    day = bookings.find(b=>b.id===editing).date
    bookings = bookings.filter(b=>b.id!==editing)
    location.hash = 'review'
  }
  function review() {
    const diff = changes()
    $('diff').textContent = diff.length+' 筆待發布'
    $('publish').disabled = $('restore').disabled = !diff.length
    $('changes').replaceChildren(...diff.map(item=>{
      const old = live.find(b=>b.id===item.id)
      const next = bookings.find(b=>b.id===item.id)
      const article = el('article','')
      article.append(el('strong',!old?'新增':!next?'取消':'修改'))
      if (old) article.append(el('p','原訂　'+describe(old)))
      if (next) article.append(el('p','草稿　'+describe(next)))
      return article
    }))
  }
  $('publish').onclick = ()=>{
    live = bookings.slice()
    version++
    location.hash = 'published'
  }
  $('restore').onclick = ()=>{
    bookings = live.slice()
    review()
  }
  function published() {
    $('edition').textContent = '2026 年 12 月　·　第 '+version+' 版　·　共 '+live.length+' 筆預約'
    $('bookings').replaceChildren(...live.slice().sort((a,b)=>a.date-b.date || a.time-b.time)
      .map(b=>el('article',describe(b),'r'+b.room)))
  }
  // The calendar shows two weeks. Series use the same reservations in that interval.
  $('bookings').calendar = {
    busy: (date,room,time) => [...bookings,...live].some(b=>!b.recurring&&b.date===date&&b.room===room&&b.time<=time&&b.time+b.length>time),
    publish(items) {
      const rows = items.filter(b=>dates.includes(b.date)).map(b=>({...b,recurring:true,length:1}))
      bookings = bookings.filter(b=>!b.recurring).concat(rows)
      live = live.filter(b=>!b.recurring).concat(rows)
      version++
      draw()
      published()
    }
  }
  prepare(null)
  document.addEventListener('siteview',({detail})=>{
    if (detail==='home') draw()
    if (detail==='review') review()
    if (detail==='published') published()
    if (detail==='edit') {
      const item = bookings.find(b=>b.id===editing)
      if (editing!==null && !item) prepare(null)
      validate()
    }
  })
})()
