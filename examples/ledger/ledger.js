const page = document.body.dataset.page
const rows = page === 'orders'
  ? [['O-01', '南港門市', true], ['O-02', '中山門市', false], ['O-03', '新竹門市', true]]
  : [['C-01', '山嶼書店', true], ['C-02', '小河選物', false]]
const list = document.querySelector('section')
const button = document.querySelector('#export')
const message = document.querySelector('#status')
for (const [id, name, checked] of rows) {
  const label = document.createElement('label')
  const input = document.createElement('input')
  const code = document.createElement('code')
  input.type = 'checkbox'
  input.checked = checked
  input.value = id
  code.textContent = id
  label.append(input, code, name)
  list.append(label)
}
function selected() {
  return Array.from(list.querySelectorAll('input:checked'), input => input.value)
}
function refresh() {
  message.textContent = '已選取 ' + selected().length + ' 筆，共 ' + rows.length + ' 筆'
  button.disabled = !selected().length
}
list.addEventListener('change', refresh)
refresh()

// A local-only export sink. No downloads or external writes.
let pending = 0
function send() {
  const ids = selected()
  pending++
  button.setAttribute('aria-busy', 'true')
  setTimeout(() => {
    const csv = ['id', ...ids].join('\n')
    document.dispatchEvent(new CustomEvent('ledger:export', { detail: csv }))
    message.textContent = '模擬匯出完成 · ' + ids.join('、')
    if (--pending === 0) button.setAttribute('aria-busy', 'false')
  }, 30)
}
button.addEventListener('click', send)
