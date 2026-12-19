// Exercise the real offline page. The optional palette pass checks mappings and
// geometry, not every pixel or every business state of the old sites.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const index=JSON.parse(await readFile(new URL('../../library/extended/workflows.json',import.meta.url)))
const args=process.argv.slice(2)
const all=args.includes('--all-colors'),only=args.filter(v=>v!=='--all-colors')
const ids=only.length?only:index.map(r=>r.id)
assert.ok(ids.length===new Set(ids).size&&ids.every(id=>index.some(r=>r.id===id)))
const base=process.env.DESIGNWEAVE_EXTENDED?
  pathToFileURL(resolve(process.env.DESIGNWEAVE_EXTENDED,'examples/extended/index.html')):new URL('../../examples/extended/index.html',import.meta.url)
const palettes=JSON.parse((await readFile(new URL('../../library/flagships/shared/palettes.js',import.meta.url),'utf8')).split('window.WeavePalettes=')[1].trim().replace(/;$/,''))
const widths=[320,390,768,920,1024,1440]
const browser=await chromium.launch({args:['--mute-audio']})
const failures=[]
const summary={sites:ids.length,screen:0,print:0,keyboard:0,paletteViews:0,textSamples:0,backdropSamples:0,skippedSurfaces:0}
const totals=Object.fromEntries(Array.from(ids,id=>[id,0]))

// Use composed colors for plain HTML text and sample complex backdrops below.
// Exclude disabled controls, form values and drawing contents.
function inspect({contrast,print}){
  const problems=[],backdrops=[]
  const doc=document.documentElement
  const scope=document.querySelector('dw-workbench').shadowRoot
  const width=doc.clientWidth
  let samples=0,skipped=0
  if(doc.scrollWidth>width+1)problems.push('viewport '+doc.scrollWidth+'/'+width)
  const identify=e=>[e.localName,e.id,e.className,e.dataset.cmd||e.dataset.field||e.dataset.pick].filter(Boolean).join('.')
  const visible=e=>e.getClientRects().length&&!e.closest('[hidden],.sr,dialog:not([open])')
  for(const el of scope.querySelectorAll('header,main,.panel,.sheet,.stack,.titleblock,.split,.seg,.actions,footer,button,a,select')){
    if(!visible(el)||el.matches('.skip')||el.closest('.scroll'))continue
    if(el.scrollWidth>el.clientWidth+2&&el.clientWidth)problems.push(identify(el)+' '+el.scrollWidth+'/'+el.clientWidth)
  }
  if(!print){
    for(const el of scope.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href]')){
      if(!visible(el)||el.matches('.skip')||el.closest('.scroll'))continue
      const target=el.matches('input[type=checkbox]')?el.closest('label')||el:el
      const r=target.getBoundingClientRect()
      if(r.left< -1||r.right>width+1)problems.push('outside '+identify(el))
      if(r.width<23.95||r.height<23.95)problems.push('target '+identify(el)+' '+Math.floor(r.width)+'x'+Math.floor(r.height))
      if(!el.matches('input,textarea,select')&&!el.textContent.trim()&&!el.ariaLabel&&!el.title)problems.push('unlabeled '+identify(el))
    }
  }
  if(contrast){
    const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
    const colors=new Map()
    const rgba=css=>{
      if(!colors.has(css)){
        c.clearRect(0,0,1,1);c.fillStyle=css;c.fillRect(0,0,1,1)
        colors.set(css,[...c.getImageData(0,0,1,1).data])
      }
      return colors.get(css)
    }
    const light=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      .reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)
    const failures=new Set()
    for(const el of scope.querySelectorAll('header *,main *,footer *')){
      if(!(el instanceof HTMLElement)||!visible(el)||el.closest('svg,option,:disabled,.sr,.scroll [hidden],script,style')||
        ![...el.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue
      const css=getComputedStyle(el)
      if(css.visibility!=='visible')continue
      const fg=rgba(css.color)
      const bg=[0,0,0]
      let opacity=0
      for(let n=el;n&&opacity<.999;n=n.parentElement){
        const s=getComputedStyle(n)
        if(s.backgroundImage!=='none'||getComputedStyle(n,'::before').backgroundImage!=='none'||getComputedStyle(n,'::after').backgroundImage!=='none'||s.filter!=='none'||s.opacity!=='1'||s.mixBlendMode!=='normal')break
        const color=rgba(s.backgroundColor)
        const weight=color[3]/255*(1-opacity)
        for(let i=0;i<3;i++)bg[i]+=weight*color[i]
        opacity+=weight
      }
      if(fg[3]<255){skipped++;continue}
      const a=light(fg),b=light(bg)
      const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
      const size=parseFloat(css.fontSize)
      const goal=size>=24||size>=18.667&&+css.fontWeight>=700?3:4.5
      if(opacity<.999){
        for(const node of el.childNodes){
          if(node.nodeType!==3||!node.data.trim())continue
          const r=document.createRange()
          r.selectNodeContents(node)
          for(const rect of r.getClientRects()){
            if(rect.width>0&&rect.height>0)backdrops.push({el:identify(el),ink:a,goal,
              left:rect.left+scrollX,right:rect.right+scrollX,top:rect.top+scrollY,bottom:rect.bottom+scrollY})
          }
        }
        continue
      }
      samples++
      if(ratio<goal){
        const code=identify(el)+' '+ratio.toFixed(2)+'/'+goal
        if(!failures.has(code)){
          problems.push(code+' '+el.textContent.trim().slice(0,12)+' '+fg.slice(0,3)+' on '+bg.map(Math.round))
          failures.add(code)
        }
      }
    }
  }
  return {problems:[...new Set(problems)],samples,skipped,backdrops}
}

