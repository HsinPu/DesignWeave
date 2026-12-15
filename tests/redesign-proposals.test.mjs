import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {proposals,sample,brief,option,findings} from './redesign-helper.mjs'
import {scope} from '../skills/designweave/scripts/redesign-core.mjs'
import {openRun} from '../skills/designweave/scripts/redesign-inventory.mjs'
import {based} from '../skills/designweave/scripts/redesign-evidence.mjs'
import {loadChoice,suggest,validateDesigns} from '../skills/designweave/scripts/redesign-proposals.mjs'

test('three live, isolated previews share data, keyboard navigation and exact before/after image pairs',async t=>{
  const contract=sample()
  const {root,work,set,run,put,options}=await proposals(t,{mode:'preview',directions:'compare',goal:'A <button> & "B"'},contract)
  assert.equal(set.status,'passed')
  await assert.rejects(run('report',work),/For preview only, open the comparison/)
  assert.equal(await readFile(join(root,brief.files[0]),'utf8'),'button{padding:12px}')
  const ctx=await based(await openRun(work,root))
  const choice=await loadChoice(ctx,set.id,'B')
  assert.equal(choice.option.design.name,'Layout B')
  const browser=await chromium.launch()
  const p=await browser.newPage({offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('remote')})
  try{
    await p.goto(pathToFileURL(set.index).href)
    assert.equal(await p.locator('h1 button').count(),0)
    await p.focus('input[name=option]:checked')
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.locator('input[name=option]:checked').inputValue(),'B')
    const paths=new Set()
    for(const width of [320,720,1440]){
      await p.setViewportSize({width,height:880})
      for(const [design,phase,key] of [['C','after','ack-390x844'],['B','before','other-1440x900'],['A','before','ack-1440x900']]){
        await p.check('[value='+design+']')
        await p.check('[value='+phase+']')
        await p.selectOption('select',key)
        const visible=await p.locator('figure:visible img').evaluateAll(async items=>{
          for(const i of items){i.loading='eager';await i.decode()}
          return items.map(n=>n.getAttribute('src'))
        })
        assert.equal(visible.length,2)
        assert.ok(visible[0].endsWith('/reference/'+key+'-'+phase+'.png'))
        assert.equal(visible[1],design+'/checks/'+key+'-'+phase+'.png')
        paths.add(await p.locator('.link:visible').getAttribute('href'))
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
      }
    }
    assert.equal(paths.size,3)
    const copy=await browser.newPage({offline:true})
    for(const design of ['A','B','C']){
      await copy.goto(new URL(design+'/site/site/index.html',p.url()).href)
      await copy.click('#one')
      assert.equal(await copy.locator('#one').innerText(),'Done')
      assert.equal(await copy.locator('#two').innerText(),'Second')
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
  await writeFile(join(choice.site,'site/ui.css'),'changed')
  await assert.rejects(loadChoice(ctx,set.id,'B'),/Source changed/)
  await put('ideas/A/site/ui.css','h1{padding:12px}')
  await put('ideas/options.json',{schemaVersion:1,findings,options})
  const bad=await run('propose',work,'ideas/options.json').catch(e=>JSON.parse(e.stdout))
  assert.equal(bad.options[0].status,'failed')
  assert.match(await readFile(bad.index,'utf8'),/A 案 · other-390x844[^<]*protected-/)
  await assert.rejects(loadChoice(ctx,bad.id,'A'),/passed/)
})
test('case and palette queries are optional, versioned and bounded to explicit consent',async()=>{
  const ctx={brief,policy:scope(brief),plan:sample().plan}
  const q={cases:{text:'伺服器監控 告警 確認事件'},colors:{id:'deep-tide'}}
  await assert.rejects(suggest(ctx,q),/not enabled/)
  ctx.policy=scope({...brief,cases:true,colors:true,directions:'single'})
  const result=await suggest(ctx,q)
  assert.ok(result.cases.items.some(i=>i.id==='beacon'))
  assert.ok(result.colors.matches.some(i=>i.id==='deep-tide'))
  const designs={schemaVersion:1,findings,options:[{...option(),palette:{id:'deep-tide',version:'999.0.0'}}]}
  await assert.rejects(validateDesigns(ctx,designs),/Version mismatch/)
  designs.options=[option('A',['other.css'])]
  await assert.rejects(validateDesigns(ctx,designs),/Outside approved/)
})
