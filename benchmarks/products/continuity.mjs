// Read both sides of the handoff independently. The historical option must fail at known fields.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {step} from '../../skills/designweave/scripts/check.mjs'

const root=resolve(process.argv[2]||'.'),historical=process.argv.includes('--baseline')
const browser=await chromium.launch({args:['--mute-audio']})
const entry=id=>pathToFileURL(join(root,'examples',id,'index.html')).href
const errors=[]
try{
  for(const width of [1440,390]){
    const p=await browser.newPage({offline:true,locale:'zh-TW',viewport:{width,height:width===390?844:900},reducedMotion:'reduce'})
    p.setDefaultTimeout(6000)
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected network')})
    const enter=async()=>{
      const a=p.locator('[data-work-link]:visible,dw-next .dw-task:visible').first()
      if(!await a.count()&&await p.locator('[data-menu]').isVisible())await p.click('[data-menu]')
      await a.click()
      await p.locator('dw-workbench #workspace h1').waitFor()
    }
    await p.goto(entry('filters'))
    await p.locator('tbody a').first().click()
    await p.waitForSelector('#order')
    await p.getByRole('link',{name:'回到查詢結果'}).click()
    await enter()
    const batch=await p.locator('dw-workbench .stock-list tbody tr').evaluateAll(els=>els.map(row=>Array.from(row.cells,c=>c.innerText.trim())))
    assert.ok(batch.length>=12)
    const wanted=Array.from({length:12},(_,i)=>'T-'+String(i*2+1).padStart(3,'0'))
    const misses={item:0,qty:0}
    await p.goto(entry('filters'))
    for(const id of wanted){
      const [,store,item,qty,total]=batch.find(r=>r[0]===id)
      await p.getByRole('link',{name:id,exact:true}).click()
      await p.waitForSelector('#order')
      const get=selector=>p.locator('[data-page=detail] '+selector).first().innerText()
      assert.ok((await get('#order')).endsWith(id))
      assert.equal(await get('#store'),store+'門市')
      assert.equal(await get('#amount'),total)
      if(await get('dd')!==item)misses.item++
      if(parseInt(await get('#units'),10)!==parseInt(qty,10))misses.qty++
      await p.getByRole('link',{name:'回到查詢結果'}).click()
    }
    assert.deepEqual(misses,historical?{item:12,qty:11}:{item:0,qty:0})
    for(const [id,left,old,current] of [['cutline','00:00:16:00','00:48','400 格'],['counter','#101','#0837','#101']]){
      await p.goto(entry(id))
      const plan=JSON.parse(await readFile(new URL('../../examples/'+id+'/check.json',import.meta.url)))
      for(const item of plan.cases[0].steps)await step(p,item,6000)
      assert.ok((await p.locator('main:visible').first().innerText()).includes(left))
      await enter()
      const content=await p.locator('dw-workbench #workspace').innerText()
      const expect=historical?old:current
      assert.ok(content.includes(expect),id+' missing '+expect+' in '+content.slice(0,230))
    }
    if(!historical){
      // Relay keeps draft assignments until the board actually reassigns that card.
      await p.goto(entry('relay'))
      const shortcut=p.locator('dw-next [data-home-field=who0]')
      const owner=i=>p.locator('dw-workbench [data-field=who'+i+']')
      const back=p.locator('dw-workbench .product.return')
      await shortcut.selectOption('1')
      await enter()
      assert.equal(await owner(0).inputValue(),'1','REL-21 handoff')
      await owner(2).selectOption('3')
      await back.click()
      assert.equal(await shortcut.inputValue(),'1','REL-21 draft after return')
      await enter()
      assert.equal(await owner(2).inputValue(),'3','REL-19 draft after return')
      await back.click()
      await p.locator('[data-page=home] a.primary[href="#board"]').click()
      await p.locator('#items a:has-text("REL-21")').first().click()
      assert.equal(await p.locator('#assignee').inputValue(),'若庭','draft must not change live owner')
      await p.locator('#assignee').selectOption('小瑜')
      await p.locator('#change button').click()
      await p.waitForSelector('html[data-view=board]')
      await enter()
      assert.equal(await owner(0).inputValue(),'2','board reassignment takes precedence on REL-21')
      assert.equal(await owner(2).inputValue(),'3','retain draft on unrelated REL-19')
      await back.click()
      assert.ok((await p.locator('#items a:has-text("REL-21")').first().innerText()).includes('小瑜'))
    }
    console.log(width,{misses,mode:historical?'observed historical faults':'current values'})
    await p.close()
  }
}finally{await browser.close()}
assert.deepEqual(errors,[])
