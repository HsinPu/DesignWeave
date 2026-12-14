'use strict'
const $ = selector => document.querySelector(selector)
const posts = [...document.querySelectorAll('[data-story]')]
const stamps = [...document.querySelectorAll('#seals>div')]
const stories = [
  ['坡上書房', '沿階梯上坡，橘色雨棚下有頭貓在睡。書店老闆把看過的書一字排開，陽光曬著紙背，也曬著牠的鬍子。'],
  ['夏日冰菓室', '中午一點，刨冰機唱起歌。阿姨把最後兩片芒果堆得高高的，說這樣坐在店裡，也看得見山。'],
  ['橘色燈塔', '沿著防波堤，潮水一陣一陣送來漁船。黑夜亮起第一顆星時，橘色燈塔也眨了眨眼。']
]
const visits = new Set()
let active = 0
function page(index) {
  active = index
  $('#photo').className = 'plate ' + 'bcd'[index]
  $('#photo').setAttribute('aria-label', stories[index][0] + '插畫')
  $('#number').textContent = 'STOP　0' + (index + 1)
  $('#story').textContent = stories[index][0]
  $('#copy').textContent = stories[index][1]
  $('#next').textContent = index === 2 ? '回到第一站 →' : '下一站 →'
  $('#mark').disabled = visits.has(index)
  $('#msg').textContent = visits.has(index) ? '已收下「' + stories[index][0] + '」紀念章。' : ''
}
function album() {
  posts.forEach((a,i) => {
    const seen = visits.has(i)
    a.querySelector('span').textContent = seen ? '已蓋章' : '閱讀故事'
    stamps[i].classList.toggle('taken', seen)
    stamps[i].querySelector('span').textContent = stories[i][0] + (seen ? ' ✓' : ' 未訪')
  })
  $('#badge').textContent = visits.size + '／3'
  $('#progress').textContent = visits.size === 3 ? '三枚集齊，信來了！' : '再集 ' + (3 - visits.size) + ' 枚就能讀信。'
  $('#letter').hidden = visits.size < 3
}
posts.forEach((a,i) => a.onclick = () => page(i))
$('#next').onclick = () => page((active + 1) % stories.length)
$('#mark').onclick = () => {
  visits.add(active)
  page(active)
  album()
}
page(0)
album()
