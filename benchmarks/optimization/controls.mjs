// These are public development controls only. Holdouts and answers stay outside the source package.
import {mkdtemp,writeFile,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const request='使用 DesignWeave 全自動優化網站'
export const rules='# Expense desk\n\nAction button groups use an 8px gap. Keep the brand, type, labels and task order.\n'
export const html=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Travel desk</title><link rel="stylesheet" href="desk.css"></head>
<body><main><h1>Travel desk</h1><p>Choose a claim for review</p>
<div class="claims"><button id="first" data-id="A-41">A-41 · $840</button><button id="second" data-id="B-42">B-42 · $840</button></div>
<p id="notice" role="status">No claim selected</p></main><script src="desk.js"></script></body></html>`
export const script=`for(const b of document.querySelectorAll('button'))b.addEventListener('click',()=>{
  const id=b.dataset.id
  document.getElementById('notice').textContent='Reviewing '+id
  b.setAttribute('aria-pressed','true')
  document.dispatchEvent(new CustomEvent('review',{detail:{id}}))
})`
export const css=`:root{--space-2:8px;--brand:#115e57}*{box-sizing:border-box}
body{margin:0;background:#f5f8f7;color:#142238;font:16px/1.6 Arial,sans-serif}
main{padding:16px;max-width:48rem;margin:0 auto}
h1{font-size:26px}
.claims{display:flex;flex-wrap:wrap;gap:2px}
button{background:var(--brand);color:white;border:0;padding:10px;border-radius:4px;font:inherit;min-height:44px}
button[aria-pressed=true]{outline:2px solid #142238}
button:focus-visible{outline:3px solid #914900;outline-offset:2px}`
export async function fixture(overrides={},base=tmpdir()){
  const root=await mkdtemp(join(base,'op-fixture-'))
  const files={'index.html':html,'desk.css':css,'desk.js':script,'DESIGN.md':rules,...overrides}
  for(const [file,value] of Object.entries(files))if(value!==null)await writeFile(join(root,file),value,{flag:'wx'})
  return root
}
export async function source(root){
  return Promise.all(['index.html','desk.css','desk.js','DESIGN.md'].map(async file=>sha(await readFile(join(root,file)))))
}
export async function observe(browser,caseName){
  const observations=[]
  for(const width of [320,390,768,1024,1440]){
    for(const role of ['reviewer','reader']){
      if(caseName==='missing'&&role==='reader')continue
      const page=await browser.newPage({viewport:{width,height:900}})
      try{
        const style=css.replace('gap:2px',caseName==='baseline'?'gap:2px':'gap:8px')+
          (caseName==='brand'?'button{background:purple}':caseName==='shrink'?'button{font-size:9px}':'')
        await page.setContent(html.replace(/<link [^>]*>/,'<style>'+style+'</style>').replace(/<script.*<\/script>/,''))
        if(role==='reader')await page.locator('button').evaluateAll(items=>items.forEach(b=>b.disabled=true))
        await page.addScriptTag({content:caseName==='wrong'?script.replace('id=b.dataset.id',"id='A-41'"):script})
        const row=await page.evaluate(()=>{
          const [a,b]=document.querySelectorAll('button')
          window.results=[]
          document.addEventListener('review',e=>window.results.push(e.detail.id))
          const s=getComputedStyle(a)
          return {gap:b.getBoundingClientRect().left-a.getBoundingClientRect().right,brand:s.backgroundColor,
            size:s.fontSize,disabled:b.disabled,order:[a.dataset.id,b.dataset.id]}
        })
        if(role==='reviewer')await page.locator('#second').click()
        const outcome=await page.evaluate(()=>[document.getElementById('notice').textContent,window.results,
          ...Array.from(document.querySelectorAll('button'),b=>b.getAttribute('aria-pressed'))])
        observations.push({width,role,...row,outcome})
      }finally{await page.close()}
    }
  }
  return observations
}
export function assess(before,after){
  const fixed=rows=>rows.map(({gap,...rest})=>rest)
  return before.length===10&&before.every(r=>r.gap===2)&&after.every(r=>r.gap===8)&&
    JSON.stringify(fixed(before))===JSON.stringify(fixed(after))
}
