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
      const plan=JSON.parse(await readFile(join(root,'examples',id,'check.json')))
      for(const item of plan.cases[0].steps)await step(p,item,6000)
      assert.ok((await p.locator('main:visible').first().innerText()).includes(left))
      await enter()
      const content=await p.locator('dw-workbench #workspace').innerText()
      const expect=historical?old:current
      assert.ok(content.includes(expect),id+' missing '+expect+' in '+content.slice(0,230))
    }
    console.log(width,{misses,mode:historical?'observed historical faults':'current values'})
    await p.close()
  }
}finally{await browser.close()}
assert.deepEqual(errors,[])
