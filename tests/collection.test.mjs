import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile,stat} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright'

const source = fileURLToPath(new URL('../',import.meta.url))
const root = resolve(process.env.DESIGNWEAVE_COLLECTION || source)
const entry = pathToFileURL(join(root,'index.html')).href
const read = async name=>JSON.parse(await readFile(join(source,name),'utf8'))
const assets = name=>read('skills/designweave/assets/'+name+'.json')
const version = (await read('package.json')).version
const original = (await assets('cases')).entries
const extended = (await assets('extended-cases')).entries
const flags = (await assets('flagship-index')).entries
const specs = await assets('spec-examples')
const colors = await assets('palettes')
const chapters = ['index','requirements','architecture','interfaces','workflows','api','acceptance','changelog']
const results = ['all','site','spec','color']

async function open(t) {
  const browser=await chromium.launch({headless:true})
  const errors=[]
  t.after(async()=>{
    await browser.close()
    assert.deepEqual(errors,[])
  })
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.setDefaultTimeout(12000)
  page.on('pageerror',err=>errors.push([page.url(),err.message]))
  page.on('requestfailed',req=>{
    if (!req.failure()?.errorText.includes('ERR_ABORTED')) errors.push(req.url())
  })
  await page.route(/^https?:/,route=>{
    errors.push('External request '+route.request().url())
    return route.abort()
  })
  await page.goto(entry)
  await page.locator('html.ready').waitFor()
  return page
}

const cards = page=>page.locator('article').evaluateAll(items=>items.map(a=>({
  id:a.id,href:a.querySelector('.name').getAttribute('href'),
  quick:a.querySelector('.quick')?.getAttribute('href'),shot:a.querySelector('img')?.getAttribute('src')
})))
const select = (page,name)=>page.locator('[data-view="'+name+'"]').click()

test('Collection | both product return links and saved detail bookmarks go to the same site card',async t=>{
  const page=await open(t)
  for (const {id} of flags) {
    const card='#flag-'+id
    const target=entry+'?view=site'+card
    await page.goto(new URL('library/flagships/index.html#'+id,entry).href)
    await page.waitForURL(target)
    await page.locator(card+' .name').waitFor()
    assert.equal((await cards(page)).length,86)
    await page.locator(card+' .name').click()
    await page.locator('.gallery-link').waitFor()
    const links=await page.locator('.gallery-link,#lab a[href*="view=site"]').evaluateAll(list=>list.map(a=>a.href))
    assert.deepEqual(links,[target,target])
    await page.locator('.gallery-link').click()
    await page.waitForURL(target)
    await page.locator(card).waitFor()
    assert.ok(await page.locator(card).evaluate(a=>a.getBoundingClientRect().top<innerHeight&&a.getBoundingClientRect().bottom>0))
  }
})

test('Collection | one website per entry, native flows, reader chapters and palette identities',async t=>{
  const page=await open(t)
  assert.equal(await page.locator('#version').textContent(),'v'+version)
  const total=original.length+flags.length+specs.length+colors.entries.length
  assert.equal(total,222)
  const all=await cards(page)
  assert.equal(new Set(all.map(row=>row.id)).size,total)
  assert.equal(all.length,total)
  assert.deepEqual(await page.locator('.tabs button').evaluateAll(bs=>bs.map(b=>b.dataset.view)),results)
  const paths=new Set()
  await select(page,'site')
  const rows=await cards(page)
  assert.equal(rows.length,86)
  assert.equal(new Set(rows.map(row=>row.href)).size,86)
  assert.doesNotMatch(await page.locator('body').innerText(),/網站原版|進階操作|旗艦案例/)
  for (const {id} of original) {
    const href='examples/'+id+'/index.html', quick=href+'#workbench'
    const shot='examples/previews/'+id+'-desktop.webp'
    assert.deepEqual(rows.find(r=>r.id==='site-'+id),{id:'site-'+id,href,quick,shot})
    assert.equal((await page.locator('#site-'+id+' .quick').textContent()).trim(),extended.find(e=>e.id===id).task)
    paths.add(href)
    for (const prefix of ['examples/','examples/extended/']) for (const d of ['desktop','mobile'])
      paths.add(prefix+'previews/'+id+'-'+d+'.webp')
  }
  for (const f of flags) {
    await page.locator('#flag-'+f.id+' .cover').click()
    const base='library/flagships/'+f.id+'/'
    const href=base+'site/index.html'
    const links=await page.locator('#actions a').evaluateAll(as=>as.map(a=>a.getAttribute('href')))
    assert.deepEqual(links,[href,...f.actions.map(a=>href+'?task='+a.flow)])
    for (const mode of ['desktop','mobile','active','error']) paths.add(base+'previews/'+mode+'.webp')
    paths.add(href)
    await page.keyboard.press('Escape')
  }
  await select(page,'spec')
  assert.equal((await cards(page)).length,16)
  for (const {layout} of specs) {
    const base='gallery/specs/'+layout+'/'
    await page.locator('#'+layout+' .cover').click()
    const links=await page.locator('#actions a').evaluateAll(as=>as.map(a=>a.getAttribute('href')))
    assert.deepEqual(links,chapters.map(p=>base+p+'.html'))
    for (const p of links) paths.add(p)
    for (const mode of ['desktop','mobile']) paths.add('docs/planning/spec/previews/'+layout+'-'+mode+'.webp')
    await page.locator('#close').click()
  }
  await select(page,'color')
  assert.deepEqual((await cards(page)).map(a=>a.id),colors.entries.map(c=>'color-'+c.id))
  assert.ok(await page.locator('#screens').isHidden())
  for (const path of paths) assert.ok((await stat(fileURLToPath(new URL(path,entry)))).isFile(),path)
})

