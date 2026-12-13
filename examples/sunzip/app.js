const $ = selector => document.querySelector(selector)
const prices = { 6: 330, 12: 600 }
const bag = new Map()
let size = 6
const money = n => 'NT$ ' + n.toLocaleString('en-US')
$('#story').onclick = () => $('#tasting').showModal()
for (const button of document.querySelectorAll('.close, #back')) {
  button.onclick = () => button.closest('dialog').close()
}
for (const button of document.querySelectorAll('[data-pack]')) {
  button.onclick = () => {
    size = Number(button.dataset.pack)
    for (const other of document.querySelectorAll('[data-pack]')) {
      other.setAttribute('aria-pressed', String(other === button))
    }
    $('#price').textContent = money(prices[size])
  }
}
function renderBag() {
  let total = 0
  let boxes = 0
  $('#items').replaceChildren()
  for (const [pack, quantity] of bag) {
    const line = document.createElement('div')
    const label = document.createElement('span')
    label.textContent = '甜橙 ' + pack + ' 罐裝 × ' + quantity
    const cost = quantity * prices[pack]
    const price = document.createElement('strong')
    price.textContent = money(cost)
    const remove = document.createElement('button')
    remove.textContent = '移除'
    remove.setAttribute('aria-label', '移除 ' + pack + ' 罐裝')
    remove.onclick = () => {
      bag.delete(pack)
      renderBag()
      const next = $('#items button') || $('#back')
      next.focus()
    }
    line.append(label, price, remove)
    $('#items').append(line)
    total += cost
    boxes += quantity
  }
  $('#count').textContent = String(boxes)
  $('#bill').textContent = boxes ? '共 ' + boxes + ' 箱，合計 ' + money(total) : '購物袋還是空的。'
}
$('#cart').onclick = () => {
  renderBag()
  $('#bag').showModal()
}
$('#add').onclick = () => {
  bag.set(size, (bag.get(size) || 0) + 1)
  renderBag()
  $('#bag').showModal()
}
