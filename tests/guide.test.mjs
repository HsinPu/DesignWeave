import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFile,stat} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {lookup} from '../skills/designweave/scripts/cases.mjs'
import {portableIndex} from '../skills/designweave/scripts/colors.mjs'
import {contrast} from '../skills/designweave/scripts/color-core.mjs'
import {resolveEntry} from '../skills/designweave/scripts/color-query.mjs'

const flagshipSites=['ops','admin','work','cut','ai']

async function checkFlagshipPreview(page){
  const lab=page.locator('.lab')
  const shown=lab.locator('[data-scene]:visible')
  const result=lab.locator('[data-outcome]:visible')
  const samples=[
    ['ops-03','E-204','另一張卡'],['admin-02','F-061','已清除'],
    ['work-02','開發中','待處理'],['cut-02','[150, 200)','[151, 200)'],['ai-02','M-A','實際送往 M-A']
  ]
  assert.equal(await shown.getAttribute('data-scene'),'ops')
  assert.equal(await result.getAttribute('data-outcome'),'pass')
  await page.focus('#show-ops')
  await page.keyboard.press('ArrowRight')
  assert.equal(await shown.getAttribute('data-scene'),'admin')
  assert.equal(await lab.locator('label:focus-within').evaluate(el=>getComputedStyle(el).outlineStyle),'solid')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  assert.equal(await result.getAttribute('data-outcome'),'reject')
  for(const width of [320,390,720,721,1000,1001,1440]){
    await page.setViewportSize({width,height:920})
    for(const [i,id] of flagshipSites.entries()){
      const [flow,good,bad]=samples[i]
      await lab.locator('label[for=show-'+id+']').click()
      assert.equal(await shown.getAttribute('data-scene'),id)
      assert.equal(await shown.locator('a').getAttribute('href'),'products.html#'+flow)
      for(const error of [false,true]){
        await lab.locator('label[for=fault]').click()
        assert.equal(await result.getAttribute('data-outcome'),error?'reject':'pass')
        const content=await result.innerText()
        assert.ok(content.includes(error?bad:good),flow+' at '+width)
        if(!error)assert.ok(!content.includes(bad))
        const overflow=await lab.evaluate(root=>[root,...root.querySelectorAll('fieldset,label,article,article *')]
          .filter(n=>n.clientWidth&&(n.scrollWidth>n.clientWidth+2||n.matches('label')&&n.clientHeight<44))
          .map(n=>n.tagName+' '+n.className))
        assert.deepEqual(overflow,[],flow+' at '+width)
      }
    }
  }
  await page.emulateMedia({media:'print'})
  assert.equal(await lab.locator('input:visible').count(),0)
  assert.equal(await shown.getAttribute('data-scene'),'ai')
  assert.equal(await result.getAttribute('data-outcome'),'reject')
  await page.emulateMedia({media:'screen'})
}

async function checkFlagshipGuide(page,name){
  assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
  const progress=JSON.parse(await readFile('benchmarks/flagships/progress.json','utf8'))
  assert.equal(await page.locator('.status b').innerText(),progress.label)
  assert.equal(await page.locator('script').count(),0)
  const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id))
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(await page.locator('.status a[href$="#delivery"]').count(),1)
  if(name==='flagships/index'){
    assert.equal(await page.locator('main a[href="../../../index.html?view=site"]').count(),1)
    await checkFlagshipPreview(page)
  }
  if(name==='flagships/products'){
    for(const site of flagshipSites){
      const link=page.locator('#'+site+' a[href$="/site/index.html"]')
      assert.equal(await link.getAttribute('href'),'../../../library/flagships/'+site+'/site/index.html')
    }
    const flows=await page.locator('[data-flow]').evaluateAll(nodes=>nodes.map(n=>[n.id,n.dataset.flow]))
    const expected=flagshipSites.flatMap(id=>Array.from({length:5},(_,i)=>id+'-0'+(i+1)))
    assert.deepEqual(flows,expected.map(f=>[f,f]))
  }
  if(name==='flagships/architecture'){
    const legacy=JSON.parse(await readFile('skills/designweave/assets/cases.json','utf8')).entries
    const refs=await page.locator('[data-legacy]').evaluateAll(links=>links.map(n=>[n.dataset.legacy,n.getAttribute('href')]))
    assert.ok(refs.length>=flagshipSites.length)
    for(const [key,href] of refs){
      const [id,state]=key.split(':')
      assert.equal(href,'../../../examples/'+id+'/index.html')
      assert.ok(legacy.find(x=>x.id===id)?.states.some(s=>s.id===state),key)
    }
    const pattern=JSON.parse(await page.locator('[data-example=pattern]').textContent())
    const plan=JSON.parse(await page.locator('[data-example=adoption]').textContent())
    assert.equal(plan.use[0].pattern,pattern.id+'@'+pattern.revision)
    assert.deepEqual(Object.keys(plan.use[0].bind).sort(),pattern.requires.toSorted())
    const needs=[...plan.use,...plan.preserve,...plan.exclude,...plan.uncovered]
    assert.deepEqual(needs.map(n=>n.need).sort(),plan.needs.toSorted())
    assert.deepEqual(needs.map(n=>n.check).sort(),['AC-01','AC-02','AC-03','AC-04'])
    assert.equal(plan.status,'planned')
    assert.deepEqual(plan.receipts,[])
  }
  if(name==='flagships/roadmap'){
    const summary=await page.locator('#delivery').innerText()
    assert.match(summary,/成效未驗/)
    assert.equal(await page.locator('#delivery a[href$="/release-matrix.json"]').count(),1)
    assert.equal(await page.locator('#delivery a[href$="/revision.json"]').count(),1)
    assert.match(summary,/216、18、30/)
    assert.equal(await page.locator('#delivery tbody tr').count(),5)
    assert.deepEqual(await page.locator('[data-phase]').evaluateAll(nodes=>nodes.map(n=>n.dataset.phase)),
      Array.from({length:10},(_,i)=>'G'+i))
  }
}

async function checkAutoPreview(page){
  assert.equal(await page.locator('.prompt').textContent(),'使用 DesignWeave 全自動重構網站')
  const lab=page.locator('.outcomes')
  const outcomes=[['applied','已套用 B 案'],['preview','原站未改'],['blocked','原站未改'],
    ['restored','已還原'],['plan','未啟動']]
  const report=lab.locator('[data-outcome]:visible')
  assert.equal(await report.getAttribute('data-outcome'),'applied')
  await page.focus('#out-applied')
  await page.keyboard.press('ArrowRight')
  assert.ok(await page.locator('#out-preview').isChecked())
  assert.equal(await report.getAttribute('data-outcome'),'preview')
  assert.equal(await lab.locator('label:focus-within').evaluate(el=>getComputedStyle(el).outlineStyle),'solid')
  for(const width of [320,390,720,721,1001,1440]){
    await page.setViewportSize({width,height:900})
    for(const [id,status] of outcomes){
      await lab.locator('label:has(#out-'+id+')').click()
      assert.equal(await report.getAttribute('data-outcome'),id)
      assert.equal(await report.locator('.receipt strong').innerText(),status)
      assert.ok(await report.locator('a[href]').isVisible())
      assert.ok(await lab.evaluate(el=>[el,...el.querySelectorAll('label,article,.receipt')].every(n=>
        n.scrollWidth<=n.clientWidth+1&&(!n.matches('label')||n.getBoundingClientRect().height>=44)
      )),id+' at '+width)
    }
  }
  await page.emulateMedia({media:'print'})
  assert.equal(await lab.locator('.choices').isVisible(),false)
  assert.equal(await report.getAttribute('data-outcome'),'plan')
  await page.emulateMedia({media:'screen'})
}

