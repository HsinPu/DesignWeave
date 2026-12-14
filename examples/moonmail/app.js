'use strict'
const $ = selector => document.querySelector(selector)
const inks = [['#ffd752','#28246d','#f66a59'],['#f2a3d6','#420f50','#fd742f'],['#77d7fb','#081958','#8d72ff'],['#ff7943','#401347','#ffe65d']]
const motifs = [...document.querySelectorAll('[data-motif]')]
const colors = [...document.querySelectorAll('[data-ink]')]
const selected = new Set()
let motif = 0, color = 0
const key = () => motif * inks.length + color
const name = n => motifs[Math.floor(n / 4)].textContent + ' · ' + colors[n % 4].textContent
function stamp(n) {
  const index = Math.floor(n / 4)
  const [paper,ink,accent] = inks[n % 4]
  const shapes = [
    '<circle cx="200" cy="242" r="104" fill="' + accent + '"/><path d="M95 242a105 105 0 0 0 210 0" fill="#fff3da"/><ellipse cx="200" cy="242" rx="157" ry="37" transform="rotate(-24 200 242)" stroke="' + paper + '" stroke-width="13" fill="none"/><circle cx="88" cy="143" r="21" fill="' + paper + '"/>',
    '<path d="M72 258L340 101 212 325Z" fill="' + accent + '"/><path d="M110 283L340 101 186 302Z" fill="' + paper + '"/><circle cx="143" cy="288" r="78" fill="#fff3da"/><circle cx="153" cy="299" r="59" fill="' + paper + '"/>',
    '<circle cx="200" cy="245" r="128" fill="' + accent + '"/><g fill="#fff3da"><ellipse cx="167" cy="193" rx="24" ry="83" transform="rotate(-10 167 193)"/><ellipse cx="228" cy="193" rx="23" ry="79" transform="rotate(13 228 193)"/><ellipse cx="200" cy="277" rx="93" ry="79"/></g><circle cx="165" cy="273" r="10"/><circle cx="235" cy="273" r="10"/><path d="M188 296h24l-12 13Z"/>'
  ]
  const frame = '<rect x="6" y="6" width="388" height="488" fill="#fff6df" stroke="#fff6df" stroke-width="12" stroke-dasharray="12 8"/><rect x="23" y="23" width="354" height="454" fill="' + paper + '"/><rect x="39" y="80" width="322" height="320"/>'
  const type = '<text x="40" y="65" font-size="28">LUNAR POST</text><text x="40" y="454" font-size="38">M' + (n + 1).toString().padStart(2,'0') + '</text><text x="345" y="454" text-anchor="end" font-size="22">MOONMAIL</text>'
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500" fill="' + ink + '" font-family="monospace" font-weight="bold" role="img" aria-label="' + name(n) + '">' + frame + type + shapes[index] + '<path fill="#fff3da" d="M299 95l7 21 21 7-21 7-7 21-7-21-21-7 21-7ZM74 317l7 21 21 7-21 7-7 21-7-21-21-7 21-7Z"/></svg>'
  return document.importNode(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement, true)
}
function paint() {
  motifs.forEach((b,i) => b.setAttribute('aria-pressed', String(i === motif)))
  colors.forEach((b,i) => b.setAttribute('aria-pressed', String(i === color)))
  $('#live').replaceChildren(stamp(key()))
  $('#proof').replaceChildren(stamp(key()))
  $('#chosen').textContent = $('#idText').textContent = name(key())
  $('#notice').textContent = ''
}
function album() {
  $('#book').replaceChildren()
  $('#qty').textContent = selected.size
  $('#empty').hidden = !!selected.size
  for (const n of selected) {
    const card = document.createElement('article')
    const line = document.createElement('p')
    line.textContent = name(n)
    const open = document.createElement('a')
    open.href = '#preview'
    open.className = 'cta'
    open.textContent = '輸出 ↗'
    open.onclick = () => {
      motif = Math.floor(n / 4)
      color = n % 4
      paint()
    }
    const remove = document.createElement('button')
    remove.className = 'alt'
    remove.textContent = '移除'
    remove.onclick = () => {
      selected.delete(n)
      album()
      $('#book a, #book + a').focus()
    }
    card.append(stamp(n), line, open, ' ', remove)
    $('#book').append(card)
  }
}
motifs.forEach((b,i) => b.onclick = () => { motif = i; paint() })
colors.forEach((b,i) => {
  b.firstElementChild.style.background = inks[i][0]
  b.onclick = () => { color = i; paint() }
})
$('#keep').onclick = () => {
  selected.add(key())
  album()
  location.hash = 'album'
}
$('#download').onclick = () => {
  const xml = new XMLSerializer().serializeToString(stamp(key()))
  const url = URL.createObjectURL(new Blob([xml], {type:'image/svg+xml;charset=utf-8'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'moonmail-' + (key() + 1) + '.svg'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
  $('#notice').textContent = '已建立 ' + link.download
}
$('#cascade').append(stamp(2),stamp(9),stamp(4))
paint()
album()
