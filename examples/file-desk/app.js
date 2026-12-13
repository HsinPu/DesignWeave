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
    linkFile(row.querySelector('a'), id, name)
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

const starred = new Set()
let opened = 'plan'
const documents = {
  plan:'<b>北岸刊物　07</b><hr>海風抵達以前\n\n本期從石門漁港出發，沿著舊街走到燈塔。由編輯採集海鳥的聲音，插畫組繪製觀察地圖。',
  book:'<b>文章目錄</b><hr>06　吹過白沙的風\n14　半島上的人\n26　燕鷗飛過的午後\n34　沿著海岸線散步',
  print:'<b>印量清單</b><hr>北岸書店　　120 本\n島嶼分館　　 80 本\n訂戶寄送　　300 本<hr>合計　　　　500 本',
  map:'<rect width="600" height="360" fill="#8dc7ca"/><path d="M0 0h190l40 70 130 22-10 40-80 40 60 50 70 40-15 30-92 68H0Z" fill="#e7e0be"/><path d="M150 0q0 75 120 116l-57 52q4 69 131 111l-118 81" fill="none" stroke="#2c5461" stroke-width="5" stroke-dasharray="12 8"/><g fill="#bb5331"><circle cx="222" cy="90" r="12"/><circle cx="217" cy="190" r="12"/><circle cx="332" cy="288" r="12"/></g>',
  cover:'<rect width="600" height="360" fill="#4c7b93"/><circle fill="#ffee9e" cx="430" cy="147" r="74"/><path d="M0 217Q43 140 132 192C170 112 302 119 327 201Q406 149 453 236Q545 184 600 200V360H0Z" fill="#f4ece0"/><path d="M0 295l80-10 80 15 83-10 150 12 207-24V360H0Z" fill="#193646"/>',
  bird:'<rect width="600" height="360" fill="#87b4ca"/><circle cx="276" cy="165" r="128" fill="#ea9c71"/><path d="M305 188Q264 61 70 68q144 40 174 135l-98 47 132-15 123-62-56-4q64-101 190-94-125-53-230 113Z" fill="#fff9e9"/><path d="m370 165 58-5-40 20Z" fill="#1a3047"/>'
}
function linkFile(link, id, name) {
  link.setAttribute('aria-label', '預覽' + name)
  link.dataset.file = id
  link.onclick = () => { opened = id }
}
function showFile() {
  if (!opened || bin.has(opened)) opened = files.find(([id]) => !bin.has(id))?.[0]
  const file = files.find(([id]) => id === opened)
  find('#star').hidden = find('#locate').hidden = !file
  if (!file) {
    find('#meta').textContent = '北岸刊物'
    find('#filename').textContent = '沒有可預覽的檔案。'
    find('#preview').replaceChildren()
    return
  }
  const [id, group, name, size] = file
  find('#filename').textContent = name
  find('#meta').textContent = labels[group] + '　/　' + size + '　/　示意預覽'
  find('#preview').innerHTML = group === 'drafts' ? '<div>' + documents[id] + '</div>' :
    '<svg viewBox="0 0 600 360" role="img" aria-label="' + name + '">' + documents[id] + '</svg>'
  find('#star').setAttribute('aria-pressed', String(starred.has(id)))
  find('#star').textContent = starred.has(id) ? '★ 移除星號' : '☆ 加入星號'
  find('#locate').onclick = () => { active = group; render() }
}
function listFiles(selector, entries, deleted = false) {
  const target = find(selector)
  target.replaceChildren()
  for (const [id, group, name, size] of entries) {
    const row = document.createElement('div')
    row.className = 'entry'
    row.innerHTML = '<div>' + name + '<small>' + labels[group] + '　·　' + size + '</small></div>'
    if (deleted) {
      const button = document.createElement('button')
      button.dataset.restore = id
      button.textContent = '還原'
      button.setAttribute('aria-label', '還原' + name)
      button.onclick = () => {
        bin.delete(id)
        for (let i = historyStack.length - 1; i >= 0; i--) {
          historyStack[i] = historyStack[i].filter(key => key !== id)
          if (!historyStack[i].length) historyStack.splice(i, 1)
        }
        report('已還原' + name)
        browse('bin')
        find('#bin-count').textContent = name + ' 已還原到' + labels[group] + '。回收區共 ' + bin.size + ' 項'
        const focus = find('#removed button') || find('#back')
        focus.focus()
      }
      row.append(button)
    } else {
      const link = document.createElement('a')
      link.href = '#preview'
      link.textContent = '預覽　↗'
      linkFile(link, id, name)
      row.append(link)
    }
    target.append(row)
  }
}
function browse(view) {
  if (view === 'preview') return showFile()
  const available = files.filter(([id]) => !bin.has(id))
  if (view === 'search') {
    const term = find('#search-box').value.trim().toLowerCase()
    const results = available.filter(([, , name]) => name.toLowerCase().includes(term))
    find('#matches').textContent = results.length ? '共 ' + results.length + ' 項' : '沒有符合的檔案，請換個關鍵字。'
    listFiles('#results', results)
  }
  if (view === 'stars') {
    const saved = available.filter(([id]) => starred.has(id))
    find('#star-count').textContent = saved.length ? '已加星號 ' + saved.length + ' 項' : '尚無星號。預覽檔案時可以將它加入這裡。'
    listFiles('#starred', saved)
  }
  if (view === 'bin') {
    find('#bin-count').textContent = bin.size ? '回收區共 ' + bin.size + ' 項' : '回收區是空的。'
    listFiles('#removed', files.filter(([id]) => bin.has(id)), true)
  }
}
find('#star').onclick = () => {
  if (starred.has(opened)) starred.delete(opened)
  else starred.add(opened)
  showFile()
}
find('#search-box').oninput = () => browse('search')
document.addEventListener('siteview', e => browse(e.detail))