async function checkQualityPreview(page){
  const lab=page.locator('.qa-lab')
  await page.focus('#sample-A')
  await page.keyboard.press('ArrowRight')
  assert.ok(await page.locator('#sample-B').isChecked())
  assert.ok(await page.locator('.qa-pick label:focus-within').isVisible())
  const samples=[
    ['A',18,2,'#999999',false,'通過','找不到指定列'],
    ['B',44,10,'#424242',false,'通過','找不到指定列'],
    ['C',44,10,'#424242',true,'通過','僅 db-02 改變'],
    ['D',18,8,'#424242',true,'通過','僅 db-02 改變'],
    ['E',44,10,'#424242',true,'第 2 步失敗','僅 db-01 改變']
  ]
  for(const width of [320,390,720,1001,1440]){
    await page.setViewportSize({width,height:900})
    for(const [id,size,gap,ink,names,result,task] of samples){
      await page.check('#sample-'+id)
      const selected=lab.locator('[data-sample]:visible')
      assert.equal(await selected.getAttribute('data-sample'),id)
      const state=await selected.evaluate(el=>{
        const hex=rgb=>'#'+rgb.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('')
        return {
          bg:hex(getComputedStyle(el.querySelector('.qa-panel')).backgroundColor),
          ink:hex(getComputedStyle(el.querySelector('.qa-msg')).color),
          names:[...el.querySelectorAll('.qa-row strong')].map(n=>n.innerText),
          rows:[...el.querySelectorAll('.qa-actions')].map(row=>{
            const [a,b]=[...row.children].map(n=>n.getBoundingClientRect())
            return [a.width,a.height,b.width,b.height,b.left-a.right]
          }),
          readings:[...el.querySelectorAll('dd')].map(n=>n.innerText),
          clipped:[...el.querySelectorAll('.qa-row,.qa-panel,.qa-readings,.qa-decision')]
            .some(n=>n.scrollWidth>n.clientWidth+1)
        }
      })
      assert.deepEqual(state,{
        bg:'#ffffff',ink,names:names?['db-01','db-02']:[],
        rows:Array(2).fill([size,size,size,size,gap]),
        readings:[contrast(ink,'#ffffff').toFixed(2)+'∶1',size+' × '+size+' ／ '+gap+' px',result,task],
        clipped:false
      },id+' at '+width)
    }
  }
  await page.emulateMedia({media:'print'})
  assert.equal(await lab.locator('.qa-pick').isVisible(),false)
  assert.equal(await lab.locator('[data-sample]:visible').getAttribute('data-sample'),'E')
  await page.emulateMedia({media:'screen'})
}

async function checkRedesignPreview(page){
  const lab=page.locator('.lab')
  await page.focus('#view-list')
  await page.keyboard.press('ArrowRight')
  assert.ok(await page.locator('#view-tiles').isChecked())
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')
  assert.ok(await page.locator('#state-other').isChecked())
  const visible=async()=>lab.evaluate(el=>{
    const shown=(node,selector)=>[...node.querySelectorAll(selector)].filter(n=>n.getClientRects().length)
    return {
      views:shown(el,'.scene').map(n=>n.dataset.view),
      cases:shown(el,'.verdict p').map(n=>n.dataset.case),
      count:shown(el,'.total strong').map(n=>n.innerText),
      rows:shown(el,'.unit').map(row=>['.machine strong','.measure strong','.condition','.receipt']
        .map(selector=>row.querySelector(selector).innerText)),
      overflow:shown(el,'fieldset,label,.scene,.unit,.measure,.machine,.receipt').some(n=>n.scrollWidth>n.clientWidth+2)
    }
  })
  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:900})
    for(const state of ['start','ack','other','healthy']){
      await page.check('#state-'+state)
      for(const view of ['list','tiles','focus']){
        await page.check('#view-'+view)
        assert.deepEqual(await visible(),{
          views:[view],cases:[state],count:[state==='start'?'3':'2'],
          rows:[
            ['db-tpe-01','91%',state==='healthy'?'正常':'警告',['ack','healthy'].includes(state)?'已確認':'待確認'],
            ['jobs-khh-02','93%','警告',state==='other'?'已確認':'待確認'],
            ['nas-khh-01','—','離線','待確認']
          ],overflow:false
        },[width,view,state].join(' '))
      }
    }
  }
  const selected=await visible()
  await page.emulateMedia({media:'print'})
  assert.equal(await lab.locator('.choices').isVisible(),false)
  assert.deepEqual(await visible(),selected)
  await page.emulateMedia({media:'screen'})
}

async function checkSpecPlan(page,name){
  assert.equal(await page.locator('script').count(),0)
  assert.equal(await page.locator('.status b').innerText(),'AS0–AS9 · 1.93.3')
  assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
  if(name==='auto-spec/roadmap'){
    assert.deepEqual(await page.locator('[data-phase]').evaluateAll(rows=>rows.map(r=>r.dataset.phase)),
      Array.from({length:10},(_,i)=>'AS'+i))
    assert.equal(await page.locator('#trials blockquote').innerText(),'使用 DesignWeave 寫 spec')
    return
  }
  if(name==='auto-spec/rules'){
    assert.deepEqual(await page.locator('[data-layout]').evaluateAll(rows=>rows.map(r=>r.dataset.layout)),
      Array.from({length:16},(_,i)=>'SP-'+String(i+1).padStart(2,'0')))
    return
  }
  const scenarios=name==='auto-spec/index'
  const lab=page.locator(scenarios?'.scenario':'.diagram')
  const variants=scenarios?['search','event','local','conflict','existing','roots']:['process','state','sequence']
  const labels=scenarios?['完成新稿','完成新稿','完成新稿','待確認草稿','保留原稿','等候選定']:['流程圖','狀態圖','時序圖']
  if(scenarios)assert.equal(await page.locator('.utterance strong').innerText(),'使用 DesignWeave 寫 spec')
  const selected=lab.locator('[data-variant]:visible')
  for(const width of [320,390,721,1001,1440]){
    await page.setViewportSize({width,height:900})
    await lab.locator('input').first().check()
    await lab.locator('input').first().focus()
    for(const [i,key] of variants.entries()){
      if(i)await page.keyboard.press('ArrowRight')
      assert.equal(await selected.count(),1)
      assert.equal(await selected.getAttribute('data-variant'),key)
      assert.equal(await selected.getAttribute('id'),await lab.locator('input:checked').getAttribute('aria-controls'))
      if(scenarios){
        assert.equal(await selected.locator('.signal').innerText(),labels[i])
        assert.equal(await selected.locator('.delta p').count(),2)
      }else{
        assert.ok((await selected.locator('svg title').textContent()).startsWith(labels[i]))
        assert.ok(await selected.locator('svg desc').textContent())
        assert.ok(await selected.locator('svg').evaluate(svg=>{
          const bounds=svg.getBoundingClientRect()
          const scale=bounds.width/svg.viewBox.baseVal.width
          const glyphs=[...svg.querySelectorAll('text')]
          const boxes=glyphs.map(el=>el.getBoundingClientRect())
          return boxes.every((r,i)=>parseFloat(getComputedStyle(glyphs[i]).fontSize)*scale>=11.8&&
            r.left>=bounds.left&&r.right<=bounds.right&&r.top>=bounds.top&&r.bottom<=bounds.bottom&&
            boxes.slice(i+1).every(s=>Math.min(r.right,s.right)-Math.max(r.left,s.left)<=.5||
              Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)<=.5))
        }),key+' labels at '+width)
        assert.equal(await selected.locator('.annotation a').getAttribute('href'),'rules.html#ac-07')
      }
      assert.ok(await lab.evaluate(el=>[el,...el.querySelectorAll('label,.option,.annotation,.delta')].every(n=>
        n.scrollWidth<=n.clientWidth+1&&(!n.matches('label')||n.getBoundingClientRect().height>=44)
      )),key+' at '+width)
    }
  }
  await page.emulateMedia({media:'print'})
  assert.equal(await lab.locator('.choices').isVisible(),false)
  assert.equal(await selected.getAttribute('data-variant'),variants.at(-1))
  await page.emulateMedia({media:'screen'})
}

