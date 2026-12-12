const find = selector => document.querySelector(selector)
const account = find('#account')
const pages = ['choose', 'role', 'done']
const titles = ['邀請第一位夥伴', '這位夥伴能做什麼？', '已模擬邀請']
let current = 0

function permissions() {
  const limited = account.value !== 'owner'
  find('#notice').textContent = limited && current !== 2 ? '唯讀身分無法邀請。可切回管理員繼續。' : ''
  find('#next').disabled = limited
  find('#invite').disabled = limited
}

function show(step) {
  current = step
  pages.forEach((id, index) => {
    find('#' + id).hidden = index !== current
    const item = document.querySelectorAll('li')[index]
    if (index === current) item.setAttribute('aria-current', 'step')
    else item.removeAttribute('aria-current')
  })
  find('#stage').textContent = titles[step]
  find('#stage').focus()
  permissions()
}

const chosen = name => find('input[name=' + name + ']:checked').value
account.onchange = permissions
find('#next').onclick = () => {
  if (account.value !== 'owner') return
  find('#who').textContent = chosen('person')
  show(1)
}
find('#back').onclick = () => show(0)
find('#invite').onclick = () => {
  if (current !== 1 || account.value !== 'owner') return
  find('#receipt').textContent = chosen('person') + ' ・ ' + chosen('access') + ' ・ 待接受'
  show(2)
}
find('#restart').onclick = () => {
  document.querySelectorAll('input').forEach(field => { field.checked = field.defaultChecked })
  show(0)
}
permissions()
