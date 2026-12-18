import {createRequire} from 'node:module'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {esc,logo} from './spec-view.mjs'
import {layouts,ensure,sha,json} from './spec-model.mjs'
import {formats,primary} from './spec-writing-model.mjs'
import {examples,renderSpec} from './spec-render.mjs'
import {chart} from './spec-process.mjs'
import {chartCSS,smallChartCSS} from './spec-process-style.mjs'
import {resolveContext} from './spec-context.mjs'
import {fresh,writeNew} from './spec-io.mjs'

export async function findLayouts(query=''){
  const terms=query.toLowerCase().trim().split(/\s+/)
  const order=['SP-07',...Object.keys(layouts).filter(primary),'SP-01','SP-02','SP-03','SP-04','SP-05','SP-06','SP-08']
  return (await examples()).map(s=>{
    const [label,focus,tags]=layouts[s.layout]
    const doc=s.writing[0]
    const group=primary(s.layout)?'special':'classic'
    const method=formats[doc.type][1]
    return {id:s.layout,label,focus,title:s.title,group,method,tags:tags+' 流程圖 flowchart '+doc.title}
  }).filter(r=>terms.every(word=>Object.values(r).join(' ').toLowerCase().includes(word)))
    .sort((a,b)=>{
      const rank=r=>terms.length===1&&terms[0]&&r.label.toLowerCase().includes(terms[0])?-1:order.indexOf(r.id)
      return rank(a)-rank(b)
    })
}