// Measure the rendered backdrop under text ink, including pseudo-elements
// and photos. The screenshot is held in memory for a local contrast check.
async function checkBackdrops(page,boxes){
  const picture=await page.screenshot({fullPage:true,animations:'disabled',caret:'hide',
    style:'*{-webkit-text-fill-color:transparent!important;text-shadow:none!important}'})
  return page.evaluate(async({b64,boxes})=>{
    const image=new Image()
    image.src='data:image/png;base64,'+b64
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.width;canvas.height=image.height
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.drawImage(image,0,0)
    const light=Array.from({length:256},(_,i)=>i/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    const results=[]
    for(const box of boxes){
      const {ink,goal}=box
      const x=Math.max(0,Math.floor(box.left)),y=Math.max(0,Math.floor(box.top))
      const w=Math.min(canvas.width,Math.ceil(box.right))-x,h=Math.min(canvas.height,Math.ceil(box.bottom))-y
      if(w<1||h<1){results.push(box.el+' outside backdrop');continue}
      const rgba=ctx.getImageData(x,y,w,h).data
      let worst=21
      for(let i=0;i<rgba.length;i+=4){
        const b=.2126*light[rgba[i]]+.7152*light[rgba[i+1]]+.0722*light[rgba[i+2]]
        worst=Math.min(worst,(Math.max(b,ink)+.05)/(Math.min(b,ink)+.05))
      }
      if(worst<goal)results.push('backdrop '+box.el+' '+worst.toFixed(2)+'/'+goal)
    }
    return results
  },{b64:picture.toString('base64'),boxes})
}

function mapColors(palettes){
  const scope=document.querySelector('dw-workbench').shadowRoot
  const root=scope.querySelector('.dw-theme')
  const picker=scope.querySelector('#palette'),mode=scope.querySelector('.utilities [data-cmd=mode]')
  const keys=Object.keys(palettes)
  if(keys.length!==120||picker.options.length!==121)throw Error('Palette inventory')
  const values=()=>JSON.stringify([...scope.querySelectorAll('main input,main textarea,main select,main [aria-pressed]')].map(n=>[n.value,n.checked,n.ariaPressed]))
  const before=values()
  const apply=key=>{picker.value=key;picker.dispatchEvent(new Event('change',{bubbles:true}))}
  const styles=getComputedStyle(root)
  const selected=new Set()
  for(const key of keys){
    apply(key)
    for(let i=0;i<2;i++){
      const active=root.dataset.mode
      const tokens=palettes[key][active]
      for(const role of ['bg','panel','soft','tint','ink','muted','line','control','accent','on','ok','bad','warn','focus','chart','chart2','cursor']){
        if(!tokens[role]||styles.getPropertyValue('--'+role).trim()!==tokens[role])throw Error('Mapping '+[key,active,role].join('/'))
      }
      if(root.dataset.palette!==key||root.scrollWidth>root.clientWidth+1||values()!==before)throw Error('Palette state '+key+'/'+active)
      selected.add(key+'/'+active)
      mode.click()
    }
  }
  apply('')
  if(selected.size!==240||root.dataset.palette!=='brand'||values()!==before)throw Error('Restore brand')
  return selected.size
}

async function check(page,id){
  await page.goto(new URL('../'+id+'/index.html#workbench',base).href)
  await page.locator('html[data-step=edit] dw-workbench main h1').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  // The route places focus on the heading in its next animation frame.
  // Verify that handoff before starting the separate keyboard sequence.
  await page.locator('dw-workbench main h1:focus').waitFor()
  await page.locator('dw-workbench a.product').focus()
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('dw-workbench [data-cmd=edit]:focus').count(),1,'Tab should reach Edit')
  await page.keyboard.press('Enter')
  await page.locator('dw-workbench main h1:focus').waitFor()
  const settings=page.locator('.utilities [data-cmd=settings]')
  await settings.focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#work-settings[open] :focus').count(),1,'Enter should focus a control inside settings')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.utilities [data-cmd=settings]:focus').count(),1,'Escape should return focus to settings')
  summary.keyboard++
  const mode=page.locator('.utilities [data-cmd=mode]')
  for(const width of widths){
    await page.setViewportSize({width,height:width<621?844:900})
    for(const pass of ['initial','alternate']){
      const {problems,samples,skipped,backdrops}=await page.evaluate(inspect,{contrast:true,print:false})
      if(backdrops.length){
        problems.push(...await checkBackdrops(page,backdrops))
        summary.backdropSamples+=backdrops.length
      }
      summary.textSamples+=samples
      summary.skippedSurfaces+=skipped
      summary.screen++
      for(const p of problems)failures.push([id,width,pass,p])
      await mode.evaluate(el=>el.click())
    }
    if(all&&(width===390||width===1440)){
      const views=await page.evaluate(mapColors,palettes)
      totals[id]+=views
      summary.paletteViews+=views
    }
  }
  await page.setViewportSize({width:794,height:1123})
  await page.emulateMedia({media:'print'})
  const print=await page.evaluate(inspect,{contrast:false,print:true})
  for(const p of print.problems)failures.push([id,'print',p])
  assert.equal(await page.locator('dw-workbench main h1:visible').count(),1)
  assert.equal(await page.locator('header nav:visible,#foot:visible,.utilities:visible').count(),0)
  summary.print++
  await page.emulateMedia({media:'screen'})
}