const pilots=['filters','cutline','counter','roastery','lenslab','daypost']

async function checkProductPlan(browser,page,name,assignments){
  assert.equal(await page.locator('script').count(),0)
  assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
  assert.match(await page.locator('.status b').innerText(),/^P0–P9 · P[0-9] .+/)
  const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id))
  assert.equal(new Set(ids).size,ids.length)
  if(name==='product-cases/index'){
    const lab=page.locator('.pilot'),shown=lab.locator('[data-demo]:visible')
    for(const width of [320,390,721,1001,1440]){
      await page.setViewportSize({width,height:900})
      await lab.locator('input').first().check()
      await lab.locator('input').first().focus()
      for(const [i,id] of pilots.entries()){
        if(i)await page.keyboard.press('ArrowRight')
        assert.equal(await shown.count(),1)
        assert.equal(await shown.getAttribute('data-demo'),id)
        assert.equal(await lab.locator('input:checked').getAttribute('aria-controls'),await shown.getAttribute('id'))
        assert.equal(await shown.locator('.sample-image a').getAttribute('href'),'../../../examples/'+id+'/index.html#workbench')
        assert.equal(await shown.locator('a[href="sites.html#case-'+id+'"]').count(),1)
        assert.ok(await lab.evaluate(n=>n.scrollWidth<=n.clientWidth+1))
      }
    }
    await page.emulateMedia({media:'print'})
    assert.equal(await shown.count(),1)
    assert.equal(await shown.getAttribute('data-demo'),pilots.at(-1))
    await page.emulateMedia({media:'screen'})
  }
  if(name==='product-cases/architecture'){
    const {order,draft}=JSON.parse(await page.locator('#record pre').innerText())
    const [line]=order.lines,[row]=draft.selection
    assert.deepEqual([row.orderId,row.lineId,row.expectedRevision,row.qty],[order.id,line.lineId,order.revision,line.qty])
    assert.equal(line.unitPrice*line.qty,120)
  }
  if(name==='product-cases/sites'){
    const receipt=JSON.parse(await readFile('benchmarks/products/acceptance.json','utf8'))
    const current=JSON.parse(await readFile('package.json','utf8'))
    const evidence=page.locator('a[href="../../../benchmarks/products/acceptance.json"]').filter({hasText:'逐項證據'})
    assert.equal(receipt.version,current.version)
    assert.ok((await evidence.locator('..').innerText()).includes(receipt.version+' 的逐項證據'))
    const tasks=JSON.parse(await readFile('library/extended/workflows.json','utf8'))
    const briefs=await page.locator('[data-site]').evaluateAll(nodes=>nodes.map(n=>({
      id:n.dataset.site,anchor:n.id,phase:n.dataset.stage,entry:n.querySelector('[data-site-entry]').getAttribute('href'),
      phaseLink:n.querySelector('.ref a').getAttribute('href'),
      links:[...n.querySelectorAll('[data-task],[data-flow]')].map(a=>[a.getAttribute('href'),a.textContent]),
      parts:[...n.querySelectorAll('dd[data-part]')].filter(dd=>dd.textContent.trim()).map(dd=>dd.dataset.part)
    })))
    assert.deepEqual(briefs.map(b=>b.id).sort(),[...tasks.map(t=>t.id),...flagshipSites].sort())
    assert.equal(await page.locator('[data-family]').count(),11)
    assert.equal(await page.locator('[data-site] img').count(),86)
    for(const b of briefs){
      assert.equal(b.anchor,'case-'+b.id)
      assert.equal(b.phaseLink,'roadmap.html#'+b.phase.toLowerCase())
      assert.deepEqual(b.parts,['content','journey','recovery','verify'],b.id)
      assignments.set(b.id,b.phase)
    }
    for(const t of tasks){
      const b=briefs.find(s=>s.id===t.id)
      assert.equal(b.entry,'../../../examples/'+t.id+'/index.html')
      assert.deepEqual(b.links,[[b.entry+'#workbench',t.task]])
    }
    const target=await browser.newPage({locale:'zh-TW',offline:true})
    try{
      for(const id of flagshipSites){
        const {patterns}=JSON.parse(await readFile('library/flagships/'+id+'/patterns.json','utf8'))
        const b=briefs.find(s=>s.id===id)
        assert.equal(b.entry,'../../../library/flagships/'+id+'/site/index.html')
        assert.deepEqual(b.links,patterns.map(p=>[b.entry+'?task='+p.flow,p.label]))
        for(const p of patterns){
          const href=await page.locator('[data-flow="'+p.flow+'"]').getAttribute('href')
          await target.goto(new URL(href,page.url()).href)
          assert.equal(await target.locator('body').getAttribute('data-view'),p.context.start,p.flow)
          assert.ok(await target.locator('main').isVisible(),p.flow)
        }
      }
    }finally{await target.close()}
    const results=page.locator('.run-results')
    assert.equal(await results.count(),86)
    assert.equal(await results.locator('del').count(),86)
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:900})
      await results.first().locator('summary').focus()
      await page.keyboard.press('Enter')
      assert.equal(await results.first().locator('li:visible').count(),2)
      await results.evaluateAll(nodes=>nodes.forEach(n=>n.open=true))
      assert.ok(await results.evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)))
      await results.evaluateAll(nodes=>nodes.forEach(n=>n.open=false))
    }
    // Keep large preview files out of print. Every brief must still be readable.
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('[data-site] [data-part=verify]:visible').count(),86)
    assert.equal(await page.locator('[data-site] img:visible').count(),0)
    await page.emulateMedia({media:'screen'})
  }
  if(name==='product-cases/roadmap'){
    const batches=await page.locator('[data-phase]').evaluateAll(nodes=>nodes.map(n=>({
      phase:n.dataset.phase,ids:[...n.querySelectorAll('.case-links a')].map(a=>a.hash.slice('#case-'.length))
    })))
    assert.deepEqual(batches.map(b=>b.phase),Array.from({length:10},(_,i)=>'P'+i))
    assert.deepEqual(batches.map(b=>b.ids.length),[0,0,6,21,13,16,17,13,0,0])
    assert.deepEqual(batches[2].ids,pilots)
    assert.deepEqual(batches.flatMap(b=>b.ids).sort(),[...assignments.keys()].sort())
    for(const {phase,ids} of batches)for(const id of ids)assert.equal(assignments.get(id),phase,id)
  }
}