function browse(){
  const input=document.querySelector('input')
  const cards=[...document.querySelectorAll('article')]
  const reset=document.querySelector('[data-reset]')
  const groups=[...document.querySelectorAll('[data-scope]')]
  let scope='all'
  for(const b of groups)b.onclick=()=>{scope=b.dataset.scope;update()}
  function update(){
    for(const b of groups)b.setAttribute('aria-pressed',String(b.dataset.scope===scope))
    const terms=input.value.toLowerCase().trim().split(/\s+/)
    const flow=document.documentElement.dataset.screen==='flow'
    for(const card of cards){
      const match=terms.every(t=>card.dataset.terms.includes(t)||flow&&card.dataset.nodes.includes(t))
      card.hidden=scope!=='all'&&card.dataset.group!==scope||!match
    }
    const n=cards.filter(c=>!c.hidden).length
    document.querySelector('output').textContent=n+' / '+cards.length+' 種版型'
    reset.hidden=n!==0
  }
  function size(screen){
    document.documentElement.dataset.screen=screen
    for(const button of document.querySelectorAll('[data-device]'))button.setAttribute('aria-pressed',String(button.dataset.device===screen))
    input.placeholder=screen==='flow'?'找案例、角色或流程節點':'找版型、用途或案例名稱'
    update()
    if(screen==='flow')return
    for(const image of document.querySelectorAll('.preview img'))image.src=image.dataset[screen]
    for(const frame of document.querySelectorAll('iframe')){
      frame.width=screen==='mobile'?390:1440
      frame.height=screen==='mobile'?844:900
      frame.style.transform='scale('+frame.parentElement.clientWidth/Number(frame.width)+')'
    }
  }
  function view(){
    size(location.hash==='#flowcharts'?'flow':location.hash==='#mobile'?'mobile':'desktop')
  }
  for(const button of document.querySelectorAll('[data-device]'))button.onclick=()=>{
    const screen=button.dataset.device
    const hash=screen==='flow'?'#flowcharts':screen==='mobile'?'#mobile':''
    history.replaceState(null,'',location.href.split('#')[0]+hash)
    view()
  }
  addEventListener('hashchange',view)
  input.oninput=update
  reset.onclick=()=>{scope='all';input.value='';update();input.focus()}
  const observer=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const frame=target.querySelector('iframe')
      if(frame)frame.style.transform='scale('+target.clientWidth/Number(frame.width)+')'
    }
  })
  for(const preview of document.querySelectorAll('.preview'))observer.observe(preview)
  view()
}
const css=`
:root{font:15px/1.55 "Segoe UI","Microsoft JhengHei",system-ui,sans-serif;color:#142e37;background:#f4f7f7;scrollbar-gutter:stable}
*{box-sizing:border-box;min-width:0}body,h1,h2,p,figure{margin:0}body{overflow-wrap:anywhere}
.wrap,main{max-width:1560px;margin:auto;padding-inline:clamp(16px,2.4vw,38px)}
header{color:#fff;background:#102d34;border-top:3px solid #64ddb9}
.brand,.tools,.switch,.cap,.label{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.brand{padding-top:11px;font-size:19px;font-weight:650;letter-spacing:-.6px}
.brand svg{width:29px;color:#75e8c1}
.brand small{margin-left:auto;letter-spacing:.08em;color:#8be4cd;font:600 .8rem Consolas,monospace}
h1{font-size:1.25rem;letter-spacing:.01em;line-height:1.2;border-left:1px solid #45616a;padding-left:15px;margin-left:6px}
header p{color:#d3e4e6;padding:7px 0 12px;font-size:.96rem}
.tools{gap:11px;margin:12px 0}
input,button{font:inherit;border:1px solid #c6d3d6;border-radius:6px;background:white;padding:6px 12px;color:inherit}
input{flex:1 1 240px;max-width:485px}
output{margin-right:auto;color:#415964}
button{cursor:pointer;font-weight:600}
button[aria-pressed=true]{color:white;background:#006856;border-color:#006856}
button:hover{border-color:#006856}
:focus-visible{outline:3px solid #ca5705;outline-offset:4px}
.label span{margin-left:auto;background:#ebf3f1;padding:2px 7px;border-radius:4px;letter-spacing:0}
.switch{gap:4px}
article:not([hidden]){display:flex;flex-direction:column}
.case{flex:1}
.catalog{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-bottom:60px}
article{border-radius:9px;background:white;border:1px solid #d4dfe2}
article:hover{border-color:#69878d}
a{text-decoration:none;color:inherit;display:block;border-radius:inherit}
figure{padding:11px;border-radius:8px 8px 0 0;background:var(--wash);background-image:radial-gradient(#1941591a 1px,transparent 1px);background-size:12px 12px}
.preview{max-width:100%;aspect-ratio:1440/900;position:relative;overflow:hidden;pointer-events:none;background:#fff;border-radius:7px;box-shadow:0 6px 15px #122a3717,0 0 0 1px #28434610}
iframe{position:absolute;inset:0;border:0;transform-origin:top left}
img{display:block;width:100%;height:auto}
[data-screen=mobile] .preview{width:180px;aspect-ratio:390/844;margin:auto}
[data-screen=mobile] .catalog{grid-template-columns:repeat(auto-fit,minmax(min(100%,305px),1fr))}
.content{padding:10px 14px}
.label{font:600 .81rem Consolas,monospace;color:#006353;letter-spacing:.04em}
h2{font-size:1.15rem;margin:2px 0}.content p{color:#49606b;font-size:.94rem}
.cap{justify-content:space-between;flex-wrap:nowrap}.cap span{font-size:1.45rem;color:#006353}
article{--wash:#d6eae7}article:nth-child(4n+2){--wash:#dee5f4}article:nth-child(4n+3){--wash:#ede6d8}article:nth-child(4n+4){--wash:#dfebdd}
article nav{display:flex;flex-wrap:wrap;gap:4px 12px;border-top:1px solid #dce5e6;padding:5px 13px;justify-content:space-between}
article nav a{padding:5px 0;font-size:.91rem;color:#005a4b}
article nav a:hover{text-decoration:underline;text-underline-offset:4px}
article nav b{font:600 .85rem Consolas,monospace}
${chartCSS}${smallChartCSS}
.flow-sheet{display:none;background:white;padding:6px 10px 10px;--ink:#142e37;--muted:#465f68;--paper:white;--accent:#006757;--tint:#d9f5ee;--soft:#eef4f4;--warning:#965a14}
.flow-sheet figcaption{display:flex;justify-content:space-between;flex-wrap:wrap;gap:3px 12px;color:var(--muted);border-block:1px solid #dce5e6;padding:6px 0;font-size:.87rem}
.flow-sheet figcaption b{color:var(--accent)}
[data-screen=flow] .flow-sheet{display:block}
[data-screen=flow] .case{flex:0}
[data-screen=flow] .case figure,[data-screen=flow] .case p{display:none}
[data-screen=flow] article nav{margin-top:auto}
[data-screen=flow] .pc-node:hover :is(rect,path),[data-screen=flow] .pc-node:focus-visible :is(rect,path){fill:#c2f4e9}
@media(max-width:1120px){.catalog{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){.catalog{grid-template-columns:1fr}.tools input{max-width:none;flex-basis:100%}.tools{gap:10px}.switch{gap:5px}button{padding:8px 10px}.brand small{display:none}h1{font-size:1.03rem;padding-left:8px;margin-left:0}.brand{font-size:17px;gap:7px}.brand svg{width:24px}
.content{padding:10px 12px}article nav{gap:3px 7px;padding:5px 10px}article nav a{padding:8px 0}
header p{font-size:.88rem}.wrap,main{padding-inline:11px}}
@media print{.tools{display:none}article{break-inside:avoid}header,header p{background:white;color:black}}
`
function galleryPage(items,images,docs){
  const cards=items.map(item=>{
    const {id,title,label,focus}=item
    const doc=docs.find(s=>s.layout===id)
    const nodes=doc.flows.flatMap(f=>f.process).reduce((n,v)=>n+(v.branch?2:1),0)
    const keys=doc.flows.flatMap(f=>[f.title,...f.process.flatMap(v=>[v,...(v.branch?[v.branch]:[])].map(n=>n.actor+' '+n.title))]).join(' ').toLowerCase()
    const sheets=doc.flows.map(f=>{
      const forks=f.process.filter(v=>v.branch).map(v=>v.branch)
      return `<figure class="flow-sheet"><figcaption><b>${esc(f.title)}</b>
        <span>${forks.length} 個判斷 · ${forks.filter(b=>b.returnTo).length} 條返回</span></figcaption>
        ${chart(f,true,id+'/workflows.html')}</figure>`
    }).join('')
    const path=id+'/index.html'
    const view=images?`<img src="previews/${id}-desktop.webp" data-desktop="previews/${id}-desktop.webp" data-mobile="previews/${id}-mobile.webp" alt="">`:
      `<iframe src="${path}" title="${label}縮圖" tabindex="-1" inert width="1440" height="900"></iframe>`
    return `<article data-nodes="${esc(keys)}" data-group="${item.group}" data-terms="${esc(Object.values(item).join(' ').toLowerCase())}"><a class="case" href="${path}"><figure aria-hidden="true"><div class="preview">${view}</div></figure>
     <div class="content"><div class="label">${id}　/　${label}<span>${item.group==='classic'?'附 '+item.method:'專題版型'}</span></div><div class="cap"><h2>${esc(title)}</h2><span aria-hidden="true">↗</span></div><p>${focus}</p></div></a>${sheets}
     <nav aria-label="${esc(title)} 章節">
       <a href="${id}/requirements.html">需求 <b>${doc.requirements.length}</b></a><a href="${id}/workflows.html">流程圖 <b>${nodes} 節點</b></a>
       <a href="${id}/api.html">API <b>${doc.api.length}</b></a><a href="${id}/acceptance.html">驗收 <b>${doc.acceptance.length}</b></a>
     </nav></article>`
  }).join('\n')
  return `<!doctype html>
<html lang="zh-Hant-TW" data-screen="desktop"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self' file:; script-src 'self' file:; frame-src 'self' file:; img-src 'self' file:; base-uri 'none'">
<title>網頁規格書圖鑑 · DesignWeave</title>
<link rel="stylesheet" href="gallery.css"><script src="gallery.js" defer></script></head>
<body><header><div class="wrap"><div class="brand">${logo}DesignWeave <h1>網頁規格書圖鑑</h1><small>SPEC LIBRARY　/　${items.length}</small></div>
<p>每案八章。點縮圖看完整規格，切到「流程圖」可選節點演練分支，再由驗收編號回查 API。</p></div></header>
<main><div class="tools"><input type="search" placeholder="找版型、用途或案例名稱" aria-label="搜尋版型"><output role="status"></output>
<div class="switch" role="group" aria-label="版型分類"><button data-scope="all">全部</button><button data-scope="classic">原版增補</button><button data-scope="special">新寫法</button></div>
<div class="switch" role="group" aria-label="預覽方式"><button data-device="desktop">桌面</button><button data-device="mobile">手機</button><button data-device="flow">流程圖</button></div>
<button data-reset hidden>清除搜尋</button></div>
<div class="catalog">${cards}</div></main></body></html>\n`
}

