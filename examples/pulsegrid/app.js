(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const node = (tag, text='', cls='') => Object.assign(document.createElement(tag),{textContent:text,className:cls})
  const pad = n => String(n).padStart(2,'0')
  const time = i => pad(9+Math.floor(i/12))+':'+pad((i%12)*5)
  const level = ms => ms>=600 ? 2 : ms>=400 ? 1 : 0
  const label = ms => ['正常','偏高','逾時'][level(ms)]
  const names = ['API Gateway','Media CDN','Checkout','Events']
  const series = names.map((_,s)=>Array.from({length:145},(_,i)=>{
    const peak = (t,h,w) => h*Math.max(0,1-Math.abs(t-i)/w)
    const base = [187,125,89,61][s]+24*Math.sin(i*.38+s)+14*Math.cos(i*1.8+s)+((i*29)%51)
    const bump = [
      peak(57,200,5)+peak(87,330,6)+peak(108,132,7)+peak(128,262,4)+peak(139,506,9)+peak(144,253,4),
      peak(83,100,6)+peak(117,203,4)+peak(134,350,5)+peak(144,297,5),
      peak(89,130,7)+peak(131,133,7),
      peak(91,56,3)+peak(124,61,3)
    ][s]
    return Math.round(base+bump)
  }))
  const incidents = [
    {id:'PG-104',service:0,index:139,title:'閘道回應逾時'},
    {id:'PG-103',service:1,index:134,title:'媒體分發延遲'}
  ]
  const records = []
  const stage = item => item.resolved ? '已結案' : item.owner ? '處理中' : '待認領'
  const open = () => incidents.filter(item=>!item.resolved)
  const info = item => names[item.service]+'　·　'+time(item.index)+'　·　'+series[item.service][item.index]+' ms'
  let selected = 0, hours = 6, point = 144, active = incidents[0], filter = 'open'
  const start = () => 144-hours*12
  const data = () => series[selected].slice(start())
  const interval = () => time(start())+' – 21:00'
  const svg = (tag, attrs) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg',tag)
    for (const [k,v] of Object.entries(attrs)) e.setAttribute(k,v)
    return e
  }
  function chart(root, values, cursor=false, mini=false) {
    const w = 900, h = 260
    const x = i=>i/(values.length-1)*w
    const y = ms=>(800-ms)*h/800
    const points = values.map((v,i)=>x(i)+','+y(v)).join(' ')
    const graph = svg('svg',{viewBox:'0 0 '+w+' '+h,preserveAspectRatio:'none','aria-hidden':'true'})
    const stroke = {'vector-effect':'non-scaling-stroke','stroke-width':mini?1.5:2.3}
    const color = mini?'var(--signal,var(--accent))':'var(--accent)'
    if (!mini) {
      root.replaceChildren()
      root.setAttribute('role','img')
      root.setAttribute('aria-label',names[selected]+' '+interval()+'，最低 '+Math.min(...values)+' ms，最高 '+Math.max(...values)+' ms')
      for (const tick of [0,200,400,600,800]) {
        const line = svg('line',{x1:0,x2:w,y1:y(tick),y2:y(tick),stroke:tick===400?'#d59a4d':'#344255','stroke-dasharray':tick===400?'8 7':'none','vector-effect':'non-scaling-stroke'})
        const label = node('small',tick,'y')
        label.style.top = y(tick)/h*100+'%'
        graph.append(line)
        root.append(label)
      }
      for (let i=0; i<=4; i++) {
        const label = node('small',time(start()+i*hours*3),'x'+(i===4?' last':i===0?' start':''))
        label.style.left = i*25+'%'
        root.append(label)
      }
      const id = root.id+'-fill'
      const gradient = svg('linearGradient',{id,x1:0,x2:0,y1:0,y2:1})
      gradient.append(svg('stop',{offset:'0%', 'stop-color':'#55e7d4','stop-opacity':.35}),svg('stop',{offset:'100%', 'stop-color':'#55e7d4','stop-opacity':.015}))
      graph.append(gradient,svg('polygon',{points:'0,260 '+points+' 900,260',fill:'url(#'+id+')'}))
    } else {
      const top = Math.min(...values)
      graph.setAttribute('viewBox','0 '+(y(Math.max(...values))-20)+' '+w+' '+(y(top)-y(Math.max(...values))+40))
    }
    graph.append(svg('polyline',{points,fill:'none',stroke:color,...stroke,'stroke-linejoin':'round'}))
    if (cursor) {
      const px = x(point-start())
      graph.append(svg('line',{x1:px,x2:px,y1:0,y2:h,stroke:'white','vector-effect':'non-scaling-stroke'}))
      graph.append(svg('circle',{cx:px,cy:y(series[selected][point]),r:7,fill:'white'}))
    }
    root.append(graph)
  }
  function metrics() {
    $('range').textContent = interval()
    $('target').textContent = names[selected]
    chart($('mainPlot'),data())
    $('metrics').replaceChildren()
    $('bars').replaceChildren()
    series.forEach((values,i)=>{
      const slice = values.slice(start())
      const current = slice.at(-1)
      const button = node('button','','metric t'+level(current))
      button.setAttribute('aria-pressed',selected===i)
      const value = node('span','','value')
      const number = node('b',current)
      number.append(node('small','ms'))
      value.append(number)
      chart(value,slice,false,true)
      button.append(node('span',names[i],'row'),value)
      button.title = '切換圖表　'+names[i]+'　'+label(current)
      button.onclick = ()=>{
        selected = i
        point = 144
        metrics()
        $('metrics').children[i].focus({preventScroll:true})
      }
      $('metrics').append(button)
      const row = node('a','','measure t'+level(current))
      row.href = '#signals'
      row.onclick = ()=>{selected=i;point=144}
      const tiles = node('span','','tiles')
      // Preserve short spikes by showing the maximum in each time bucket.
      const stride = Math.max(1,Math.ceil((slice.length-1)/36))
      for (let j=1;j<slice.length;j+=stride) {
        const bucket = slice.slice(j,j+stride)
        const ms = Math.max(...bucket)
        const tile = node('i','','t'+level(ms))
        tile.title = time(start()+j-1)+'–'+time(start()+j+bucket.length-1)+'　'+label(ms)+' '+ms+' ms'
        tiles.append(tile)
      }
      row.append(node('b',names[i]),tiles,node('strong',label(current)))
      $('bars').append(row)
    })
  }
  $('period').onclick = event=>{
    const b = event.target.closest('[data-hours]')
    if (!b) return
    hours = Number(b.dataset.hours)
    point = 144
    for (const target of $('period').children) target.setAttribute('aria-pressed',target===b)
    metrics()
  }
  function details() {
    $('service').value = selected
    $('interval').textContent = interval()
    $('sample').min = start()
    $('sample').max = 144
    $('sample').value = point
    const ms = series[selected][point]
    $('sample').setAttribute('aria-valuetext',time(point))
    $('detail').textContent = time(point)+'　·　'+ms+' ms　·　'+label(ms)
    chart($('detailPlot'),data(),true)
  }
  $('service').append(...names.map((name,i)=>new Option(name,i)))
  $('service').onchange = ()=>{selected = Number($('service').value);details()}
  $('sample').oninput = ()=>{point = Number($('sample').value);details()}
  function entry(item,compact) {
    const severity = level(series[item.service][item.index])
    const a = node('a','','t'+severity+(compact?'':' entry'))
    a.href = '#incident'
    a.onclick = ()=>{active=item}
    const body = node('div')
    body.append(node('small',item.id+'　/　'+(severity===2?'P1':'P2')), node('b',item.title),node('p',info(item)))
    a.append(body)
    if (!compact) a.append(node('span',stage(item),'badge'))
    return a
  }
  function list() {
    const pending = open()
    $('counter').textContent = pending.length+' 件告警'
    $('open').textContent = pending.length
    $('alerts').replaceChildren(...pending.map(item=>entry(item,true)))
    const items = filter==='open'?pending:incidents
    $('queue').replaceChildren(...items.map(item=>entry(item,false)))
    if (!pending.length) $('alerts').append(node('p','告警已全數結案。','note'))
    $('feedback').textContent = !items.length ? '目前沒有待處理的告警。' : ''
  }
  $('filter').onclick = event=>{
    const button = event.target.closest('[data-filter]')
    if (!button) return
    filter = button.dataset.filter
    for (const b of $('filter').children) b.setAttribute('aria-pressed',b===button)
    list()
  }
  function canResolve() {
    $('resolve').disabled = !active.owner || active.resolved || active.owner!==$('owner').value || !$('comment').value.trim()
    $('ack').disabled = active.resolved || active.owner===$('owner').value
  }
  function incident() {
    $('subject').textContent = active.id+'　'+active.title
    $('context').textContent = info(active)
    $('stage').textContent = stage(active)
    $('owner').value = active.owner || $('owner').options[0].value
    $('comment').value = active.comment || ''
    $('owner').disabled = $('comment').disabled = !!active.resolved
    $('ack').textContent = active.owner ? '更換負責人' : '認領告警'
    $('result').textContent = active.resolved ? '已結案　·　'+active.owner : active.owner ? '處理中　·　'+active.owner : '請先認領告警，填妥摘要後可結案。'
    canResolve()
  }
  $('inspect').onclick = ()=>{selected=active.service;point=active.index}
  $('owner').onchange = canResolve
  $('comment').oninput = ()=>{active.comment=$('comment').value;canResolve()}
  function record(action) {
    records.unshift({id:active.id, text:active.owner+'　·　'+action, note:active.resolved?active.comment:''})
    list()
    incident()
  }
  $('ack').onclick = ()=>{
    const previous = active.owner
    active.owner = $('owner').value
    record(previous?'接手自 '+previous:'已認領')
  }
  $('work').onsubmit = e=>{
    e.preventDefault()
    if ($('resolve').disabled) return
    active.comment = $('comment').value.trim()
    active.resolved = true
    record('已結案')
  }
  function log() {
    $('records').replaceChildren(...records.map(record=>{
      const line = node('article','','entry')
      const content = node('div')
      content.append(node('b',record.id+'　／　'+record.text),node('p',record.note))
      line.append(content)
      return line
    }))
    if (!records.length) $('records').append(node('p','尚無處理紀錄。','note'))
  }
  $('records').samples = () => ({names:names.slice(),series:series.map(s=>s.slice()),active:{...active},service:selected,point})
  document.addEventListener('siteview',({detail})=>{
    list()
    if (detail==='home') metrics()
    if (detail==='signals') details()
    if (detail==='incident') incident()
    if (detail==='log') log()
  })
})()
