// Generate a review candidate outside the approved paths. Figures describe visible layouts only.
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=path=>readFile(join(root,path))
const data=async name=>JSON.parse(await read('skills/designweave/assets/'+name+'.json'))
const signature=async name=>createHash('sha256').update(await read(name)).digest('hex')
assert.ok(process.argv[2],'Supply a new file for review')
const output=resolve(process.argv[2])
const products=await data('product-cases'),queue=[...products.entries],records=new Map(),errors=[]
const inputs={}
for(const path of ['library/extended/sites.json','examples/site.js','examples/site.css','library/extended/workflows.json',
  ...['product-cases','extended-cases','cases','flagship-pack','flagship-lock'].map(n=>'skills/designweave/assets/'+n+'.json')])
  inputs[path]=await signature(path)
const browser=await chromium.launch({args:['--mute-audio']})
const report={schema:1,browser:browser.version(),inputs,sizes:[[1440,900],[390,844]],entries:[]}
function sample(){
  const shown=e=>e.getClientRects().length&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})
  const elements=[]
  function visit(root){
    for(const e of root.querySelectorAll('*')){
      if(e.shadowRoot)visit(e.shadowRoot)
      if(e.namespaceURI==='http://www.w3.org/1999/xhtml'&&shown(e))elements.push(e)
    }
  }
  visit(document)
  const all=s=>elements.filter(e=>e.matches(s))
  const first=sel=>all(sel)[0]
  const title=first('h1,h2,[role=heading]')||first('main,[role=main]')||document.body
  const nav=first('nav,[role=navigation]'),box=nav?.getBoundingClientRect()
  const position=!box?'none':box.width>box.height?'row':box.x<innerWidth/2?'left':'right'
  const controls=all('button,input,select,textarea,summary,[role=button],[role=tab],a[href]')
  const heights=controls.map(c=>Math.round(c.getBoundingClientRect().height)).sort((a,b)=>a-b)
  const median=heights.length?heights[Math.floor(heights.length/2)]:0
  const visible=controls.filter(e=>{const b=e.getBoundingClientRect();return b.bottom>0&&b.y<innerHeight&&b.x<innerWidth&&b.right>0})
  const type=sel=>all(sel).length
  const font=Math.round(parseFloat(getComputedStyle(title).fontSize))
  const ink=getComputedStyle(title).color.match(/\d+/g)?.slice(0,3).map(Number)||[0,0,0]
  return {navigation:position,controls:controls.length,above:visible.length,target:median,title:font,
    tone:ink.reduce((a,b)=>a+b,0)>430?'dark':'light',sections:type('article,section,[role=region]'),
    rows:type('li,tr,[role=row]'),fields:type('input,select,textarea'),regions:type('main,[role=main],aside,nav,footer,header'),
    tables:type('table,[role=grid],[role=table]'),media:type('img,video,canvas,figure'),body:document.body.innerText.length>0}
}
let count=0
async function worker(){
  while(queue.length){
    const {id,version,layout}=queue.shift()
    const source=layout?'examples/'+id+'/index.html':'library/flagships/'+id+'/site/index.html'
    const views=layout?['home','workbench']:['home',...(await data('flagship-'+id)).patterns.map(p=>p.view)]
    inputs[source]=await signature(source)
    const samples=[]
    const ctx=await browser.newContext({locale:'zh-TW',colorScheme:'light',offline:true,reducedMotion:'reduce',timezoneId:'UTC'})
    try{
      const page=await ctx.newPage()
      page.setDefaultTimeout(6000)
      page.on('pageerror',e=>errors.push([id,e.message]))
      page.on('request',r=>{if(!/^(file:|blob:|data:)/.test(r.url()))errors.push([id,'network'])})
      for(const [width,height] of report.sizes){
        await page.setViewportSize({width,height})
        for(const view of views){
          await page.goto('about:blank')
          await page.goto(pathToFileURL(join(root,source)).href+(view==='home'?'':'#'+view))
          if(view==='workbench')await page.locator('dw-workbench #workspace h1').first().waitFor()
          if(!layout&&view!=='home')await page.waitForFunction(id=>document.body.dataset.view===id,view)
          await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})
          const facts=await page.evaluate(sample)
          assert.ok(facts.body&&facts.title>0,id+' / '+view+' / '+width)
          delete facts.body
          samples.push({width,view,...facts})
        }
      }
    }finally{await ctx.close()}
    records.set(id,{id,version,samples})
    if(++count%10===0)console.log(count,id)
  }
}
try{await Promise.all([worker(),worker()])}finally{await browser.close()}
assert.deepEqual(errors,[])
assert.equal(records.size,86)
report.entries=products.entries.map(e=>records.get(e.id))
report.inputs=Object.fromEntries(Object.entries(inputs).sort(([a],[b])=>a.localeCompare(b,'en')))
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log('Captured',records.size,report.entries.reduce((n,e)=>n+e.samples.length,0),browser.version())