// Chromium can wrap the opaque VP8 frame in VP8X with an ICC profile.
// Keep the encoded frame byte-for-byte in the same single-frame container as the site gallery.
function singleFrame(input,width,height){
  ensure(input.toString('ascii',0,4)==='RIFF'&&input.toString('ascii',8,12)==='WEBP','Invalid WebP')
  let frame
  for(let i=12;i<input.length;){
    const tag=input.toString('ascii',i,i+4)
    const n=input.readUInt32LE(i+4),end=i+8+n+(n%2)
    ensure(end<=input.length&&['VP8X','ICCP','VP8 '].includes(tag),'Unknown WebP chunk')
    if(tag==='VP8 '){
      ensure(!frame&&input.readUInt16LE(i+14)===width&&input.readUInt16LE(i+16)===height,'Unexpected preview dimensions')
      frame=input.subarray(i,end)
    }
    i=end
  }
  ensure(frame,'Missing WebP frame')
  const output=Buffer.concat([input.subarray(0,12),frame])
  output.writeUInt32LE(output.length-8,4)
  return output
}
// Only these bundled, immutable examples are photographed. Never navigate user-entered URLs.
async function capture(root,items,chromium){
  const browser=await chromium.launch()
  const images={}
  try{
    for(const [device,width,height] of [['desktop',1440,900],['mobile',390,844]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,locale:'zh-TW',reducedMotion:'reduce'})
      const session=await page.context().newCDPSession(page)
      for(const {id} of items){
        await page.goto(pathToFileURL(join(root,id,'index.html')).href)
        await page.evaluate(()=>document.fonts.ready)
        ensure(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Unexpected overflow '+id)
        const {data}=await session.send('Page.captureScreenshot',{format:'webp',quality:91})
        const bytes=singleFrame(Buffer.from(data,'base64'),width,height)
        const path='previews/'+id+'-'+device+'.webp'
        await writeNew(root,{[path]:bytes})
        images[path]={width,height,sha256:sha(bytes)}
      }
      await page.close()
    }
    return {browser:browser.version(),images}
  }finally{await browser.close()}
}
// The release packager supplies reviewed thumbnails separately and verifies their source hashes.
export async function gallery(folder,{screenshots=false,prepared=null}={}){
  const playwright=screenshots?createRequire(resolve('package.json'))('playwright'):null
  const items=await findLayouts()
  const root=await fresh(folder)
  const docs=await examples()
  for(const s of docs){
    const location=await fresh(join(root,s.layout))
    await writeNew(location,renderSpec(s,{back:true,...await resolveContext(s)}))
  }
  const captureInfo=screenshots?await capture(root,items,playwright.chromium):prepared
  await writeNew(root,{'index.html':galleryPage(items,!!captureInfo,docs),'gallery.css':css,
    'gallery.js':'('+browse.toString()+')()\n','gallery.json':json({schemaVersion:1,items,capture:captureInfo})})
  return {index:join(root,'index.html'),layouts:items.length,previews:captureInfo?'webp':'live'}
}
