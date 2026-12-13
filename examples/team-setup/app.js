const find = selector => document.querySelector(selector)
const account = find('#account')
const pages = ['choose', 'role', 'done']
const titles = ['邀請第一位夥伴', '這位夥伴能做什麼？', '已模擬邀請']
let current = 0
const roster = new Map()
const candidates = [...document.querySelectorAll('[name=person]')]

function permissions() {
  const limited = account.value !== 'owner'
  find('#notice').textContent = limited && current !== 2 ? '唯讀身分無法邀請。可切回管理員繼續。' : ''
  find('#next').disabled = limited || roster.size === candidates.length
  find('#restart').disabled = limited
  find('#another').hidden = limited || roster.size === candidates.length
  find('#hint').textContent = limited ? '唯讀身分不能變更名單。切換回管理員即可繼續。' : '可在這裡模擬夥伴接受邀請。此示範不會寄信。'
  for (const control of document.querySelectorAll('.member button,.member select')) control.disabled = limited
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
  find('#stage').textContent = step === 0 && roster.size ? '邀請夥伴' : titles[step]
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
  const name = chosen('person')
  const role = chosen('access')
  if (roster.has(name)) return
  roster.set(name, {role, pending:true})
  find('#receipt').textContent = name + ' ・ ' + role + ' ・ 待接受'
  update('邀請' + name + '成為' + role)
  show(2)
}
find('#restart').onclick = () => {
  if (account.value !== 'owner') return
  roster.clear()
  find('#log').replaceChildren(find('#log').lastElementChild)
  update()
  document.querySelectorAll('input').forEach(field => { field.checked = field.defaultChecked })
  show(0)
}
permissions()

function update(change = '') {
  const list = find('#members-list')
  list.replaceChildren()
  find('#message').textContent = change
  if (change) {
    const entry = document.createElement('p')
    entry.setAttribute('role', 'listitem')
    entry.textContent = change + '　·　范雨'
    find('#log').prepend(entry)
  }
  let waiting = 0
  for (const [name, person] of roster) {
    if (person.pending) waiting++
    const row = document.createElement('div')
    row.className = 'member'
    row.innerHTML = '<span class="person">' + name[1] + '</span><div><b>' + name +
      '</b><small>' + (person.pending ? '待接受' : '已加入') + '</small></div>' +
      '<select aria-label="' + name + '的角色"><option>檢視者</option><option>編輯者</option></select>' +
      (person.pending ? '<button class="accept">模擬接受</button>' : '') +
      '<button class="soft">' + (person.pending ? '撤回' : '移除') + '</button>'
    const role = row.querySelector('select')
    role.value = person.role
    function apply(text) {
      update(text)
      const target = find('[aria-label="' + name + '的角色"]') || find('#another')
      target.focus()
    }
    role.onchange = () => {
      person.role = role.value
      apply('將' + name + '改為' + person.role)
    }
    if (person.pending) row.querySelector('.accept').onclick = () => {
      person.pending = false
      apply(name + '已接受邀請')
    }
    row.querySelector('.soft').onclick = () => {
      roster.delete(name)
      apply(person.pending ? '撤回對' + name + '的邀請' : '移除' + name)
    }
    list.append(row)
  }
  find('#stats').textContent = '已加入 ' + (1 + roster.size - waiting) + ' 人　·　待接受 ' + waiting + ' 人'
  const full = roster.size === candidates.length
  find('#full').hidden = !full
  find('#choose fieldset').hidden = find('#next').hidden = full
  find('#empty').textContent = roster.size ? '名單中已有 ' + roster.size + ' 位夥伴。' : '目前還沒有成員。從示範名單選一位加入吧。'
  for (const input of candidates) input.closest('label').hidden = roster.has(input.value)
  const available = candidates.find(input => !roster.has(input.value))
  if (available && roster.has(chosen('person'))) available.checked = true
  permissions()
}
document.addEventListener('siteview', e => {
  if (e.detail === 'home' && current === 2) {
    find('[value="檢視者"]').checked = true
    show(0)
  }
})
update()
