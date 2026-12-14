'use strict'
const $ = selector => document.querySelector(selector)
const transport = $('#transport')
$('main').append(transport)
const presets = [[50,50,50],[90,45,15],[20,45,85]]
const buttons = [...document.querySelectorAll('[data-profile]')]
const sliders = [...document.querySelectorAll('[data-channel]')]
let context, channels = []
const levels = () => sliders.map(el => Number(el.value))
const label = data => data.join(' / ') + ' %'
function render() {
  const values = levels()
  const active = presets.findIndex(row => row.every((n,i) => values[i] === n))
  buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === active)))
  sliders.forEach((el,i) => {
    el.nextElementSibling.value = el.value
    if (channels[i]) channels[i].gain.setTargetAtTime(values[i] * .00045, context.currentTime, .02)
  })
  $('#values').textContent = label(values)
  $('#preset').textContent = (active < 0 ? '自訂' : buttons[active].firstElementChild.textContent) + ' · ' + label(values)
}
function apply(data) {
  sliders.forEach((el,i) => el.value = data[i])
  render()
}
function stop() {
  const previous = context
  context = null
  channels = []
  if (previous) previous.close().catch(() => {})
  $('#sound').textContent = '播放合成音'
  $('#now').textContent = '聲音已關閉，請先把音量調低。'
}
$('#sound').onclick = async () => {
  if (context) return stop()
  try {
    const current = new AudioContext()
    context = current
    await current.resume()
    if (current !== context) return
    channels = [110,330,880].map(frequency => {
      const osc = current.createOscillator()
      osc.frequency.value = frequency
      const gain = current.createGain()
      gain.gain.value = 0
      osc.connect(gain).connect(current.destination)
      osc.start()
      return gain
    })
    render()
    $('#sound').textContent = '停止播放'
    $('#now').textContent = '播放中 · 三層合成音'
  } catch {
    stop()
    $('#now').textContent = '目前無法播放，仍可編輯音量。'
  }
}
document.addEventListener('siteview', e => {
  transport.hidden = !['listen','tune'].includes(e.detail)
  if (transport.hidden) stop()
})
window.addEventListener('pagehide', stop)
document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
buttons.forEach((b,i) => b.onclick = () => apply(presets[i]))
sliders.forEach(el => el.oninput = render)
$('#reset').onclick = () => apply(presets[0])
$('#save').onclick = () => {
  const data = levels()
  const row = document.createElement('div')
  row.className = 'row'
  const title = document.createElement('b')
  title.textContent = label(data)
  const activate = document.createElement('button')
  activate.className = 'alt'
  activate.textContent = '套用'
  activate.onclick = () => { apply(data); location.hash = 'tune' }
  const remove = document.createElement('button')
  remove.className = 'alt'
  remove.textContent = '移除'
  remove.onclick = () => {
    row.remove()
    $('#empty').hidden = !!$('#memory').childElementCount
    $('#memory button, [data-page="profiles"] a').focus()
  }
  row.append(title, activate, remove)
  $('#memory').prepend(row)
  $('#empty').hidden = true
  location.hash = 'profiles'
}
render()
