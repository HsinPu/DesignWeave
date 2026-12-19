import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdtemp,mkdir,copyFile,rm} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {main} from '../skills/designweave/scripts/spec.mjs'
import {resolveContext} from '../skills/designweave/scripts/spec-context.mjs'
import {directory,verifyGallery} from '../skills/designweave/scripts/flagships.mjs'
import {mapping} from '../benchmarks/flagships/palettes.mjs'
import {original,testPage} from '../benchmarks/flagships/replay.mjs'
import {measure} from '../benchmarks/flagships/focus.mjs'

// Exercise the separate five-product download in its actual directory layout.
async function standalone(t){
  const root=await mkdtemp(join(tmpdir(),'dw-five-'))
  t.after(()=>rm(root,{recursive:true,force:true,maxRetries:3}))
  const dir=join(root,'flagships')
  const pack=await (await directory()).read('flagship-pack.json')
  for(const name of Object.keys(pack.files)){
    const out=join(dir,name)
    await mkdir(dirname(out),{recursive:true})
    await copyFile(name==='LICENSE'?name:join(original,name),out)
  }
  assert.equal((await verifyGallery(dir)).status,'verified-files')
  return pathToFileURL(join(dir,'index.html')).href
}

test('Flagship references | SP-07 validates both catalogs and keeps untested references separate',async()=>{
  const dir=join(await mkdtemp(join(tmpdir(),'dw-refs-')),'spec')
  await main(['init',dir,'--flagship','ops-02:missing','--flagship','ai-02:load-failed','--case','beacon:start','--palette','deep-tide'])
  const source=JSON.parse(await readFile(join(dir,'data/spec.json')))
  assert.equal(source.layout,'SP-07')
  assert.equal(source.flagships.items.length,2)
  assert.deepEqual(source.acceptance,[])
  const html=await readFile(join(dir,'index.html'),'utf8')
  for(const s of ['ops.device-sample@1.1.0','ai-02 · load-failed','引用時為未測','beacon','deep-tide'])assert.ok(html.includes(s),s)
  await main(['check',dir])
  for(const q of [{flow:'ops-03'},{state:'wrong'},{version:'1.3.0'},{version:'1.0.0',pattern:'ops.device-sample@1.0.0'},{pattern:'ops.forged@1.0.0'},{passed:true}]){
    const bad=structuredClone(source)
    Object.assign(bad.flagships.items[0],q)
    await assert.rejects(resolveContext(bad))
  }
  await assert.rejects(main(['init',dir+'-out','--flagship','ai-01:missing']),/state/)
  await assert.rejects(main(['init',dir+'-bad','--flagship','ai-01:cancelled','--flagship','ai-01:cancelled']),/duplicate/)
})

