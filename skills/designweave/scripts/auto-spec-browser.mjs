import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {ensure} from './spec-model.mjs'
import {pages} from './spec-view.mjs'
import {checkProject} from './spec-project.mjs'
import {browserSession} from './auto-spec-chrome.mjs'
import {inspectScreen,contents,printAudit} from './auto-spec-screen.mjs'

export const widths=[320,390,768,1024,1440]
const chapterIds=(doc,name)=>({
  requirements:doc.requirements,interfaces:doc.screens,workflows:doc.flows,acceptance:doc.acceptance,api:doc.api
}[name]||[]).map(r=>r.id)
function checkLinks(inventory,report){
  for(const [name,{ids,links,deep}] of Object.entries(inventory)){
    if(new Set(ids).size!==ids.length)report.issues.push(name+'/duplicate-id')
    for(const id of deep)report.issues.push(name+'/hidden-link@'+id)
    for(const href of links){
      const [page,hash]=href.split('#')
      const target=page?page.replace(/\.html$/,''):name
      if(/^(?:data\/(?:spec|acceptance|requirements)\.json|(?:data\/history|evidence)\/[\w./-]+)$/.test(page)&&!hash)continue
      if(!Object.hasOwn(inventory,target)||hash&&!inventory[target].ids.includes(hash))
        report.issues.push(name+'/missing-target@'+target+'#'+(hash||''))
      report.links++
    }
  }
}
async function examine({call,evaluate,product,errors},folder,doc){
  const inventory={}
  const report={browser:product,status:'passed',issues:[],views:0,printed:0,keyboard:0,links:0,contrast:0,boxes:0,controls:0,pages:[]}
  const key=async(key,code)=>{
    for(const type of [key==='Enter'?'keyDown':'rawKeyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code:key,...type==='keyDown'?{text:'\r',unmodifiedText:'\r'}:{},windowsVirtualKeyCode:code,nativeVirtualKeyCode:code})
  }
  const size=width=>call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false})
  for(const name of Object.keys(pages)){
    const target=pathToFileURL(join(folder,name+'.html')).href
    await size(1440)
    const result=await call('Page.navigate',{url:target})
    ensure(!result.errorText,'Could not load offline page')
    let ready=false
    for(let n=0;n<80&&!ready;n++){
      try{ready=await evaluate(url=>location.href===url&&document.readyState==='complete'&&document.styleSheets.length>0,target)}catch{}
      if(!ready)await new Promise(resolve=>setTimeout(resolve,30))
    }
    ensure(ready,'Page did not become ready: '+name)
    await evaluate(async()=>{await document.fonts.ready})
    await key('Tab',9)
    const focused=await evaluate(()=>{
      const el=document.activeElement
      return el?.matches('a.skip:focus-visible')&&getComputedStyle(el).outlineStyle!=='none'&&el.getBoundingClientRect().top>=-1
    })
    const before=await evaluate(()=>{
      document.querySelector('[data-theme-switch]').focus()
      return document.documentElement.dataset.theme
    })
    await key('Enter',13)
    const switched=await evaluate(()=>document.documentElement.dataset.theme!==undefined&&document.activeElement.matches('[data-theme-switch]')?
      document.documentElement.dataset.theme:'')
    if(!focused||!switched||switched===before)report.issues.push(name+'/keyboard')
    else report.keyboard++
    for(const width of widths){
      await size(width)
      const themes=new Set()
      for(let mode=0;mode<2;mode++){
        const screen=await evaluate(inspectScreen)
        themes.add(screen.theme)
        const view=name+'/'+width+'/'+screen.theme
        if(screen.width!==width||!screen.boxes||!screen.contrast)report.issues.push(view+'/no-measurements')
        report.issues.push(...screen.issues.map(x=>view+'/'+x))
        for(const k of ['contrast','boxes','controls'])report[k]+=screen[k]
        report.views++
        await evaluate(()=>document.querySelector('[data-theme-switch]').click())
      }
      if(!themes.has('light')||!themes.has('dark'))report.issues.push(name+'/'+width+'/missing-theme')
    }
    inventory[name]=await evaluate(contents)
    await size(794)
    await call('Emulation.setEmulatedMedia',{media:'print'})
    const missing=await evaluate(printAudit,chapterIds(doc,name))
    report.issues.push(...missing.map(x=>name+'/'+x))
    const {data}=await call('Page.printToPDF',{printBackground:true,paperWidth:210/25.4,paperHeight:297/25.4,
      marginTop:.4,marginBottom:.4,marginLeft:.4,marginRight:.4,preferCSSPageSize:false})
    const pdf=Buffer.from(data,'base64').toString('latin1')
    const count=(pdf.match(/\/Type\s*\/Page\b/g)||[]).length
    if(!pdf.startsWith('%PDF-')||!pdf.includes('%%EOF')||!count)report.issues.push(name+'/print')
    else report.printed++
    report.pages.push({name,count,headings:inventory[name].headings})
    await call('Emulation.setEmulatedMedia',{media:'screen'})
  }
  checkLinks(inventory,report)
  report.issues.push(...errors)
  report.issues=[...new Set(report.issues)]
  if(report.issues.length||report.printed!==8||report.views!==80||report.keyboard!==8||!report.links)report.status='failed'
  return report
}
export async function inspectBrowser(root,folder,doc){
  // Reproduce all generated bytes with the trusted renderer before allowing any script to load.
  await checkProject(folder)
  const skipped={status:'unverified',issues:['browser-unavailable'],views:0,printed:0,keyboard:0,links:0}
  try{
    const report=await browserSession(root,driver=>examine(driver,folder,doc))
    return report||skipped
  }catch(error){
    return {...skipped,issues:['browser-incomplete'],reason:/^(?:Timeout in |Browser rejected |Page did not become ready|Document check|Browser stopped)/.test(error.message)?error.message:'Browser check interrupted'}
  }
}
