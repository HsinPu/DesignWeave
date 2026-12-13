const $ = s=>document.querySelector(s)
const letters = [
  {name:'依庭', subject:'可以更改取貨日嗎？', text:'我原本選週五到店取貨，臨時要出差。可以改到下週三嗎？',agent:'未分派'},
  {name:'阿傑', subject:'禮物包裝的選擇', text:'朋友要搬新家，有適合喬遷的禮物包裝嗎？',agent:'小岑'},
  {name:'禾子', subject:'週六手作課候補', text:'最近一場額滿了，想問哪裡可以登記候補。',agent:'阿漫'},
  {name:'小花', subject:'已收到明信片', text:'今天收到了，謝謝你們！',agent:'小岑',closed:true}
]
const snippets = [
  ['更改取貨日期','謝謝你提前告知，我們可以為你保留一週。請再確認方便取貨的時段。'],
  ['禮物包裝','這週有暖黃色包裝紙和一張小卡。若想代寫祝福，可以在訂單備註留下文字。'],
  ['活動候補','我們會依登記順序通知候補。若有空位，最晚會在活動前一天聯繫。']
]
for (const mail of letters) {
  mail.messages = [{by:'visitor',text:mail.text}]
  mail.drafts = {public:'',private:''}
}
const draft = $('#draft'), search = $('#search')
let current = letters[0], channel = 'public', box = 'open'
function refresh() {
  const pending = letters.filter(m=>!m.closed)
  const free = pending.filter(m=>m.agent==='未分派')
  $('#count').textContent = pending.length
  $('#openCount').textContent = pending.length+' 封'
  $('#freeCount').textContent = free.length+' 封'
  $('#closedCount').textContent = letters.length-pending.length+' 封'
  $('#loads').replaceChildren()
  for (const agent of ['小岑','阿漫']) {
    const n = pending.filter(m=>m.agent===agent).length
    $('#loads').insertAdjacentHTML('beforeend','<p>'+agent+'<b>'+n+' 封</b></p>')
  }
  for (const b of document.querySelectorAll('[data-box]')) b.setAttribute('aria-pressed',String(box===b.dataset.box))
  const list = box==='free'?free:box==='done'?letters.filter(m=>m.closed):pending
  const results = list.filter(m=>(m.name+m.subject).includes(search.value.trim()))
  $('#matches').textContent = results.length ? results.length+' 封信' : '沒有符合的信件。'
  $('#reset').hidden = !!results.length
  $('#mail').replaceChildren()
  for (const mail of results) {
    const a = document.createElement('a')
    a.href='#thread'
    a.innerHTML='<span class="avatar">'+mail.name[0]+'</span><span><b>'+mail.subject+'</b><small>'+mail.name+'</small></span><span>'+mail.agent+'　↗</span>'
    a.onclick = ()=>{current=mail; channel='public';thread()}
    $('#mail').append(a)
  }
}
function compose() {
  const note = channel==='private'
  $('#reply').classList.toggle('internal',note)
  $('#private').setAttribute('aria-pressed',String(note))
  $('#public').setAttribute('aria-pressed',String(!note))
  $('#pick').hidden = note
  $('#audience').textContent = note ? '只有團隊看得到這張便條' : '模擬回覆給'+current.name
  $('#send').textContent = note ? '儲存便條' : '模擬回覆'
  draft.placeholder = note ? '留給同事的提醒…' : '試寫一封回信…'
  draft.value = current.drafts[channel]
  draft.setCustomValidity('')
  $('#status').textContent = ''
}
function thread() {
  $('#subject').textContent = current.subject
  $('#sender').textContent = '來信者　'+current.name
  $('#agent').value = current.agent
  $('#agent').disabled = !!current.closed
  $('#resolve').textContent = current.closed?'重新開啟':'結案'
  $('#reply').hidden = !!current.closed
  $('#messages').replaceChildren()
  for (const m of current.messages) {
    const block=document.createElement('article')
    block.dataset.person=m.by
    const author=document.createElement('b')
    author.textContent = {visitor:current.name,agent:'客服回覆 · 模擬',team:'內部便條 · 僅團隊可見'}[m.by]
    const p=document.createElement('p')
    p.textContent=m.text
    block.append(author,p)
    $('#messages').append(block)
  }
  $('#recipient').textContent = current.closed ? '目前這封信已結案，請先改選處理中的信件。' : '加入「'+current.subject+'」的回覆草稿，保留原有文字。'
  for (const b of document.querySelectorAll('#library a')) b.hidden = !!current.closed || b.dataset.body.length+current.drafts.public.length+1>600
  if (!current.closed && !$('#library a:not([hidden])')) $('#recipient').textContent='草稿已接近 600 字，請先縮短再加入範本。'
  compose()
  refresh()
}
for (const [name,text] of snippets) {
  const item=document.createElement('article')
  item.innerHTML='<h3>'+name+'</h3><p>'+text+'</p><a class="link" href="#thread">加入回覆草稿 →</a>'
  const a=item.querySelector('a')
  a.dataset.body=text
  a.onclick = ()=>{
    current.drafts.public = [current.drafts.public,text].filter(Boolean).join('\n')
    channel='public'
    thread()
  }
  $('#library').append(item)
}
for (const b of document.querySelectorAll('[data-box]')) b.onclick=()=>{box=b.dataset.box;refresh()}
$('#todo').onclick = $('#reset').onclick = ()=>{box='open'; search.value=''; refresh()}
search.oninput = refresh
$('#agent').onchange = e=>{current.agent=e.target.value;refresh()}
for (const key of ['private','public']) $('#'+key).onclick = ()=>{channel=key;compose();draft.focus()}
draft.oninput = ()=>{
  current.drafts[channel]=draft.value
  draft.setCustomValidity('')
}
document.addEventListener('siteview',e=>{if(e.detail==='snippets')thread()})
$('#reply').onsubmit = e=>{
  e.preventDefault()
  if (!draft.value.trim()) {draft.setCustomValidity('請寫下內容');draft.reportValidity();return}
  current.messages.push({text:draft.value.trim(),by:channel==='private'?'team':'agent'})
  current.drafts[channel]=''
  thread()
  $('#status').textContent = channel==='private' ? '便條已保留在這封信，客人不會看見。' : '回覆已放進本機對話。'
}
$('#resolve').onclick = ()=>{
  current.closed = !current.closed
  box = current.closed?'done':'open'
  search.value=''
  thread()
  $('#status').textContent = current.closed ? '已移到已結案，草稿仍會保留。' : '信件已重新開啟。'
}
thread()
function price() {
  const people=Number($('#people').value)
  $('#team').textContent=people+' 人'
  $('#cost').textContent=people<=2?'免費使用':'每月 NT$ '+((people-2)*180).toLocaleString('en-US')
}
$('#people').oninput=price
price()