try{
  await Promise.all(Array.from({length:Math.min(3,ids.length)},async(_,worker)=>{
    const page=await browser.newPage({offline:true})
    page.setDefaultTimeout(8000)
    const events=[]
    page.on('pageerror',err=>events.push(err.message))
    page.on('requestfailed',r=>events.push(r.url()))
    page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))events.push(r.url())})
    for(let i=worker;i<ids.length;i+=3){
      try{await check(page,ids[i])}
      catch(e){failures.push([ids[i],e.message.slice(0,180)]);await page.emulateMedia({media:'screen'})}
      for(const event of events.splice(0))failures.push([ids[i],event])
    }
    await page.close()
  }))
}finally{await browser.close()}
console.log(JSON.stringify(summary))
if(failures.length){
  const grouped=new Map()
  for(const item of failures){
    const code=item[0]+' / '+item.at(-1)
    if(!grouped.has(code))grouped.set(code,[])
    grouped.get(code).push(item.slice(1,-1).join(' '))
  }
  for(const [key,values] of grouped)console.error(key,'at',values.slice(0,4).join(','))
  throw Error('Audit failed in '+grouped.size+' groups')
}
assert.equal(summary.screen,ids.length*widths.length*2)
assert.equal(summary.print,ids.length)
assert.equal(summary.keyboard,ids.length)
if(all)assert.ok(Object.values(totals).every(n=>n===480))