test('Flagship gallery | 20 decoded original states, 25 live deep links, bilingual search and zoom',async t=>{
  const at=await standalone(t)
  const db=await directory()
  const browser=await chromium.launch()
  try{
    for(const width of [390,1440]){
      const p=await browser.newPage({offline:true,viewport:{width,height:844}})
      p.setDefaultTimeout(5000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('requestfailed',r=>errors.push(r.url()))
      await p.goto(at)
      await p.fill('#search','zzzz')
      assert.ok(await p.isVisible('#empty'))
      await p.click('#clear')
      for(const [q,id] of [['timeline','cut'],['顯存','ops'],['modelbay','ai'],['退回','admin']]){
        await p.fill('#search',q)
        assert.equal(await p.locator('#series a[href="#'+id+'"]').count(),1)
      }
      await p.fill('#search','')
      for(const {id} of db.index.entries){
        const item=await db.product(id)
        await p.click('#series a[href="#'+id+'"]')
        await p.locator('article h2').filter({hasText:item.name}).waitFor()
        for(const shot of ['desktop','mobile','active','error']){
          await p.click('[data-shot="'+shot+'"]')
          const data=await p.locator('.frame img').evaluate(async el=>{
            await el.decode()
            return [el.alt,el.naturalWidth,el.naturalHeight,document.documentElement.scrollWidth<=innerWidth+1]
          })
          assert.ok(data[0].startsWith(item.name))
          assert.deepEqual(data.slice(1),shot==='mobile'?[390,844,true]:[1440,900,true])
          await p.press('.frame','Enter')
          assert.ok(await p.isVisible('dialog[open] img'))
          await p.keyboard.press('Escape')
        }
        const links=await p.locator('a.flow').evaluateAll(a=>a.map(n=>n.href))
        assert.equal(links.length,5)
        for(const [i,path] of links.entries()){
          const flow=item.patterns[i]
          assert.equal(path,new URL(id+'/site/index.html?task='+flow.flow,at).href)
          if(width===390){
            const tab=await browser.newPage({offline:true,viewport:{width,height:844}})
            await tab.goto(path)
            assert.equal(await tab.locator('.gallery-link').evaluate(a=>a.href),at+'#'+id)
            assert.equal(await tab.locator('body').getAttribute('data-view'),flow.context.start,flow.flow)
            assert.ok(flow.context.roles.includes(await tab.locator('#role').inputValue()),flow.flow)
            await tab.close()
          }
        }
      }
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
})
test('Flagship colors | derive 1200 verified mappings and preserve task data across both themes and reset',async()=>{
  const {rows,samples}=await mapping(original)
  assert.equal(rows.length,1200)
  const browser=await chromium.launch()
  try{
    const api=await testPage(browser,original,'ai',{width:390,height:844,task:'ai-02'})
    const {p,$,hit}=api
    await p.fill('#draft','測試原工作狀態')
    await p.click('.lab-btn')
    assert.equal(await $('#palette option').count(),121)
    await p.selectOption('#palette',samples[2])
    await hit('dismiss')
    await hit('theme')
    await p.reload()
    assert.equal(await $('#draft').inputValue(),'測試原工作狀態')
    assert.equal(await $('body').getAttribute('data-palette'),samples[2])
    assert.equal(await $('body').getAttribute('data-theme'),'dark')
    await p.click('.lab-btn')
    await hit('reset')
    await p.waitForFunction(()=>document.body.dataset.palette===''&&document.body.dataset.theme==='light')
    await p.reload()
    assert.notEqual(await $('#draft').inputValue(),'測試原工作狀態')
    assert.equal(await $('body').getAttribute('style'),null)
    await api.done()
  }finally{await browser.close()}
})

import {cross} from '../benchmarks/flagships/mixed.mjs'
import {recommend} from '../skills/designweave/scripts/flagships.mjs'
import {validateProduct} from '../skills/designweave/scripts/flagship-data.mjs'

test('Flagship adoption | remove each of two independent rules across three directions and two widths',async()=>{
  assert.deepEqual(await cross(),{directions:3,removed:12})
})
test('Flagship data | roles, unknown states, shared groups, unresolved dependencies and cycles cannot qualify',async()=>{
  const q={enabled:true,mode:'redesign',needs:[{id:'N1',flow:'ops-05',text:'維護'}]}
  for(const opt of [{roles:['owner']},{states:['not-a-state']},{slots:[]}]){
    const r=await recommend({...q,...opt})
    assert.equal(r.use.length,0)
    assert.equal(r.blocked,true)
  }
  const yes=await recommend({...q,roles:['admin'],states:['scheduled']})
  assert.equal(yes.use[0].flow,'ops-05')
  const conflict=await recommend({...q,needs:[{id:'N1',flow:'ai-03',text:'串流'},{id:'N2',flow:'ai-04',text:'分支'}]})
  assert.ok(conflict.blocked&&conflict.rejected.some(x=>x.reason==='shared-role'))
  const data=await (await directory()).product('ops')
  const [a,b]=data.patterns
  a.context.dependencies=['ops.unknown@1.0.0']
  assert.throws(()=>validateProduct(data),/dependency/)
  a.context.dependencies=[b.id+'@'+b.revision]
  assert.doesNotThrow(()=>validateProduct(data))
  b.context.dependencies=[a.id+'@'+a.revision]
  assert.throws(()=>validateProduct(data),/cycle/)
})

test('Flagship status | notices keep focused controls and recovery actions visible after redraws',async()=>{
  const browser=await chromium.launch()
  try{
    const failures=[]
    for(const [task,width,height,op] of [
      ['ops-03',390,844,'ack'],['work-03',1440,900,'retry'],
      ['admin-04',1024,768,'approve'],['admin-04',390,844,'approve'],
      ['cut-01',390,844,'place-clip'],['cut-03',390,844,'trim-end'],['cut-05',390,844,'queue']
    ]){
      const id=task.split('-')[0],{cases}=await import('../benchmarks/flagships/'+id+'.mjs')
      const t=await testPage(browser,original,id,{task,width,height,theme:'light'})
      let checks=0
      try{
        const hit=t.hit
        t.hit=async(...args)=>{
          await hit(...args)
          if(args[0]!==op)return
          checks++
          const measured=await measure(t.p)
          if(measured.issues.length)failures.push([task,width,checks,measured.issues])
          const problem=await t.p.evaluate(op=>{
            const toast=document.querySelector('#notice'),alert=document.querySelector('main [role=alert]')
            const a=document.activeElement,n=toast.getBoundingClientRect()
            const overlap=b=>n.height&&b.height&&n.top<b.bottom&&n.bottom>b.top&&n.left<b.right&&n.right>b.left
            if(op==='ack'){
              const rows=[...document.querySelectorAll('[data-do=ack]')]
              if(rows.some(x=>overlap(x.getBoundingClientRect())))return 'notice covers event'
              return ''
            }
            if(op==='place-clip'&&document.body.dataset.view==='timeline')return a.id==='content'?'':'lost timeline'
            if(op==='retry'&&a.id!=='open-W-09')return 'lost card'
            if(op!=='retry'&&a.dataset.do!==op)return 'lost action'
            if(op==='trim-end'&&alert){
              const b=alert.getBoundingClientRect()
              if(b.top<0||b.bottom>innerHeight)return 'hidden error'
            }
            if(['retry','queue'].includes(op)&&!toast.innerText)return 'missing status'
            return ''
          },op)
          if(problem)failures.push([task,width,checks,problem])
        }
        await cases[task].run(t,value=>assert.equal(value,true))
        assert.ok(checks>0)
        await t.done()
      }finally{await t.p.close()}
    }
    assert.deepEqual(failures,[])
  }finally{await browser.close()}
})

test('Flagship viewport | catch a transient message masking focus even when it allows clicks through',async()=>{
  const browser=await chromium.launch()
  try{
    const {p}=await testPage(browser,original,'ops',{width:390,height:844,task:'ops-03'})
    const ack=p.locator('[data-do=ack]').first()
    await ack.focus()
    assert.deepEqual((await measure(p)).issues,[])
    await p.addStyleTag({content:'#notice:not(:empty){inset:0!important;max-width:none;width:auto;transform:none}'})
    await p.evaluate(()=>{document.querySelector('#notice').textContent='假設通知蓋住焦點'})
    const actual=await measure(p)
    assert.ok(actual.issues.includes('focus-covered'))
    assert.ok(actual.issues.includes('control-obscured'))
    await p.evaluate(()=>{document.querySelector('#notice').textContent=''})
    assert.deepEqual((await measure(p)).issues,[])
  }finally{await browser.close()}
})

test('Flagship gallery | a pending link keeps the zoom opener and history cannot leave the wrong original open',async t=>{
  const at=await standalone(t)
  const browser=await chromium.launch()
  try{
    for(const width of [320,1440]){
      const p=await browser.newPage({offline:true,viewport:{width,height:844}})
      p.setDefaultTimeout(8000)
      await p.goto(at)
      await p.fill('#search','Ledgerly')
      // The filtered product is already visible. Open the detail before the queued hashchange.
      await p.evaluate(()=>{
        addEventListener('hashchange',()=>{window.linkArrived=true},{once:true})
        document.querySelector('nav a[href="#admin"]').click()
        const frame=document.querySelector('.frame')
        frame.focus()
        frame.click()
      })
      await p.waitForFunction(()=>window.linkArrived)
      await p.locator('dialog[open] img[src^="admin/"]').waitFor()
      await p.keyboard.press('Escape')
      await p.locator('dialog[open]').waitFor({state:'hidden'})
      assert.equal(await p.locator('.frame:focus').count(),1)
      await p.fill('#search','')
      await p.click('nav a[href="#cut"]')
      await p.locator('h2',{hasText:'Takeframe'}).waitFor()
      await p.locator('.frame').press('Enter')
      await p.locator('dialog[open] img[src^="cut/"]').waitFor()
      await p.goBack()
      await p.locator('h2',{hasText:'Ledgerly'}).waitFor()
      assert.equal(await p.locator('dialog[open]').count(),0)
      assert.equal(await p.locator('nav a[href="#admin"]:focus').count(),1)
      await p.close()
    }
  }finally{await browser.close()}
})
