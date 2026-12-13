const $ = selector => document.querySelector(selector)
const panel = $('#panel')
const form = $('#booking')
let stay = null
let walk = false

function show(title, message, note, action = '返回山居', next = () => panel.close()) {
  $('#extras').hidden = true
  $('#my-trip').hidden = true
  $('#title').textContent = title
  $('#message').textContent = message
  $('#note').textContent = note
  $('#action').textContent = action
  $('#action').onclick = next
  if (!panel.open) panel.showModal()
  else $('.close').focus()
}
$('.close').onclick = () => panel.close()

function roomHint() {
  $('#check').firstChild.textContent = $('#room').selectedIndex ? '查詢霧浴套房 ' : '查詢空房 '
}
for (const link of document.querySelectorAll('[data-room]')) {
  link.onclick = () => {
    $('#room').selectedIndex = Number(link.dataset.room)
    roomHint()
  }
}

function itinerary() {
  $('#itinerary').textContent = stay ? stay.details : '還沒有預訂。挑一個晚上，看看哪間房有空。'
  $('#walk-note').textContent = walk ? '✓ 晨霧小徑　主屋出發，步行 35 分鐘。' : '尚未安排散步。'
  $('#hike').setAttribute('aria-pressed',String(walk))
  $('#hike').textContent = walk ? '從行程移除 −' : '加入我的行程 ＋'
  $('#edit').textContent = stay ? '修改預訂' : '預訂住宿'
  $('#cancel').hidden = !stay
}
$('#hike').onclick = () => { walk = !walk; itinerary() }
$('#cancel').onclick = () => show('取消這次預訂？', stay.summary, '散步安排會保留。', '確認取消', () => {
  stay = null
  panel.close()
  itinerary()
  $('#edit').focus()
})
const fields = ['date','nights','people','room','time','meal']
$('#edit').onclick = () => {
  if (!stay) return
  for (const key of fields) $('#'+key).value = stay[key]
  $('#ride').checked = stay.ride
  roomHint()
}
itinerary()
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
  function quote() {
    const fee = (([6800,8400][$('#room').selectedIndex]) * nights).toLocaleString('en-US')
    $('#title').textContent = $('#room').value + '有空房'
    $('#message').textContent = summary + '含早餐共 NT$ ' + fee + '。'
    roomHint()
  }
  show('', '', stay ? '確認後將取代目前的模擬預訂。' : '模擬房況，確認後不會扣款或送出訂單。', '確認模擬預訂', () => {
    stay = Object.fromEntries(fields.map(key => [key,$('#'+key).value]))
    stay.ride = $('#ride').checked
    stay.summary = $('#message').textContent
    stay.details = [stay.room,stay.summary,stay.time+'　'+stay.meal,stay.ride?'14:10　山腳茶站接駁 · 退房日 11:15 返回':'自行抵達','15:00 入住　／　11:00 退房'].join('\n')
    itinerary()
    show('已完成模擬預訂', stay.details, '沒有成立實際訂單。')
    $('#my-trip').hidden = false
  })
  $('#extras').hidden = false
  $('#room').onchange = quote
  quote()
}