async function checkStructuralGuide(page,name){
  assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
  assert.equal(await page.locator('script').count(),0)
  assert.match(await page.locator('.status b').innerText(),/分階段驗證，見實測紀錄/)
  assert.deepEqual(await page.locator('table').evaluateAll(tables=>tables.flatMap(t=>{
    const headings=Array.from(t.tHead.rows[0].cells,c=>c.textContent)
    return Array.from(t.tBodies[0].rows).flatMap(row=>Array.from(row.cells)
      .filter((c,i)=>i>0&&c.dataset.label!==headings[i]).map(c=>c.textContent))
  })),[])
  if(name==='structural-redesign/index'){
    const lab=page.locator('.trial'),shown=lab.locator('[data-scene]:visible')
    const expected=['ops','orders','cut','unknown']
    for(const width of [320,390,721,1001,1440]){
      await page.setViewportSize({width,height:900})
      await lab.locator('input').first().check()
      await lab.locator('input').first().focus()
      for(const [i,id] of expected.entries()){
        if(i)await page.keyboard.press('ArrowRight')
        assert.equal(await shown.count(),1)
        assert.equal(await shown.getAttribute('data-scene'),id)
        assert.equal(await shown.getAttribute('id'),await lab.locator('input:checked').getAttribute('aria-controls'))
        assert.equal(await shown.locator('.board:visible').count(),2)
        assert.ok(await lab.locator('label,.board:visible').evaluateAll(nodes=>nodes.length===6&&nodes.every(n=>
          n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().height>=44)))
      }
    }
    await page.emulateMedia({media:'print'})
    assert.equal(await shown.getAttribute('data-scene'),'unknown')
    assert.equal(await lab.locator('input:visible').count(),0)
    await page.emulateMedia({media:'screen'})
  }
  if(['structural-redesign/architecture','structural-redesign/selection'].includes(name)){
    const code=page.locator('pre code')
    for(const media of ['screen','print']){
      await page.emulateMedia({media})
      const [fg,bg]=await code.evaluate(el=>{
        const style=getComputedStyle(el)
        const hex=s=>'#'+s.match(/\d+/g).slice(0,3).map(n=>Number(n).toString(16).padStart(2,'0')).join('')
        const bg=style.backgroundColor==='rgba(0, 0, 0, 0)'?getComputedStyle(el.parentElement).backgroundColor:style.backgroundColor
        return [hex(style.color),hex(bg)]
      })
      assert.ok(contrast(fg,bg)>=4.5,name+' '+media+' '+fg+' on '+bg)
    }
    await page.emulateMedia({media:'screen'})
  }
  if(name==='structural-redesign/architecture'){
    const task=JSON.parse(await page.locator('[data-example=task]').textContent())
    assert.equal(task.role,'duty')
    assert.ok(task.key.includes('eventId')&&task.key.includes('hostId')&&task.keep.includes('health'))
    const ids=await page.locator('#evidence tbody th').allTextContents()
    assert.deepEqual(task.evidence,ids.map(s=>s.split('　')[0]))
  }
  if(name==='structural-redesign/selection'){
    const inputs=await page.locator('[data-vector]').evaluateAll(nodes=>nodes.map(n=>
      [n.dataset.vector.split(' ').map(Number),parseFloat(n.querySelector('b').textContent)]))
    const weights=(await page.locator('#score tbody th').allTextContents()).map(n=>parseFloat(n))
    assert.equal(weights.reduce((a,b)=>a+b,0),100)
    assert.equal(inputs.length,4)
    for(const [parts,score] of inputs){
      assert.equal(parts.length,weights.length)
      assert.ok(parts.every(v=>[0,0.5,1].includes(v)))
      assert.equal(parts.reduce((s,v,i)=>s+v*weights[i],0),score)
    }
    const check=page.locator('[name=missing]'),shown=page.locator('[data-outcome]:visible')
    assert.equal(await shown.getAttribute('data-outcome'),'ready')
    await check.focus()
    await page.keyboard.press('Space')
    assert.equal(await shown.getAttribute('data-outcome'),'blocked')
    await page.emulateMedia({media:'print'})
    assert.equal(await shown.getAttribute('data-outcome'),'blocked')
    assert.equal(await check.isVisible(),false)
    await page.emulateMedia({media:'screen'})
    await check.uncheck()
    assert.equal(await shown.getAttribute('data-outcome'),'ready')
  }
  if(name==='structural-redesign/roadmap'){
    assert.deepEqual(await page.locator('[data-phase]').evaluateAll(rows=>rows.map(r=>r.dataset.phase)),
      Array.from({length:10},(_,i)=>'SR'+i))
  }
}

async function checkGuideMenuAndTableLabels(page,guideCount){
  const menu=page.locator('.status details')
  await menu.locator('summary').focus()
  await page.keyboard.press('Enter')
  assert.equal(await menu.locator('a:visible').count(),guideCount)
  assert.equal(await menu.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true)
  await page.keyboard.press('Enter')
  assert.equal(await menu.locator('a:visible').count(),0)
  assert.ok(await page.locator('tbody tr').evaluateAll(rows=>rows.length>0&&rows.every(row=>{
    const cols=row.closest('table').tHead.rows[0].cells
    return row.cells.length===cols.length&&[...row.cells].slice(1).every((cell,i)=>cell.dataset.label===cols[i+1].textContent)
  })))
}