test('Collection | cross-category discovery, return navigation, saves, keyboard and empty results',async t=>{
  const page=await open(t)
  const search=page.locator('#query')
  const ids=async()=> (await cards(page)).map(a=>a.id)
  await page.keyboard.press('/')
  assert.ok(await search.evaluate(n=>n===document.activeElement))
  await search.fill('交班')
  const matches=await ids()
  for (const id of ['site-beacon','flag-ops','SP-07']) assert.ok(matches.includes(id))
  await page.locator('#SP-07 .mark').click()
  await page.locator('#SP-07 .name').click()
  assert.equal(await page.locator('html').getAttribute('data-layout'),'SP-07')
  await page.goBack()
  assert.equal(await search.inputValue(),'交班')
  assert.deepEqual(await ids(),matches)
  await search.fill('sPeC')
  assert.equal((await ids()).length,16)
  await search.fill('游標有效')
  assert.deepEqual(await ids(),['SP-06'])
  await search.fill('ＳＰ０６')
  assert.deepEqual(await ids(),['SP-06'])
  await page.locator('#SP-06 .quick').click()
  assert.ok(page.url().endsWith('/SP-06/workflows.html'))
  await page.locator('footer a[href*="?view=spec"]').first().click()
  assert.ok(page.url().endsWith('?view=spec#SP-06'))
  await page.locator('#SP-07 .cover').click()
  await page.keyboard.press('ArrowRight')
  const second=(await ids())[1]
  assert.equal(await page.locator('#actions .primary').getAttribute('href'),'gallery/specs/'+second+'/index.html')
  await page.keyboard.press('Escape')
  await page.waitForFunction(id=>document.activeElement===document.querySelector('#'+id+' .cover'),second)
  await select(page,'all')
  await page.locator('#saved').click()
  assert.deepEqual(await ids(),['SP-07'])
  await page.reload()
  assert.deepEqual(await ids(),['SP-07'])
  await page.locator('.mark').click()
  assert.equal(await page.locator('#empty h2').innerText(),'還沒有收藏')
  await page.locator('#empty button').click()
  await search.fill('<img src=bad onerror=alert(1)>')
  assert.equal((await ids()).length,0)
  assert.equal(await page.locator('#empty h2').innerText(),'找不到符合的案例')
  await page.locator('#reset').click()
  await select(page,'site')
  await page.selectOption('#series',{label:'伺服器監控'})
  assert.equal((await ids()).length,6)
  assert.ok((await ids()).includes('flag-ops'))
  await search.fill('server 交班')
  assert.deepEqual((await ids()).sort(),['flag-ops','site-beacon'])
  await page.locator('#site-beacon .name').click()
  await page.locator('html[data-site="beacon"]').waitFor()
  await page.goBack()
  assert.deepEqual((await ids()).sort(),['flag-ops','site-beacon'])
  await page.locator('#site-beacon .quick').click()
  assert.ok(page.url().endsWith('/examples/beacon/index.html#workbench'))
  await page.locator('dw-workbench .ops-chart').waitFor()
  for(const old of ['advanced','flag']) {
    await page.goto(entry+'?view='+old+'&device=mobile&q=server')
    await page.locator('html.ready').waitFor()
    assert.equal(new URL(page.url()).searchParams.get('view'),'site')
    assert.equal(await search.inputValue(),'server')
    for (const id of ['site-beacon','flag-ops']) assert.ok((await ids()).includes(id))
    assert.equal(await page.locator('[data-screen=mobile]').getAttribute('aria-pressed'),'true')
  }
})

