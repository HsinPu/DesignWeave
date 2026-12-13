const $ = selector => document.querySelector(selector)
const panel = $('#panel')
const form = $('#booking')
const notes = {
  lodge: ['住進一片杉林', '霧棲只有一間雙人木屋。落地窗面向林間步道，傍晚可在露臺等霧散去。', '木屋、地點與房況皆為此頁的虛構示例。'],
  visit: ['入住須知', '下午 3 點後入住，隔天上午 11 點前退房。含早餐，限一至兩位成人。', '每晚 NT$ 6,800，最多連住兩晚。此示範不接受實際訂房。']
}
function show(title, message, note, action = '返回山居', next = () => panel.close()) {
  $('#title').textContent = title
  $('#message').textContent = message
  $('#note').textContent = note
  $('#action').textContent = action
  $('#action').onclick = next
  if (!panel.open) panel.showModal()
  else $('.close').focus()
}
for (const button of document.querySelectorAll('[data-info]')) {
  button.onclick = () => show(...notes[button.dataset.info])
}
$('.close').onclick = () => panel.close()
form.onsubmit = event => {
  event.preventDefault()
  const date = Number($('#date').value)
  const nights = Number($('#nights').value)
  const summary = '4 月 ' + date + ' 日至 ' + (date + nights) + ' 日，' + $('#people').value + ' 位大人，' + nights + ' 晚。'
  if (date <= 17 && date + nights > 17) {
    show('這晚已客滿', summary + '4 月 17 日沒有空房。', '4 月 18 日起可入住，調整日期時會保留晚數和人數。', '改查 4 月 18 日', () => {
      $('#date').value = '18'
      form.requestSubmit()
    })
    return
  }
  const fee = (6800 * nights).toLocaleString('en-US')
  show('杉景木屋有空房', summary + '含早餐共 NT$ ' + fee + '。', '房況與價格均為示範，確認後不會扣款或送出訂單。', '確認模擬預訂', () =>
    show('已完成模擬預訂', summary, '沒有成立實際訂單。'))
}