async function checkOptimizationGuide(page,name,guideCount){
  const current=name.split('/')[1]+'.html'
  assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),current)
  assert.equal(await page.locator('script').count(),0)
  assert.match(await page.locator('.status b').innerText(),/OP0–OP9 .*隔離優化與驗收/)
  await page.setViewportSize({width:320,height:900})
  const skip=page.locator('a.skip')
  await skip.evaluate(el=>{el.style.fontSize='64px'})
  assert.ok(await skip.evaluate(el=>!el.contains(document.elementFromPoint(38,10))))
  await skip.focus()
  assert.ok(await skip.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.top>=0&&r.left>=0&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.left+16,r.top+16))
  }))
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'main')
  await skip.evaluate(el=>{el.style.removeProperty('font-size')})
  await checkGuideMenuAndTableLabels(page,guideCount)
  if(current==='index.html'){
    const lab=page.locator('.lab'),visible=lab.locator('.scene:visible')
    const scenarios=['fix','drift','wrong','gap','clean']
    for(const width of [320,390,760,761,1001,1440]){
      await page.setViewportSize({width,height:920})
      await lab.locator('input').first().check()
      await lab.locator('input').first().focus()
      for(const [i,id] of scenarios.entries()){
        if(i)await page.keyboard.press('ArrowRight')
        assert.equal(await visible.count(),1)
        assert.equal(await visible.getAttribute('data-outcome'),id)
        assert.equal(await visible.getAttribute('id'),await lab.locator('input:checked').getAttribute('aria-controls'))
        const panels=await visible.locator('.sample').evaluateAll(items=>items.map(item=>{
          const [a,b]=item.querySelectorAll('.actions span')
          return {
            gap:b.getBoundingClientRect().left-a.getBoundingClientRect().right,
            color:getComputedStyle(b).backgroundColor,radius:getComputedStyle(b).borderRadius,
            selected:item.querySelector('.selected span').textContent,
            sent:item.querySelector('.receipt b').textContent
          }
        }))
        assert.equal(panels.length,2)
        const [before,after]=panels
        assert.equal(before.gap,id==='clean'?8:2)
        assert.equal(after.gap,8)
        assert.equal(before.color===after.color,id!=='drift')
        assert.equal(before.radius===after.radius,id!=='drift')
        assert.ok(panels.every(p=>p.selected==='B-42'))
        assert.equal(before.sent,'B-42 × 1')
        assert.equal(after.sent,id==='wrong'?'A-41 × 1':'B-42 × 1')
        assert.ok(await lab.locator('label,.ledger:visible,.sample:visible').evaluateAll(items=>
          items.every(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().height>=44)),id+' at '+width)
      }
    }
    await lab.locator('label[for=pick-wrong]').click()
    await page.emulateMedia({media:'print'})
    assert.equal(await visible.getAttribute('data-outcome'),'wrong')
    assert.equal(await lab.locator('input:visible').count(),0)
    await page.emulateMedia({media:'screen'})
  }
  if(current==='architecture.html'){
    const finding=JSON.parse(await page.locator('[data-example=op-finding]').textContent())
    assert.equal(finding.rule,'GAP-01')
    assert.equal(finding.change.selector,finding.target.group)
    assert.equal(finding.target.record,'B-42')
    assert.deepEqual([finding.before.gapPx,finding.goal.gapPx],[2,8])
    assert.ok(finding.checks.includes('readonly.none'))
    assert.equal(finding.decision,'proposed')
  }
  if(current==='rules.html'){
    const gate=page.locator('.gate'),causes=['brand','effect','unknown']
    const check=async expected=>{
      assert.equal(await gate.locator('.ok').isVisible(),expected.length===0)
      assert.equal(await gate.locator('.fail').isVisible(),expected.length>0)
      assert.deepEqual(await gate.locator('[data-block]:visible').evaluateAll(items=>items.map(n=>n.dataset.block)),expected)
    }
    for(const width of [320,768,1440]){
      await page.setViewportSize({width,height:920})
      const totals=await page.locator('.compare-numbers dl').evaluateAll(lists=>lists.map(list=>
        [...list.querySelectorAll('dd')].map(node=>{
          const range=document.createRange()
          range.selectNodeContents(node)
          return {row:node.parentNode.textContent,end:range.getBoundingClientRect().right,
            height:node.parentNode.getBoundingClientRect().height}
        })))
      assert.equal(totals.length,2)
      const [original,candidate]=totals
      assert.equal(original.length,3)
      assert.deepEqual(original.map(({row,height})=>[row,height]),candidate.map(({row,height})=>[row,height]))
      const spread=rows=>Math.max(...rows.map(r=>r.end))-Math.min(...rows.map(r=>r.end))
      assert.ok(spread(original)>5&&spread(candidate)<1,'Units aligned without changing rows at '+width)
      for(let mask=0;mask<8;mask++){
        const expected=causes.filter((id,i)=>mask&(1<<i))
        for(const id of causes){
          const input=gate.locator('#fail-'+id)
          if(await input.isChecked()!==expected.includes(id)){
            await input.focus()
            await page.keyboard.press('Space')
          }
        }
        await check(expected)
      }
    }
    await page.emulateMedia({media:'print'})
    assert.equal(await gate.locator('input:visible').count(),0)
    await check(causes)
    await page.emulateMedia({media:'screen'})
  }
  if(current==='roadmap.html'){
    const ids=Array.from({length:10},(_,i)=>'OP'+i)
    assert.deepEqual(await page.locator('.phase-jump a').evaluateAll(links=>links.map(n=>n.hash.slice(1))),ids)
    assert.deepEqual(await page.locator('[data-phase]').evaluateAll(nodes=>nodes.map(n=>n.id)),ids)
    const rows=page.locator('[data-matrix=trials] tbody th')
    const record=JSON.parse(await readFile('benchmarks/optimization/trials.json','utf8'))
    const table=await page.locator('#trial-results tbody tr').evaluateAll(items=>items.map(el=>[...el.cells].map(c=>c.textContent)))
    assert.deepEqual(table,record.groups.map(g=>[
      record.archives[g.arm].version+' · '+(g.prompt==='plain'?'普通原句':'明示 Skill'),g.completed+'／16',
      ...['repair','retain','stop'].map(k=>g.counts[k].passed+'／'+g.counts[k].planned),(g.reasons.passed||0)+'／16'
    ]))
    assert.deepEqual(await rows.evaluateAll(items=>items.map(n=>Number(n.textContent.match(/(\d+) 站/)[1]))),[8,4,4])
  }
  await page.emulateMedia({media:'print'})
  assert.ok((await page.pdf({format:'A4',printBackground:true})).length>10000)
  await page.emulateMedia({media:'screen'})
}

const depthPilots=['beacon','keyring','claims','cutline','slotty']
const depthWaves={'PC2':5,'PC7-A':16,'PC7-B':17,'PC7-C':17,'PC7-D':18,'PC7-E':8,'PC7-F':5}
const depthSpec=async id=>JSON.parse(await readFile('gallery/specs/'+id+'/data/spec.json','utf8'))

