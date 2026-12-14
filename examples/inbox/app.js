'use strict'
const $ = selector => document.querySelector(selector)
const letters = [
  ['林子安','海報二校與展場字級','10:24','展場佈置的尺寸確認了。\n我把海報的標題放大兩級，也讓日期留在入口視線高度。\n\n可以再幫我看一下小字的位置嗎？\n週五下午三點前回覆就好。','展覽組'],
  ['王秋','下週的場勘時間','09:41','請從側門進場，我會帶著工作證在門口等。\n\n集合時間改到下午兩點。','場務'],
  ['簡樂','展場平面圖更新','08:28','新版動線避開了電梯門口。\n看完後，麻煩告訴我休息區的椅子是否足夠。','展覽組'],
  ['蘇斐','四月讀書會筆記','昨天','這一期輪到讀短篇小說。\n下一次碰面時，帶一段最喜歡的文字來吧。','讀書會'],
  ['陳新','海報印刷打樣','昨天','兩款紙的打樣都到了，已放在你的桌上。','印刷所'],
  ['葉靜','週末走讀集合地點','週二','從老火車站出發，走到河堤。\n\n早上十點見！','讀書會']
]
const palette = ['#ffdbc3','#d4e4ff','#c6f3d5','#ffe59c','#e8d4f7','#fecdda']
const unread = new Set([1,2,4]), starred = new Set([2])
const drafts = new Map(), working = new Map()
let current = 0, tab = 0, keyword = '展場'
const boxes = [...document.querySelectorAll('[data-box]')]
const make = (tag,text) => {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
const matches = (line, key) => key && line[1].toLowerCase().includes(key.toLowerCase())
const included = (i,box) => [true,unread.has(i),starred.has(i),matches(letters[i],keyword)][box]
function messages() {
  const q = $('#search').value.toLowerCase().trim()
  $('#messages').replaceChildren()
  boxes.forEach((b,j) => {
    b.setAttribute('aria-pressed',String(j === tab))
    b.querySelector('span').textContent = letters.filter((_,i) => included(i,j)).length
  })
  letters.forEach(([name,title,date,,team],i) => {
    if (!included(i,tab) || !(name + title).toLowerCase().includes(q)) return
    const button = make('button','')
    const content = make('div','')
    const line = make('span','')
    line.className = 'row'
    line.append(make('strong',name),make('time',date))
    content.append(line,make('p',title),make('small',(starred.has(i) ? '★　' : '') + team + (matches(letters[i],keyword) ? '　·　專案' : '')))
    const badge = make('b',name[0])
    badge.className = 'avatar'
    badge.style.background = palette[i]
    button.className = unread.has(i) ? 'new' : ''
    button.setAttribute('aria-pressed',String(current === i))
    button.id = 'mail-' + i
    button.append(badge,content)
    button.onclick = () => {
      current = i
      unread.delete(i)
      render()
      $('#subject').focus()
    }
    $('#messages').append(button)
  })
  $('#empty').hidden = !!$('#messages').childElementCount
}
function composer() {
  $('#text').value = working.get(current) ?? drafts.get(current) ?? ''
  $('#state').textContent = working.has(current) ? '未儲存' : drafts.has(current) ? '已儲存' : ''
}
function render() {
  messages()
  const [name,title,date,body,team] = letters[current]
  $('#kind').textContent = matches(letters[current],keyword) ? '專案' : team
  $('#subject').textContent = title
  $('#subject').tabIndex = -1
  $('#date').textContent = date
  $('#from').textContent = $('#to').textContent = name
  $('#initial').textContent = name[0]
  $('#initial').style.background = palette[current]
  $('#content').textContent = '夏予好，\n\n' + body + '\n\n' + name
  $('#star').textContent = starred.has(current) ? '★ 已加星號' : '☆ 加星號'
  $('#star').setAttribute('aria-pressed',String(starred.has(current)))
  $('#unread').textContent = unread.has(current) ? '標為已讀' : '標為未讀'
  $('#title').textContent = '回覆　／　' + title
  composer()
  $('#num').textContent = drafts.size
  $('#zero').hidden = !!drafts.size
  $('#saved').replaceChildren()
  for (const [i,text] of drafts) {
    const card = make('article','')
    card.className = 'panel'
    const edit = make('a','繼續編輯')
    edit.className = 'cta'
    edit.href = '#reply'
    edit.onclick = () => { current = i; render() }
    const remove = make('button','移除')
    remove.onclick = () => {
      drafts.delete(i)
      working.delete(i)
      render()
      const target = $('#saved a') || $('[data-page="drafts"] .cta')
      target.focus()
    }
    card.append(make('h2',letters[i][1]),make('p',text),edit,' ',remove)
    $('#saved').append(card)
  }
}
function rule() {
  const key = $('#match').value.trim()
  const rows = letters.filter(line => matches(line,key))
  $('#ruleList').replaceChildren(make('b','符合 ' + rows.length + ' 封'), ...rows.map(row => make('p',row[1])))
  $('#info').textContent = ''
}
function toggle(set) {
  if (set.has(current)) set.delete(current)
  else set.add(current)
  render()
}
$('#star').onclick = () => toggle(starred)
$('#unread').onclick = () => toggle(unread)
boxes.forEach((b,i) => b.onclick = () => { tab = i; messages() })
$('#match').value = keyword
$('#match').oninput = rule
$('#apply').onclick = () => {
  keyword = $('#match').value.trim()
  $('#info').textContent = keyword ? '已套用「' + keyword + '」' : '已清除專案標籤'
  render()
}
$('#search').oninput = messages
$('#text').oninput = () => {
  working.set(current, $('#text').value)
  $('#state').textContent = '未儲存'
}
$('form').onsubmit = e => {
  e.preventDefault()
  const value = $('#text').value.trim()
  if (!value) return $('#text').focus()
  drafts.set(current, value)
  working.delete(current)
  render()
  location.hash = 'drafts'
}
rule()
render()
