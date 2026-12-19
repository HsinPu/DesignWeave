import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {census,detect,reference} from '../benchmarks/colors/baseline.mjs'

test('color baseline binds all original states and identifies directly styled controls',async()=>{
  const data=await reference()
  const rows=JSON.parse(await readFile('skills/designweave/assets/cases.json','utf8')).entries
  assert.deepEqual(data.items.map(({id,source,states})=>[id,source,states]),rows.map(r=>[r.id,r.source,r.states.map(s=>s.id)]))
  assert.equal(rows.length,81)
  assert.equal(data.items.filter(i=>Object.values(i.root).every(Boolean)).length,58)
  assert(data.items.find(i=>i.id==='beacon').literal.includes('#99a6ff'))
  assert(data.items.find(i=>i.id==='filters').inspect.includes('theme'))
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light',offline:true})
    await page.route('**/*',r=>r.abort())
    assert.deepEqual(await census(page),data)
  }finally{await browser.close()}
})

test('color controls reject stale IDs, leakage, false zero, lost focus and a missed hard-coded button',async()=>{
  const browser=await chromium.launch()
  try{
    const p=await browser.newPage()
    const html='<style>:root{--accent:#99a6ff}button{background:#99a6ff}aside{color:#172b42}</style><main><button>切換</button><output>—</output></main><aside>外部</aside>'
    const expected={button:'rgb(28, 81, 68)',reading:'—',outside:'rgb(23, 43, 66)',hash:'current',focus:'BUTTON',mode:'light'}
    for(const fault of ['none',...Object.keys(expected)]){
      await p.setContent(html)
      const got=await p.evaluate(fault=>{
        const main=document.querySelector('main'),button=document.querySelector('button')
        button.focus()
        main.style.setProperty('--accent','#1c5144')
        main.dataset.mode=fault==='mode'?'dark':'light'
        if(fault!=='button')button.style.background='var(--accent)'
        if(fault==='reading')document.querySelector('output').value='0'
        if(fault==='outside')document.querySelector('aside').style.color='red'
        if(fault==='focus')button.blur()
        return {button:getComputedStyle(button).backgroundColor,reading:document.querySelector('output').value,
          outside:getComputedStyle(document.querySelector('aside')).color,hash:fault==='hash'?'stale':'current',focus:document.activeElement.tagName,mode:main.dataset.mode}
      },fault)
      assert.deepEqual(detect(expected,got),fault==='none'?[]:[fault])
    }
  }finally{await browser.close()}
})