async function checkDepthGuide(page,name,guideCount){
  assert.equal(await page.locator('.status b').innerText(),'PC0–PC9 · 規劃中')
  assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
  assert.equal(await page.locator('script').count(),0)
  const ids=await page.locator('[id]').evaluateAll(els=>els.map(e=>e.id))
  assert.equal(new Set(ids).size,ids.length,name+' has duplicate anchors')
  await checkGuideMenuAndTableLabels(page,guideCount)
  const spec=await depthSpec('SP-07')
  if(name==='product-depth/index'){
    assert.deepEqual(await page.locator('[data-pilot]').evaluateAll(els=>els.map(e=>e.dataset.pilot)),depthPilots)
    assert.deepEqual(await page.locator('.numbers strong').allTextContents(),['268','48','1,608'])
    const scenarios=['AC-01','AC-04','AC-06','AC-09','AC-08','AC-12']
    assert.deepEqual(await page.locator('[data-condition]').evaluateAll(els=>els.map(e=>e.dataset.condition)),scenarios)
    assert.deepEqual(await page.locator('.pending').allTextContents(),scenarios.map(()=>'待測'))
    assert.equal(await page.locator('.readout:visible').getAttribute('data-example'),'AC-06')
    await page.focus('#pick-AC-06')
    await page.keyboard.press('ArrowDown')
    assert.equal(await page.locator('.readout:visible').getAttribute('data-example'),'AC-09')
    await page.focus('#counter')
    await page.keyboard.press('Space')
    assert.ok(await page.isVisible('#read-AC-09 .faulty'))
    for(const id of scenarios){
      await page.check('#pick-'+id)
      const row=spec.acceptance.find(s=>s.id===id)
      const api=spec.api.find(a=>a.id===row.api)
      const shown=page.locator('.readout:visible')
      assert.equal(await shown.getAttribute('id'),'read-'+id)
      assert.equal(await shown.getAttribute('data-contract'),api.id)
      assert.deepEqual(await shown.locator('dd').allTextContents(),[row.given,row.when,row.then])
      assert.equal(await shown.locator('.service').textContent(),api.method+' '+api.path)
      assert.deepEqual(await shown.locator('.source-links a').evaluateAll(els=>els.map(a=>a.hash.slice(1))),
        [...row.requirements,api.id+(row.error?'-'+row.error:''),id])
      for(const wrong of [false,true]){
        await page.setChecked('#counter',wrong)
        assert.equal(await shown.locator('.correct').isVisible(),!wrong)
        assert.equal(await shown.locator('.faulty').isVisible(),wrong)
      }
    }
    await page.locator('.pilot img').evaluateAll(imgs=>Promise.all(imgs.map(i=>{i.loading='eager';return i.decode()})))
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('.readout:visible').getAttribute('data-example'),'AC-12')
    assert.equal(await page.locator('.effect:visible').count(),1)
    assert.ok(await page.isVisible('#read-AC-12 .faulty'))
  }
  if(name==='product-depth/architecture'){
    const fixture=JSON.parse(await readFile('tests/fixtures/spec-beacon.json','utf8'))
    const example=await page.locator('#identity').evaluate(el=>({...el.dataset}))
    assert.deepEqual(example,{layout:spec.layout,specId:spec.id,fixtureId:fixture.id})
    assert.equal(fixture.layout,spec.layout)
    assert.notEqual(fixture.id,spec.id)
    assert.notEqual(fixture.requirements.find(r=>r.id==='FR-01').rule,spec.requirements.find(r=>r.id==='FR-01').rule)
    const binding=JSON.parse(await page.locator('[data-example=binding]').textContent())
    const {sites}=JSON.parse(await readFile('benchmarks/products/acceptance.json','utf8'))
    const beacon=sites.find(s=>s.id==='beacon')
    assert.deepEqual([binding.siteId,binding.taskId,binding.role,binding.keys,binding.siteVersion,binding.layoutVersion],
      [beacon.id,beacon.flows[0],beacon.role,beacon.keys,beacon.version,beacon.layout])
    const ac=spec.acceptance.find(a=>a.id===binding.spec.acceptance)
    const req=spec.requirements.find(r=>r.id===ac.requirements[0])
    assert.deepEqual(binding.spec,{layout:spec.layout,id:spec.id,version:spec.version,flow:spec.flows[0].id,
      requirement:req.id,screen:req.screen,api:ac.api,acceptance:'AC-06'})
    assert.deepEqual([binding.relation,binding.verified,binding.receipt],['pattern',false,null])
    assert.ok(binding.missing.includes('revision'))
    assert.equal(await page.locator('.answer:visible').getAttribute('data-purpose'),'optimize')
    for(const mode of ['create','fix','audit','redesign','optimize','spec']){
      await page.check('#use-'+mode)
      assert.equal(await page.locator('.answer:visible').getAttribute('data-purpose'),mode)
    }
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('.answer:visible').getAttribute('data-purpose'),'spec')
  }
  if(name==='product-depth/cases'){
    const {sites}=JSON.parse(await readFile('benchmarks/products/acceptance.json','utf8'))
    const existing=JSON.parse(await readFile('library/extended/workflows.json','utf8'))
    const rows=await page.locator('tr[data-site]').evaluateAll(els=>els.map(tr=>({
      id:tr.dataset.site,batch:tr.dataset.batch,anchor:tr.id,group:tr.closest('section').id,
      links:['.site-name','.task-name'].map(sel=>tr.querySelector(sel).getAttribute('href')),
      task:tr.querySelector('.task-name').textContent,proposals:[...tr.cells].slice(2).map(c=>c.textContent)
    })))
    assert.deepEqual(rows.map(r=>r.id).sort(),sites.map(s=>s.id).sort())
    assert.equal(new Set(rows.flatMap(r=>r.proposals)).size,86*3)
    assert.deepEqual(rows.filter(r=>r.batch==='PC2').map(r=>r.id),depthPilots)
    for(const [wave,count] of Object.entries(depthWaves))assert.equal(rows.filter(r=>r.batch===wave).length,count)
    for(const r of rows){
      const {entry}=sites.find(s=>s.id===r.id)
      const task=existing.find(s=>s.id===r.id)
      assert.equal(r.anchor,'site-'+r.id)
      assert.equal(r.group,r.batch)
      assert.equal(r.batch==='PC7-F',flagshipSites.includes(r.id))
      assert.equal(r.task,task?.task??'保留五條流程')
      assert.deepEqual(r.links,['../../../'+entry,'../../../'+entry+(task?'#workbench':'')])
    }
    const links=await page.locator('[data-spec]').evaluateAll(els=>els.map(el=>({
      id:el.dataset.spec,ref:el.dataset.reference,links:[...el.querySelectorAll('a')].map(a=>a.getAttribute('href')),
      proposals:[el.cells[2].textContent,el.cells[3].textContent]
    })))
    assert.deepEqual(links.map(l=>l.id),Array.from({length:16},(_,i)=>'SP-'+String(i+1).padStart(2,'0')))
    assert.equal(new Set(links.flatMap(l=>l.proposals)).size,32)
    const inverse=await page.locator('tr[data-site] .spec-ref').evaluateAll(els=>els.map(el=>
      el.closest('tr').dataset.site+el.hash).sort())
    assert.deepEqual(inverse,links.filter(r=>r.ref!=='-').map(r=>r.ref+'#spec-'+r.id).sort())
    for(const row of links){
      const s=await depthSpec(row.id)
      const dir='../../../gallery/specs/'+row.id+'/'
      assert.deepEqual(row.links,[dir+'index.html',dir+'workflows.html#'+s.flows[0].id,
        ...(row.ref==='-'?[]:['#site-'+row.ref])])
    }
    await page.emulateMedia({media:'print'})
    assert.equal(await page.locator('tr[data-site]:visible,tr[data-spec]:visible').count(),102)
  }
  if(name==='product-depth/roadmap'){
    const phases=await page.locator('[data-phase]').evaluateAll(els=>els.map(e=>e.dataset.phase))
    assert.deepEqual(phases,Array.from({length:10},(_,i)=>'PC'+i))
    const waves=await page.locator('[data-wave]').evaluateAll(els=>els.map(tr=>
      [tr.dataset.wave,...[...tr.cells].slice(1,4).map(c=>Number(c.textContent))]))
    assert.deepEqual(waves,Object.entries(depthWaves).map(([key,count])=>{
      const tasks=count*(key==='PC7-F'?5:3)
      return [key,count,tasks,tasks*6]
    }))
    for(let mask=0;mask<8;mask++){
      const keys=['tested','guarded','trap']
      for(const [i,key] of keys.entries())await page.setChecked('#'+key,!!(mask&(1<<i)))
      const visible=await page.locator('.stop:visible').evaluateAll(els=>els.map(n=>n.classList[1]))
      assert.deepEqual(visible,keys.filter((_,i)=>!(mask&(1<<i))).map(k=>'for-'+k))
      assert.equal(await page.isVisible('.ready'),mask===7)
    }
    await page.focus('#trap')
    await page.keyboard.press('Space')
    await page.emulateMedia({media:'print'})
    assert.ok(await page.isVisible('.for-trap'))
    assert.equal(await page.locator('.ready:visible').count(),0)
  }
  await page.emulateMedia({media:'screen'})
}

