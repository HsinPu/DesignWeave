const form = document.querySelector('form')
const kind = document.querySelector('#kind')
const result = document.querySelector('#result')
const error = document.querySelector('#error')
const fields = [...form.querySelectorAll('[required]')]

function clearFeedback() {
  result.textContent = ''
  error.textContent = ''
  fields.forEach(field => {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  })
}

document.querySelectorAll('[data-kind]').forEach(link => {
  link.addEventListener('click', () => {
    kind.value = link.dataset.kind
    clearFeedback()
  })
})
form.addEventListener('input', clearFeedback)
form.addEventListener('submit', event => {
  event.preventDefault()
  clearFeedback()
  const missing = fields.find(field => !field.value.trim())
  if (missing) {
    error.textContent = '請填寫' + missing.labels[0].textContent + '。'
    missing.setAttribute('aria-invalid', 'true')
    missing.setAttribute('aria-describedby', 'error')
    missing.focus()
    return
  }
  result.textContent = '已完成模擬詢問・' + kind.selectedOptions[0].textContent + '，未寄送。'
  result.scrollIntoView({ block: 'nearest' })
})
