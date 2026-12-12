import { comparePixels } from '../skills/designweave/scripts/check.mjs'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { chromium } from 'playwright'

export const root = fileURLToPath(new URL('../examples/ledger/', import.meta.url))
const paths = ['orders.html', 'customers.html', 'ledger.css', 'ledger.js']
const ids = {orders: ['O-01', 'O-03'], customers: ['C-01']}
const sizes = [[320, 740], [390, 844], [1440, 900]]
export const hash = text => createHash('sha256').update(text).digest('hex')
export async function fixture(dir = root) {
  const files = {}
  for (const name of paths) files[name] = (await readFile(join(dir, name), 'utf8')).replaceAll('\r\n','\n')
  return files
}

// Independently alter the input, never the assertions or the reference images.
export function variant(source, fault) {
  const f = {...source}
  switch (fault) {
    case 'correct': break
    case 'overflow':
      f['ledger.css'] = f['ledger.css'].replace('overflow-wrap:anywhere', 'white-space:nowrap')
      break
    case 'overlay':
      f['ledger.css'] += '\nmain::after {content:""; position:fixed; inset:0; z-index:5}'
      break
    case 'empty':
      f['ledger.js'] = f['ledger.js'].replace("['id', ...ids].join('\\n')", "''")
      break
    case 'extra':
      f['ledger.js'] = f['ledger.js'].replace('const ids = selected()', "const ids = selected().concat('O-02')")
      break
    case 'duplicate':
      f['ledger.js'] += "\nbutton.addEventListener('keydown', e => { if(e.key === 'Enter') send() })"
      break
    case 'customer':
      f['ledger.css'] += '\n[data-page=customers] button {visibility:hidden}'
      break
    case 'restyle':
      f['ledger.css'] += '\n[data-page=customers] header {background:purple}'
      break
    default: throw Error('Unknown fault '+fault)
  }
  return f
}

export async function offlinePage(browser, files, width, height) {
  const context = await browser.newContext({locale:'zh-TW', timezoneId:'Asia/Taipei',
    viewport:{width,height}, deviceScaleFactor:1, serviceWorkers:'block', acceptDownloads:false})
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    const file = url.pathname.slice(1)
    if (url.origin !== 'https://fixture.test' || !Object.hasOwn(files, file)) return route.abort()
    const type = {html:'text/html',css:'text/css',js:'text/javascript'}[file.split('.').pop()]
    return route.fulfill({body:files[file], contentType:type+'; charset=utf-8',
      headers:{'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'"}})
  })
  const page = await context.newPage()
  page.setDefaultTimeout(2500)
  return page
}

async function exercise(browser, files, spec, reference, dir) {
  const {pageName, width, height, input} = spec
  const name = [pageName, width, input].join('-')
  const result = {...spec, name, errors:[], outputs:[]}
  const page = await offlinePage(browser, files, width, height)
  const error = code => { if (!result.errors.includes(code)) result.errors.push(code) }
  page.on('pageerror', () => error('script'))
  try {
    await page.exposeFunction('recordCSV', csv => result.outputs.push(csv))
    await page.addInitScript(() => {
      document.addEventListener('ledger:export', event => window.recordCSV(event.detail))
    })
    await page.goto('https://fixture.test/'+pageName+'.html')
    await page.evaluate(() => document.fonts.ready)
    const button = page.getByRole('button',{name:'匯出',exact:true})
    if (await button.count() !== 1) { error('missing'); return result }
    const geometry = await button.evaluate(el => {
      const {left, top, right, bottom} = el.getBoundingClientRect()
      const hit = document.elementFromPoint((left+right)/2, (top+bottom)/2)
      return {left,top,right,bottom,scrollWidth:document.documentElement.scrollWidth,
        hit: el.contains(hit), title:document.querySelector('h1').getBoundingClientRect().toJSON()}
    })
    result.geometry = geometry
    if (geometry.left < 0 || geometry.top < 0 || geometry.right > width ||
        geometry.bottom > height || geometry.scrollWidth > width) error('bounds')
    if (!geometry.hit) error('hit')
    const shot = await page.screenshot({animations:'disabled'})
    result.image = hash(shot)
    Object.defineProperty(result,'capture',{value:shot})
    if (dir) await writeFile(join(dir, name+'.png'), shot)
    if (reference && (pageName === 'customers' || width === 1440)) {
      const base = reference.find(test => test.name === name)
      if (result.image !== base.image) {
        const diff=await comparePixels(browser,base.capture,shot)
        result.pixels=diff
        if (!diff.equal) error('visual')
      }
      if (JSON.stringify(geometry) !== JSON.stringify(base.geometry)) error('position')
    }
    if (input === 'keyboard') {
      for (let i=0; i<8 && !await button.evaluate(el => el === document.activeElement); i++)
        await page.keyboard.press('Tab')
      const focus = await button.evaluate(el => {
        const s = getComputedStyle(el)
        return el === document.activeElement && el.matches(':focus-visible') &&
          s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 &&
          s.outlineColor !== 'rgba(0, 0, 0, 0)'
      })
      if (!focus) { error('focus'); return result }
      await page.keyboard.press('Enter')
    } else {
      try { await button.click({timeout:750}) }
      catch { error('click'); return result }
    }
    try { await page.waitForFunction(() => document.querySelector('#export').getAttribute('aria-busy') === 'false') }
    catch { error('pending') }
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    if (result.outputs.length !== 1) error('count')
    for (const csv of result.outputs) {
      if (typeof csv !== 'string' || csv.replaceAll('\r\n','\n') !== ['id',...ids[pageName]].join('\n')) error('content')
    }
    if (dir) await page.screenshot({path:join(dir,name+'-after.png'),animations:'disabled'})
  } finally { await page.context().close() }
  return result
}

export async function score(browser, files, reference, dir) {
  if (dir) await mkdir(dir, {recursive:true})
  const specs = Object.keys(ids).flatMap(pageName => sizes.flatMap(([width,height]) =>
    ['mouse','keyboard'].map(input => ({pageName,width,height,input}))))
  const tests = []
  for (let i=0;i<specs.length;i+=3) {
    tests.push(...await Promise.all(specs.slice(i,i+3).map(spec => exercise(browser,files,spec,reference,dir))))
  }
  const report = {status:tests.some(t => t.errors.length) ? 'failed' : 'passed',
    chromium:browser.version(), source:hash(JSON.stringify(files)), tests}
  if (dir) await writeFile(join(dir,'results.json'), JSON.stringify(report,null,2)+'\n')
  return report
}

export async function withBrowser(job, options={}) {
  let browser
  try { browser = await chromium.launch({headless:true,...options}) }
  catch (err) { return {status:'unverified', reason:err.message.split('\n')[0]} }
  try { return await job(browser) } finally { await browser.close() }
}
