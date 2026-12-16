import {contrast} from './color-core.mjs'
import {finding} from './qa-layout.mjs'

// Keep fractional channels until comparison. Solid, integral pairs use the shared engine.
export function rgba(css){
  const m=/^rgba?\(\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\s*\)$/.exec(css)
  if(!m)return null
  const a=[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]
  return a.every((v,i)=>v>=0&&v<=(i===3?1:255))?a:null
}
function over([r,g,b,a],under){
  const alpha=a+under[3]*(1-a)
  if(!alpha)return [0,0,0,0]
  return [...[r,g,b].map((v,i)=>(v*a+under[i]*under[3]*(1-a))/alpha),alpha]
}
const hex=rgb=>'#'+rgb.slice(0,3).map(c=>c.toString(16).padStart(2,'0')).join('')
function light(rgb){
  const [r,g,b]=rgb.slice(0,3).map(c=>c/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
  return .2126*r+.7152*g+.0722*b
}
export function composite(ink,layers,canvas=[255,255,255,1]){
  let fg=rgba(ink),bg=[0,0,0,0]
  if(!fg)return null
  for(const layer of layers){
    const color=rgba(layer.background)
    if(!color||layer.unknown)return null
    fg=over(fg,color);bg=over(bg,color)
    fg[3]*=layer.opacity;bg[3]*=layer.opacity
  }
  fg=over(fg,canvas);bg=over(bg,canvas)
  const x=light(fg),y=light(bg)
  const ratio=[...fg,...bg].every(Number.isInteger)?contrast(hex(fg),hex(bg)):(Math.max(x,y)+.05)/(Math.min(x,y)+.05)
  return {fg:fg.slice(0,3),bg:bg.slice(0,3),ratio}
}
export const minimum=(size,weight)=>size>=24||size>=14*96/72&&weight>=700?3:4.5
export const sufficient=(value,limit)=>value>=limit

export function colorFacts({design={},masks=[]}={}){
  const text=[],graphics=[],components=[],missing=[],pending=[]
  const visible=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getClientRects().length
  const masked=e=>masks.some(s=>e.closest(s))
  const identify=e=>{
    const parts=[]
    while(e&&e!==document.documentElement){
      if(e.id&&document.querySelectorAll('#'+CSS.escape(e.id)).length===1){parts.unshift('#'+CSS.escape(e.id));break}
      parts.unshift(e.localName+':nth-child('+([...e.parentElement.children].indexOf(e)+1)+')')
      e=e.parentElement
    }
    return parts.join(' > ')||'html'
  }
  function location(e){
    const r=e.getBoundingClientRect()
    return {target:identify(e),rect:[r.x+scrollX,r.y+scrollY,r.width,r.height],
      locked:design.locked?.some(s=>e.matches(s))||false,
      exceptions:design.exceptions?.filter(x=>e.matches(x.selector)).map(x=>x.id)||[]}
  }
  function layers(e,adjacent=false){
    const stack=[]
    let opaque=false
    for(let a=e;a;a=a.parentElement){
      const s=getComputedStyle(a),bg=adjacent&&a===e?'rgba(0, 0, 0, 0)':s.backgroundColor
      const pseudo=['::before','::after'].some(p=>{
        const v=getComputedStyle(a,p)
        return !['none','normal'].includes(v.content)&&(v.position!=='static'||v.transform!=='none'||
          parseFloat(v.marginLeft)<0||parseFloat(v.marginRight)<0||v.mixBlendMode!=='normal')
      })
      const unknown=s.backgroundImage!=='none'||s.filter!=='none'||s.backdropFilter!=='none'||s.mixBlendMode!=='normal'||
        s.backgroundBlendMode!=='normal'||s.maskImage!=='none'||s.backgroundClip==='text'||pseudo
      stack.push({background:bg,opacity:Number(s.opacity),unknown})
      // An opaque inner surface hides outer paint. Outer opacity still applies to the group.
      if(opaque){
        stack.at(-1).unknown=s.filter!=='none'||s.mixBlendMode!=='normal'||s.maskImage!=='none'
      }
      opaque=s.opacity==='1'&&(opaque||bg.startsWith('rgb('))
    }
    return stack
  }
  const fontNames=[...document.fonts]
  for(const name of design.fonts||[]){
    const faces=fontNames.filter(f=>f.family.replace(/["']/g,'').toLowerCase()===name.toLowerCase())
    if(!faces.length||!faces.some(f=>f.status==='loaded'))missing.push(name)
  }
  for(const face of fontNames)if(face.status==='error')missing.push(face.family)
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
  const seen=new Set()
  let partial=false
  while(walker.nextNode()){
    const node=walker.currentNode,e=node.parentElement
    if(!node.data.trim()||!e||seen.has(e)||!visible(e)||e.closest('script,style,noscript,template,option'))continue
    if(text.length>=750){partial=true;break}
    seen.add(e)
    if(masked(e)){pending.push('masked-text');continue}
    const s=getComputedStyle(e),size=parseFloat(s.fontSize),height=parseFloat(s.lineHeight)
    const ink=e.closest('svg')?s.fill:s.webkitTextFillColor||s.color
    const range=document.createRange()
    range.selectNodeContents(node)
    const rect=range.getBoundingClientRect()
    const item={...location(e),ink,layers:layers(e),size,weight:parseFloat(s.fontWeight),font:s.fontFamily,
      disabled:!!e.closest(':disabled,[aria-disabled=true]'),lineHeight:Number.isFinite(height)&&size?height/size:null}
    if(rect.width&&rect.height)item.rect=[rect.x+scrollX,rect.y+scrollY,rect.width,rect.height]
    if(s.textShadow!=='none'||s.webkitTextStrokeWidth!=='0px')item.layers[0].unknown=true
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2
    if(x>=0&&x<innerWidth&&y>=0&&y<innerHeight){
      const paint=document.elementsFromPoint(x,y),index=paint.indexOf(e)
      const other=paint.findIndex(a=>!a.contains(e)&&!e.contains(a))
      if(other>=0&&(other<index||!item.layers.some(l=>l.background.startsWith('rgb('))))item.layers[0].unknown=true
    }
    text.push(item)
  }
  for(const g of design.graphics||[]){
    const group=[...document.querySelectorAll(g.selector)].filter(visible)
    for(const e of group){
      const s=getComputedStyle(e)
      graphics.push({id:g.id,...location(e),ink:s[g.property],layers:layers(e,['backgroundColor','borderTopColor'].includes(g.property)),
        masked:masked(e),absent:g.property==='borderTopColor'&&!parseFloat(s.borderTopWidth)})
    }
  }
  for(const g of design.components||[])for(const e of document.querySelectorAll(g.selector)){
    if(!visible(e)||masked(e))continue
    const s=getComputedStyle(e)
    const state=e.matches(':disabled,[aria-disabled=true]')?'disabled':e.matches(':focus')?'focus':
      e.matches('[aria-pressed=true],[aria-selected=true],:checked')?'selected':'default'
    components.push({...location(e),id:g.id,state,styles:Object.fromEntries(g.properties.map(k=>[k,s[k]]))})
  }
  const canvas=getComputedStyle(document.documentElement).colorScheme
  return {text,graphics,components,missing,pending,partial,canvas}
}
export function colorResults(facts,design={}){
  const rows=[],advice=[],except=[]
  function add(rule,status,why,t,actual,expected){
    const x=design.exceptions?.find(x=>x.rule===rule&&t?.exceptions?.includes(x.id))
    if(x){except.push({...x,target:t.target});return}
    rows.push(finding(rule,status,why,t,actual,expected))
  }
  if(facts.partial||facts.pending.length)add('COL-01','unverified',facts.partial?'text-limit':'masked-text')
  if(facts.missing.length)add('TYP-01','unverified','font-unavailable',{},facts.missing)
  for(const [rule,items] of [['COL-01',facts.text],['COL-02',facts.graphics]]){
    for(const t of items){
      const limit=rule==='COL-02'?3:minimum(t.size,t.weight)
      const result=composite(t.ink,t.layers)
      if(t.disabled){
        advice.push(finding(rule,'advice','inactive-text',t,result?.ratio,limit))
        continue
      }
      if(t.masked||!result||facts.canvas!=='normal'&&facts.canvas!=='light'&&!t.layers.some(l=>l.background.startsWith('rgb('))){
        add(rule,'unverified',t.masked?'masked':'unknown-backdrop',t)
      }else if(t.absent||!sufficient(result.ratio,limit)){
        add(rule,'failed',t.locked?'locked-contrast':t.absent?'missing-boundary':'contrast',t,{...result,ink:t.ink},limit)
      }else add(rule,'passed','contrast',t,result.ratio,limit)
      if(rule==='COL-01'&&design.lineHeight!==undefined){
        if(t.lineHeight===null)add('TYP-01','unverified','normal-line-height',t)
        else if(t.lineHeight<design.lineHeight)add('TYP-01','failed','line-height',t,t.lineHeight,design.lineHeight)
      }
    }
  }
  for(const g of design.graphics||[])if(!facts.graphics.some(t=>t.id===g.id))add('COL-02','unverified','graphic-not-found',{target:g.selector})
  if(!rows.some(r=>r.rule==='COL-01'))add('COL-01','excluded','no-active-text')
  return {rows,advice,except}
}

export function compareComponents(records,plan){
  if(!plan.design?.components)return
  const groups=new Map()
  for(const r of records){
    for(const item of r.components||[]){
      const x=plan.design.exceptions?.find(x=>x.rule==='COM-01'&&item.exceptions.includes(x.id))
      if(x){r.except.push({...x,target:item.target});continue}
      const {theme,size,input,stress}=r.point
      const key=JSON.stringify([item.id,item.state,theme,size,input,stress])
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push({r,item})
    }
  }
  for(const items of groups.values()){
    const first=items[0].item.styles
    const diff=items.some(({item})=>JSON.stringify(item.styles)!==JSON.stringify(first))
    for(const {r,item} of items){
      const compared=items.some(x=>x.r.point.case!==r.point.case||x.item.target!==item.target)
      r.rows.push(finding('COM-01',!compared?'unverified':diff?'failed':'passed',
        !compared?'missing-counterpart':diff?'component-drift':'consistent',item,item.styles,first))
    }
  }
  for(const r of records)if(!r.rows.some(i=>i.rule==='COM-01'))r.rows.push(finding('COM-01','unverified','component-not-found'))
}
export async function inspectColors(page,plan,record){
  const facts=await page.evaluate(colorFacts,{design:plan.design,masks:plan.masks})
  const results=colorResults(facts,plan.design)
  for(const k of ['rows','advice','except'])record[k].push(...results[k])
  record.components=facts.components
  record.palette={text:facts.text,graphics:facts.graphics,missing:facts.missing}
}

// Supplemental only. Suppress glyphs on a throwaway replay. Never promote a pixel hint to a pass.
export async function sampleBackground(browser,bytes,record){
  const todo=record.rows.filter(r=>r.rule==='COL-01'&&r.why==='unknown-backdrop'&&r.rect)
  if(!todo.length)return
  const data=todo.map(row=>{
    const t=record.palette.text.find(t=>t.target===row.target)
    return {ink:t&&t.layers.every(l=>l.opacity===1)?rgba(t.ink):null,rect:row.rect}
  })
  const blank=await browser.newPage()
  try{
    const samples=await blank.evaluate(async({base64,data})=>{
      const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
      const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
      const ctx=new OffscreenCanvas(image.width,image.height).getContext('2d',{willReadFrequently:true})
      ctx.drawImage(image,0,0)
      const light=([r,g,b])=>{
        const channel=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
        return .2126*channel(r/255)+.7152*channel(g/255)+.0722*channel(b/255)
      }
      return data.map(({ink,rect:[x,y,w,h]})=>{
        if(!ink||ink[3]!==1||w*h>1000000)return null
        const rgb=light(ink),left=Math.max(0,Math.floor(x)),top=Math.max(0,Math.floor(y))
        const width=Math.min(image.width-left,Math.ceil(w)),height=Math.min(image.height-top,Math.ceil(h))
        if(width<1||height<1)return null
        const pixels=ctx.getImageData(left,top,width,height).data
        let worst
        for(let i=0;i<width*height;i+=Math.max(1,Math.floor(width*height/32000))){
          const bg=[pixels[i*4],pixels[i*4+1],pixels[i*4+2]],l=light(bg)
          const ratio=(Math.max(rgb,l)+.05)/(Math.min(rgb,l)+.05)
          if(!worst||worst.ratio>ratio)worst={x:left+i%width,y:top+Math.floor(i/width),bg,ratio}
        }
        return worst
      })
    },{base64:bytes.toString('base64'),data})
    for(const [i,row] of todo.entries())if(samples[i])row.actual={hintOnly:true,sample:samples[i]}
  }finally{await blank.close()}
}
