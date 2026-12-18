import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {parse,validateSpec,emptySpec,layouts} from '../skills/designweave/scripts/spec-model.mjs'
import {pages} from '../skills/designweave/scripts/spec-view.mjs'
import {examples,renderSpec} from '../skills/designweave/scripts/spec-render.mjs'

test('sixteen independent layouts have navigable details, printable chapters and safe interactive examples',async t=>{
  const root=await mkdtemp(join(tmpdir(),'dw-views-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const browser=await chromium.launch()
  t.after(()=>browser.close())
  const p=await browser.newPage({offline:true,acceptDownloads:true,locale:'zh-TW'})
  p.setDefaultTimeout(4000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  for(const s of await examples()){
    const id=s.layout
    const files=renderSpec(s)
    for(const [file,data] of Object.entries(files)){
      const path=join(root,id,file)
      await mkdir(dirname(path),{recursive:true})
      await writeFile(path,data)
    }
    const href=pathToFileURL(join(root,id,'index.html')).href
    for(const key of Object.keys(pages)){
      await p.goto(new URL(key+'.html',href).href)
      assert.equal(await p.locator('[aria-current]').textContent(),'0'+(Object.keys(pages).indexOf(key)+1)+pages[key])
      const links=await p.locator('a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))
      for(const link of links){
        const [file,fragment]=link.split('#')
        const target=files[file||key+'.html']
        assert.ok(target&&(!fragment||target.includes('id="'+fragment+'"')),id+' '+key+' '+link)
      }
      for(const width of [320,390,1440]){
        await p.setViewportSize({width,height:900})
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' '+key+' '+width)
      }
    }
    await p.goto(href)
    await p.setViewportSize({width:390,height:844})
    assert.ok(await p.locator('.rail nav').isHidden())
    await p.locator('.chapters').press('Enter')
    assert.ok(await p.locator('.rail nav').isVisible())
    await p.keyboard.press('Escape')
    assert.ok(await p.locator('.rail nav').isHidden())
    assert.ok(await p.locator('.hero').evaluate(e=>e.getBoundingClientRect().top<225))
    await p.setViewportSize({width:1440,height:900})
    assert.ok((await p.pdf({format:'A4'})).length>6000)
    if(id==='SP-01'||id==='SP-04'){
      const panel=p.locator('[data-prototype]').first()
      assert.equal(await p.locator('[data-for]:visible').count(),s.requirements.length)
      await panel.locator('[data-pick]').nth(1).focus()
      await p.keyboard.press('Enter')
      assert.equal(await panel.locator('[data-for]:visible').count(),1)
      assert.match(await panel.locator('[data-for]:visible').innerText(),/FR-02/)
      assert.ok(await panel.locator('[data-for]:visible .inspection').isVisible())
      await panel.locator('[data-all]').click()
      assert.equal(await p.locator('[data-for]:visible').count(),s.requirements.length)
    }else if(id==='SP-02'){
      assert.ok(await p.isDisabled('[data-export]'))
      await p.fill('textarea','  ')
      assert.ok(await p.isDisabled('[data-export]'))
      const change='候補 "<script>0</script>" & 保留'
      await p.fill('textarea',change)
      assert.equal(await p.locator('[data-out=rule]').textContent(),change)
      await p.selectOption('[data-choose]','FR-02')
      await p.fill('[data-field=title]','新名稱')
      await p.click('[data-discard]')
      const [download]=await Promise.all([p.waitForEvent('download'),p.click('[data-export]')])
      const saved=validateSpec(parse(await readFile(await download.path())))
      assert.equal(saved.phase,'draft')
      assert.equal(saved.version,'0.4.1')
      assert.equal(saved.requirements[0].rule,change)
      assert.deepEqual(saved.requirements.slice(1),s.requirements.slice(1))
      assert.deepEqual(parse(await readFile(join(root,id,'data/spec.json'))),s)
    }else if(id==='SP-05'){
      await p.click('[data-mode=map]')
      const step=text=>p.locator('[data-actions] button').filter({hasText:text}).click()
      await step('提交申請')
      await step('缺少證明')
      await step('補齊資料')
      await step('核准')
      assert.equal(await p.innerText('[data-current]'),'已核准')
      await p.click('[data-reset]')
      assert.equal(await p.innerText('[data-current]'),'草稿')
    }else if(id==='SP-08'){
      await p.locator('.clauses nav a').last().click()
      assert.ok(p.url().endsWith('#rule-FR-08'))
    }
  }
  for(const id of Object.keys(layouts)){
    const data=renderSpec(emptySpec({layout:id,title:'</script><script>alert(1)</script>'}))
    assert.ok(!data['index.html'].includes('<script>alert(1)'))
  }
  assert.deepEqual(errors,[])
})
