const $ = selector => document.querySelector(selector)
const cards = [...document.querySelectorAll('[data-case]')]
const groups = [...document.querySelectorAll('[data-group]')]
const devices = [...document.querySelectorAll('[data-mode]')]
const dialog = $('dialog')
const aliases = new Map([['本期新作', '生活風格'], ['後臺管理', '後台管理']])
let category, mode, active
let visible = []

function readLocation() {
  const params = new URLSearchParams(location.hash.slice(1))
  const name = params.get('group')
  const group = aliases.get(name) || name
  if (dialog.open) {
    active = null
    dialog.close()
  }
  mode = params.get('device') === 'mobile' ? 'mobile' : 'desktop'
  category = groups.find(b => b.dataset.group === group)?.dataset.group || ''
  refresh()
}

function refresh() {
  document.body.dataset.device = mode
  for (const button of devices) button.setAttribute('aria-pressed', String(button.dataset.mode === mode))
  for (const button of groups) button.setAttribute('aria-pressed', String(button.dataset.group === category))
  for (const card of cards) {
    card.hidden = Boolean(category) && card.dataset.category !== category
    card.querySelector('.shot').href = card.querySelector('.' + mode).src
  }
  visible = cards.filter(card => !card.hidden)
  $('#match').textContent = '共 ' + visible.length + ' 個案例'
  const state = new URLSearchParams()
  if (category) state.set('group', category)
  if (mode === 'mobile') state.set('device', mode)
  const hash = state.toString()
  if (hash !== location.hash.slice(1)) history.replaceState(null, '', '#' + hash)
}
function show(card) {
  active = card
  const img = card.querySelector('.' + mode)
  $('#picture').src = img.src
  $('#picture').alt = img.alt
  $('#detail').textContent = card.querySelector('h2').firstElementChild.firstChild.textContent
  $('#visit').href = card.querySelector('.open').href
  $('#index').textContent = (visible.indexOf(active) + 1) + ' / ' + visible.length
  $('#toggle').textContent = mode === 'mobile' ? '看桌面' : '看手機'
  if (!dialog.open) dialog.showModal()
  $('.frame').scrollTop = 0
}
function move(delta) {
  show(visible[(visible.indexOf(active) + delta + visible.length) % visible.length])
}
for (const button of devices) button.onclick = () => {
  mode = button.dataset.mode
  refresh()
}
for (const button of groups) button.onclick = () => {
  category = button.dataset.group
  refresh()
}
for (const card of cards) card.querySelector('.shot').onclick = event => {
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  show(card)
}
$('#toggle').onclick = () => {
  mode = mode === 'desktop' ? 'mobile' : 'desktop'
  refresh()
  show(active)
}
$('#close').onclick = () => dialog.close()
$('#previous').onclick = () => move(-1)
$('#next').onclick = () => move(1)
dialog.onkeydown = event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return
  if (event.key === 'ArrowLeft') move(-1)
  if (event.key === 'ArrowRight') move(1)
}
dialog.onclose = () => active?.querySelector('.shot').focus()
window.addEventListener('hashchange', readLocation)
readLocation()
document.documentElement.classList.add('ready')
