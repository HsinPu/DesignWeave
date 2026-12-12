const files = [
  ['plan', 'drafts', '夏季提案.pdf', '1.2 MB'],
  ['book', 'drafts', '文章目錄.txt', '3 KB'],
  ['print', 'drafts', '印量清單.csv', '17 KB'],
  ['map', 'files', '海岸線.svg', '42 KB'],
  ['cover', 'files', '雲層封面.png', '4.1 MB'],
  ['bird', 'files', '燕鷗.svg', '65 KB']
]
const labels = { drafts: '提案文件', files: '視覺素材' }
const find = selector => document.querySelector(selector)
const selected = new Set()
const bin = new Set()
const historyStack = []
let active = 'drafts'
const present = folder => files.filter(([id, group]) => group === folder && !bin.has(id))

function summary() {
  find('#total').textContent = '已選 ' + selected.size + ' 項'
  find('#trash').disabled = !selected.size
  find('#hint').hidden = Boolean(selected.size)
  find('#picked').replaceChildren()
  for (const [id, group, name] of files) {
    if (!selected.has(id)) continue
    const item = document.createElement('li')
    const folder = document.createElement('span')
    folder.textContent = labels[group]
    item.append(name, folder)
    find('#picked').append(item)
  }
  find('#undo').hidden = historyStack.length === 0
}

function render() {
  document.querySelectorAll('[data-folder]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.folder === active))
    button.querySelector('span').textContent = present(button.dataset.folder).length
  })
  find('#folder').textContent = labels[active]
  find('#list').replaceChildren()
  const visible = present(active)
  find('#empty').hidden = visible.length > 0
  for (const [id, , name, size] of visible) {
    const row = find('template').content.cloneNode(true)
    const check = row.querySelector('input')
    check.id = id
    check.checked = selected.has(id)
    check.onchange = () => {
      if (check.checked) selected.add(id)
      else selected.delete(id)
      summary()
    }
    const ext = row.querySelector('.ext')
    ext.dataset.ext = ext.textContent = name.split('.').pop().toUpperCase()
    row.querySelector('.name').textContent = name
    row.querySelector('.size').textContent = size
    find('#list').append(row)
  }
  summary()
}

document.querySelectorAll('[data-folder]').forEach(button => {
  button.onclick = () => {
    active = button.dataset.folder
    render()
  }
})
function report(text) {
  find('#notice').textContent = text + '，回收區共 ' + bin.size + ' 項'
  render()
}
find('#trash').onclick = () => {
  if (!selected.size) return
  const batch = Array.from(selected)
  historyStack.push(batch)
  batch.forEach(id => bin.add(id))
  selected.clear()
  report('已移除 ' + batch.length + ' 項')
  find('#undo').focus()
}
find('#undo').onclick = () => {
  const batch = historyStack.pop()
  if (!batch) return
  for (const id of batch) {
    bin.delete(id)
    selected.add(id)
  }
  report('已復原 ' + batch.length + ' 項')
  find('#trash').focus()
}
render()
