// Independent local sites. Native links keep deep links and browser history usable on file://.
(() => {
  'use strict'
  const root = document.documentElement
  const pages = new Map([...document.querySelectorAll('[data-page]')].map(el => [el.dataset.page, el]))
  const title = document.title
  const menu = document.querySelector('[data-menu]')
  const setMenu = open => {
    if (!menu) return
    menu.setAttribute('aria-expanded', String(open))
    root.classList.toggle('menu-open', open)
  }
  if (menu) {
    menu.onclick = () => {
      const open = menu.getAttribute('aria-expanded') !== 'true'
      setMenu(open)
      if (open) document.querySelector('[data-nav] a').focus({preventScroll:true})
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) {
        setMenu(false)
        menu.focus()
      }
    })
    document.addEventListener('click', e => {
      if (!menu.contains(e.target)) setMenu(false)
    })
    document.addEventListener('focusin', e => {
      if (!menu.closest('header').contains(e.target)) setMenu(false)
    })
  }
  function render(initial = false) {
    const key = location.hash.slice(1)
    const anchor = document.getElementById(key || 'home')
    const current = pages.get(key) || anchor?.closest('[data-page]') || pages.get('home')
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
    setMenu(false)
    for (const page of pages.values()) page.hidden = page !== current
    const name = current.dataset.page
    root.dataset.view = name
    document.title = current.dataset.title ? current.dataset.title + ' · ' + title : title
    for (const link of document.querySelectorAll('a[href^="#"]')) {
      if (link.hash.slice(1) === name) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    document.dispatchEvent(new CustomEvent('siteview', {detail:name}))
    if (!initial || key) {
      const inner = !pages.has(key) && anchor && current.contains(anchor)
      const target = inner ? anchor : current
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1
      target.focus({preventScroll:true})
      if (inner) target.scrollIntoView()
      else window.scrollTo(0, 0)
    }
  }
  window.addEventListener('hashchange', () => render())
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]')
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (link.hash === location.hash) {
      event.preventDefault()
      render()
    }
  })
  document.querySelectorAll('[data-print]').forEach(button => {
    button.onclick = () => window.print()
  })
  render(true)
})()