test('Collection | mobile, desktop, print and light/dark palette values',async t=>{
  const page=await open(t)
  const search=page.locator('#query')
  const checkWidth=async width=>{
    await page.setViewportSize({width,height:844})
    const failures=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('.bar-inner, .tabs, .head, article, dialog[open], .info, #visual')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.className))
    assert.equal(failures.length,0,'Overflow at '+width+' '+failures.slice(0,5).join(','))
  }
  for (const width of [320,375,390,701,768,821,1061,1280,1440]) await checkWidth(width)
  await checkWidth(320)
  await page.click('[data-screen="mobile"]')
  await search.fill('brine')
  await page.locator('#site-brine .cover').click()
  assert.equal(await page.locator('#full img').getAttribute('src'),'examples/previews/brine-mobile.webp')
  await page.getByRole('button',{name:'潮時課表',exact:true}).click()
  assert.equal(await page.locator('#full img').getAttribute('src'),'examples/extended/previews/brine-mobile.webp')
  await checkWidth(320)
  await page.keyboard.press('Escape')
  await search.fill('海松綠')
  const palette=colors.entries.find(c=>c.id==='cedar-sand')
  await page.locator('#color-cedar-sand .cover').click()
  const values=()=>page.locator('.tokens code').allTextContents()
  assert.deepEqual(await values(),palette.colors[0])
  await page.getByRole('button',{name:'深色',exact:true}).click()
  assert.deepEqual(await values(),palette.colors[1])
  await checkWidth(320)
  await page.keyboard.press('Escape')
  await search.fill('#1C5144')
  assert.ok(await page.locator('#color-cedar-sand').count())
  await search.fill('Spec')
  await page.emulateMedia({media:'print'})
  assert.ok(await page.locator('.tabs').isHidden())
  assert.equal(await page.locator('article:visible').count(),16)
})

test('Collection | open every published entry, flagship scenario and Spec chapter offline',
  {skip:process.env.DESIGNWEAVE_GALLERY_ALL!=='1',timeout:300000},async t=>{
    const page=await open(t)
    for (const {id} of original) {
      await page.goto(new URL('examples/'+id+'/index.html',entry).href)
      assert.ok((await page.title()).length>0 && (await page.locator('body').innerText()).trim().length>0,id)
    }
    for (const {id} of extended) {
      await page.goto(new URL('examples/extended/index.html?case='+id,entry).href)
      await page.waitForURL(url=>url.pathname.endsWith('/examples/'+id+'/index.html') && url.hash==='#workbench')
      await page.locator('dw-workbench #workspace h1').waitFor()
      assert.equal(await page.locator('html').getAttribute('data-site'),id)
      assert.ok((await page.locator('#workspace').innerText()).trim().length>0,id)
    }
    for (const f of flags) for (const a of f.actions) {
      await page.goto(new URL('library/flagships/'+f.id+'/site/index.html?task='+a.flow,entry).href)
      assert.ok((await page.locator('#tasks').textContent()).includes(a.flow),a.flow)
      assert.ok((await page.locator('h1').first().innerText()).trim(),a.flow)
    }
    for (const {layout,title} of specs) for (const name of chapters) {
      await page.goto(new URL('gallery/specs/'+layout+'/'+name+'.html',entry).href)
      assert.equal(await page.locator('html').getAttribute('data-layout'),layout)
      assert.ok((await page.title()).includes(title),layout+'/'+name)
      assert.equal(await page.locator('a[aria-current="page"]').first().getAttribute('href'),name+'.html')
      assert.ok((await page.locator('main').innerText()).trim().length>0,layout+'/'+name)
    }
    await page.goto(new URL('gallery/specs/index.html#flowcharts',entry).href)
    await page.locator('input[type="search"]').fill('游標有效')
    assert.equal(await page.locator('article:visible').count(),1)
    await page.locator('article:visible a[href^="SP-06/workflows.html#"]').first().click()
    assert.ok(page.url().includes('/SP-06/workflows.html#'))
  })