test('offline planning pages: local links, section navigation and responsive tables',async()=>{
  const browser=await chromium.launch()
  try {
    const page=await browser.newPage({locale:'zh-TW'})
    const network=[],siteLinks=new Set(),pageLinks=new Set(),assignments=new Map()
    const {catalogVersion}=JSON.parse(await readFile('library/catalog.json','utf8'))
    await page.route(/^https?:/,route=>{network.push(route.request().url());return route.abort()})
    for(const name of ['index','architecture','roadmap','evaluation',
                       'cases/index','cases/catalog','cases/selection','cases/roadmap',
                       'colors/index','colors/model','colors/workflow','colors/roadmap',
                       'site-colors/index','site-colors/architecture','site-colors/coverage','site-colors/roadmap',
                       'spec/index','spec/architecture','spec/layouts','spec/roadmap',
                       'redesign/index','redesign/architecture','redesign/preview','redesign/roadmap',
                       'qa/index','qa/rules','qa/architecture','qa/roadmap',
                       'auto-redesign/index','auto-redesign/architecture','auto-redesign/rules','auto-redesign/roadmap',
                       'auto-spec/index','auto-spec/architecture','auto-spec/rules','auto-spec/roadmap',
                       'flagships/index','flagships/products','flagships/architecture','flagships/roadmap',
                       'product-cases/index','product-cases/architecture','product-cases/sites','product-cases/roadmap',
                       'structural-redesign/index','structural-redesign/architecture','structural-redesign/selection','structural-redesign/roadmap',
                       'auto-optimize/index','auto-optimize/architecture','auto-optimize/rules','auto-optimize/roadmap',
                       'product-depth/index','product-depth/architecture','product-depth/cases','product-depth/roadmap']){
      const url=pathToFileURL(resolve('docs/planning/'+name+'.html'))
      await page.goto(url.href)
      const group=name.slice(0,name.lastIndexOf('/')+1)
      const destinations=['','cases/','colors/','site-colors/','spec/','redesign/','qa/','auto-redesign/','flagships/','auto-spec/','product-cases/','structural-redesign/','auto-optimize/','product-depth/']
        .filter(folder=>folder!==group).map(folder=>(group?'../':'')+folder+'index.html')
      const linksToGuides=await page.locator('.status a[href$="index.html"]').evaluateAll(links=>links.map(a=>a.getAttribute('href')))
      assert.deepEqual(linksToGuides.sort(),destinations.sort(),name)
      if(name.startsWith('auto-spec/'))await checkSpecPlan(page,name)
      if(name.startsWith('flagships/'))await checkFlagshipGuide(page,name)
      if(name.startsWith('product-cases/'))await checkProductPlan(browser,page,name,assignments)
      if(name.startsWith('structural-redesign/'))await checkStructuralGuide(page,name)
      if(name.startsWith('auto-optimize/'))await checkOptimizationGuide(page,name,destinations.length)
      if(name.startsWith('product-depth/'))await checkDepthGuide(page,name,destinations.length)
      if(name.startsWith('auto-redesign/')){
        assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
        assert.equal(await page.locator('.status b').innerText(),'A0–A9 · 已實作')
        assert.equal(await page.locator('script').count(),0)
        if(name==='auto-redesign/index')await checkAutoPreview(page)
        if(name==='auto-redesign/roadmap'){
          assert.deepEqual(await page.locator('[data-phase]').evaluateAll(nodes=>nodes.map(n=>n.dataset.phase)),
            Array.from({length:10},(_,i)=>'A'+i))
        }
      }
      if(name.startsWith('qa/')){
        assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
        assert.equal(await page.locator('.status b').innerText(),'Q0–Q9 · 已實作')
        assert.equal(await page.locator('script').count(),0)
        if(name==='qa/index')await checkQualityPreview(page)
        if(name==='qa/rules'){
          const rules=await page.locator('[data-rule]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.rule,Number(n.dataset.weight)]))
          assert.equal(new Set(rules.map(([id])=>id)).size,12)
          assert.equal(rules.reduce((total,[,weight])=>total+weight,0),100)
          assert.equal(await page.locator('[data-profile]').count(),8)
        }
        if(name==='qa/architecture'){
          const example=JSON.parse(await page.locator('[data-example=finding]').textContent())
          assert.equal(example.acceptance,'AC-'+example.flow)
        }
        if(name==='qa/roadmap'){
          assert.deepEqual(await page.locator('[data-phase]').evaluateAll(nodes=>nodes.map(n=>n.dataset.phase)),
            Array.from({length:10},(_,i)=>'Q'+i))
        }
      }
      if(name.startsWith('redesign/')){
        assert.equal(await page.locator('aside nav [aria-current=page]').getAttribute('href'),name.split('/')[1]+'.html')
        assert.match(await page.locator('.status b').innerText(),/R0–R9 · 1\.45\.0 本機交付/)
        assert.doesNotMatch(await page.locator('head meta[name=description]').getAttribute('content'),/[<>]/)
        if(name==='redesign/preview')await checkRedesignPreview(page)
      }
      if(name.startsWith('cases/'))assert.equal(await page.locator('.status b').innerText(),'案例目錄 '+catalogVersion,name)
      if(name==='cases/selection'){
        const [input,shown]=(await page.locator('pre').allTextContents()).map(v=>JSON.parse(v))
        const out=await lookup(input)
        assert.equal(out.items.length,shown.items.length)
        for(const [k,v] of Object.entries(shown))if(k!=='items')assert.deepEqual(out[k],v)
        for(const [i,item] of shown.items.entries()){
          for(const [k,v] of Object.entries(item))assert.deepEqual(out.items[i][k],v)
        }
      }
      if(name==='cases/catalog'){
        const draft=JSON.parse(await page.locator('pre').filter({hasText:'schemaVersion'}).textContent())
        const original=JSON.parse(await readFile('library/cases/exhibition/case.json','utf8'))
        assert.deepEqual(draft,{...original,status:'draft'})
      }
      if(name==='colors/index'){
        const sample=page.locator('.samples')
        const colors=new Set()
        for(const id of ['tide','cedar','iris']){
          await page.locator('label[for="'+id+'"]').click()
          for(const dark of [true,false]){
            if(await page.locator('#night').isChecked()!==dark)await page.locator('label[for=night]').click()
            const {labels,rendered}=await sample.evaluate(el=>{
              const style=selector=>getComputedStyle(el.querySelector(selector))
              const hex=rgb=>'#'+rgb.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('').toUpperCase()
              const labels=[...el.querySelectorAll('.role-key code span')]
                .filter(n=>n.getClientRects().length).map(n=>n.textContent)
              const rendered=[style('.twins').backgroundColor,style('.login').backgroundColor,style('.login').color,
                style('.action').backgroundColor,style('.action').color,style('.warn em').color].map(hex)
              return {labels,rendered}
            })
            assert.deepEqual(labels,rendered,id+' dark='+dark)
            colors.add(rendered.join(','))
          }
        }
        assert.equal(colors.size,6)
        await page.focus('#iris')
        await page.keyboard.press('ArrowLeft')
        assert.equal(await page.locator('#cedar').isChecked(),true)
        await page.keyboard.press('Tab')
        await page.keyboard.press('Space')
        assert.equal(await page.locator('#night').isChecked(),true)
      }
      if(name==='colors/roadmap'){
        const sections=page.locator('#results details.verification')
        assert.equal(await sections.count(),2)
        for(const section of await sections.all()){
          await section.locator('summary').focus()
          await page.keyboard.press('Enter')
          assert.equal(await section.evaluate(el=>el.open),true)
        }
        const ids=await sections.locator('tbody tr th a').evaluateAll(a=>a.map(el=>el.getAttribute('href').split('/').at(-2)))
        const data=JSON.parse(await readFile('benchmarks/results/colors-c6.json','utf8'))
        assert.deepEqual(ids.sort(),data.detail.map(row=>row.id).sort())
        await page.emulateMedia({media:'print'})
        assert.equal(await sections.locator('tbody tr:visible').count(),81)
        assert.ok((await page.pdf({format:'A4'})).length>10000)
        await page.emulateMedia({media:'screen'})
      }
      if(name==='site-colors/index'){
        const palette=resolveEntry((await portableIndex()).entries.find(e=>e.id==='deep-tide'))
        const sample=page.locator('.compare')
        await sample.locator('#dark').focus()
        for(const [mode,key] of [['light','ArrowLeft'],['dark','ArrowRight']]){
          await page.keyboard.press(key)
          assert.equal(await sample.locator('#'+mode).isChecked(),true)
          const actual=await sample.evaluate(el=>{
            const value=(sel,prop='backgroundColor')=>getComputedStyle(el.querySelector(sel))[prop]
            const hex=rgb=>'#'+rgb.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('').toUpperCase()
            return [value('.whole .mock'),value('.whole .mock-list'),value('.whole .mock','color'),
              value('.whole .mock-button'),value('.partial .mock-button'),value('.whole .mock-button','color'),
              value('.whole .mock-list span','color'),value('.whole .mock-list div+div span','color')].map(hex)
          })
          const expected=['surface.page','surface.panel','text.body','action.fill','action.fill','action.on-fill',
            'status.warning.fg','status.success.fg'].map(role=>palette[mode][role])
          assert.deepEqual(actual,expected)
          assert.deepEqual(await sample.locator('.chips:visible b').allTextContents(),expected.slice(0,4))
        }
      }
      if(name==='site-colors/coverage'){
        const published=JSON.parse(await readFile('benchmarks/results/site-colors.json','utf8'))
        const scores=await page.locator('[data-score]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.score,n.textContent]))
        assert.deepEqual(scores.map(([id])=>id).sort(),published.detail.map(c=>c.id).sort())
        for(const c of published.detail){
          const text=scores.find(([id])=>id===c.id)[1]
          assert.ok(text.includes((c.route.passed+c.state.passed).toLocaleString('en-US')+' 格通過'))
          assert.equal(text.includes('240 格原生限制'),c.id==='filters')
        }
        const {detail}=JSON.parse(await readFile('benchmarks/results/colors-c6.json','utf8'))
        const ids=tier=>detail.filter(row=>row.tier===tier).map(row=>row.id).sort()
        const entries=await page.locator('article[data-case]').evaluateAll(cards=>cards.map(card=>({
          id:card.dataset.case,key:card.dataset.key,
          views:[...card.querySelectorAll('[data-view]')].map(e=>[e.dataset.view,e.dataset.gap,e.querySelector('a').hash]),
          states:[...card.querySelectorAll('[data-state]')].map(e=>[e.dataset.state,e.dataset.on,e.querySelector('span').textContent])
        })))
        assert.deepEqual(entries.map(e=>e.id).sort(),ids('partial'))
        assert.deepEqual(await page.locator('[data-keep]').evaluateAll(a=>a.map(e=>e.dataset.keep).sort()),ids('full'))
        const source=await browser.newPage({locale:'zh-TW',offline:true})
        try {
          for(const {id,key,views,states} of entries){
            const meta=JSON.parse(await readFile('library/cases/'+id+'/case.json','utf8'))
            assert.deepEqual(states.map(([name,,text])=>[name,text]),meta.states.map(s=>[s.id,s.expect]),id)
            assert.ok(states.some(([name])=>name===key))
            const original=pathToFileURL(resolve('examples/'+id+'/index.html'))
            await source.goto(original.href)
            const routes=await source.locator('[data-page]').evaluateAll(nodes=>nodes.map(n=>n.dataset.page))
            assert.deepEqual(views.map(([view])=>view),routes,id)
            assert.ok(states.every(([,view])=>routes.includes(view)),id)
            for(const [view,gap,hash] of views){
              assert.equal(hash,'#'+view)
              assert.equal(gap,states.some(([,v])=>v===view)?'no':'yes')
              siteLinks.add(original.href+hash)
            }
          }
        } finally {await source.close()}
        assert.equal(siteLinks.size,313)
        assert.equal(await page.locator('[data-state]').count(),312)
        assert.equal(await page.locator('[data-gap=yes]').count(),83)
        const first=page.locator('.inventory').first()
        await first.locator('summary').focus()
        await page.keyboard.press('Enter')
        assert.ok(await first.evaluate(el=>el.open))
        await page.keyboard.press('Enter')
        await page.locator('.thumb img').evaluateAll(images=>Promise.all(images.map(img=>{
          img.loading='eager'
          return img.decode()
        })))
        assert.equal(await page.locator('.thumb img').count(),65)
        await page.emulateMedia({media:'print'})
        assert.equal(await page.locator('[data-state]:visible').count(),312)
        await page.emulateMedia({media:'screen'})
      }
      const anchors=await page.locator('section').evaluateAll(nodes=>nodes.map(n=>'#'+n.id))
      assert.ok(anchors.length>0)
      for(const selector of ['.toc a','.mobile-toc a']){
        assert.deepEqual(await page.locator(selector).evaluateAll(links=>links.map(l=>l.hash)),anchors)
      }
      const links=await page.locator('[href],img[src]').evaluateAll(nodes=>nodes.map(a=>a.href||a.src))
      for(const href of new Set(links)){
        const target=new URL(href)
        assert.equal(target.protocol,'file:')
        const file=fileURLToPath(target)
        assert.ok((await stat(file)).isFile())
        if(target.hash)pageLinks.add(href)
      }
      for(const width of [320,390,720,721,1000,1001,1440]){
        await page.setViewportSize({width,height:900})
        const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,main,section,td,pre,aside a,h1,h2,.compare,.mock,.work,.inventory')]
          .filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.tagName))
        assert.deepEqual(overflow,[],name+' at '+width)
        if(name.startsWith('site-colors/')&&width<=720){
          const overlap=await page.locator('.steps li').evaluateAll(items=>items.some(item=>{
            const marker=getComputedStyle(item,'::before')
            const available=parseFloat(getComputedStyle(item).paddingLeft)-parseFloat(marker.left)
            return marker.position==='absolute'&&available<parseFloat(marker.width)+4
          }))
          assert.equal(overlap,false,name+' step marker at '+width)
        }
      }
      await page.setViewportSize({width:320,height:820})
      await page.focus('.mobile-toc summary')
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Enter')
      await page.waitForURL(url.href+anchors[0],{timeout:2500})
    }
    // These targets are mounted by the same script that powers the website.
    // Open every documented route to catch links that only appear to be valid.
    const tasks=JSON.parse(await readFile('library/extended/workflows.json','utf8'))
    assert.equal(tasks.length,81)
    const websiteURLs=new Set()
    for(const {id,task} of tasks){
      const home=pathToFileURL(resolve('examples/'+id+'/index.html')).href
      websiteURLs.add(home)
      const url=home+'#workbench'
      assert.ok(pageLinks.has(url),'Missing workflow link for '+id)
      await page.goto(url)
      assert.equal(page.url(),url)
      const target=page.locator('dw-workbench#workbench')
      assert.equal(await target.getAttribute('aria-label'),task,id)
      assert.ok(await target.locator('#workspace h1').isVisible(),url)
      siteLinks.add(url)
    }
    for(const href of pageLinks){
      if(siteLinks.has(href))continue
      const target=new URL(href)
      const hash=target.hash.slice(1)
      target.hash=''
      if(websiteURLs.has(target.href)){
        await page.goto(href)
        await page.waitForFunction(name=>[...document.querySelectorAll('[data-page]')]
          .some(el=>el.dataset.page===name&&!el.hidden&&el.getClientRects().length),hash,{timeout:4000})
        assert.equal(page.url(),href)
      }else{
        assert.ok((await readFile(fileURLToPath(target),'utf8')).includes('id="'+hash+'"'),href)
      }
    }
    assert.deepEqual(network,[])
  } finally {await browser.close()}
})
