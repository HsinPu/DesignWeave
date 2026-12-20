import {ensure,digest} from './spec-model.mjs'
import {charge} from './sr-study.mjs'

// These probes run after the unchanged entry screenshot. Never alter the source or a live interaction.
function stressText(mode){
  const root=document.querySelector('main,[role=main]')
  if(!root)throw Error('Missing text stress boundary')
  const elements=[document.documentElement,document.body,root,...root.querySelectorAll('*')]
  const touched=[],undo=[]
  const style=e=>getComputedStyle(e)
  const visible=e=>e.getClientRects().length&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})
  const titles=[...root.querySelectorAll('button,a[href],label,h1,h2,h3,th,[role=button],[role=tab],[role=heading]')].filter(visible)
  const label=e=>e.localName+' '+(e.id||e.getAttribute('aria-label')||e.innerText||'').trim().slice(0,80)
  const names=titles.map(label)
  try{
    if(mode==='zoom'){
      const sizes=elements.map(e=>parseFloat(style(e).fontSize))
      for(const [i,e] of elements.entries()){
        if(!e.style||!Number.isFinite(sizes[i]))continue
        const original=e.getAttribute('style')
        undo.push(()=>{
          // Flush the pending CSSOM serialization before restoring an absent style attribute.
          e.getAttribute('style')
          if(original===null)e.removeAttribute('style')
          else e.setAttribute('style',original)
        })
        e.style.setProperty('font-size',sizes[i]*2+'px','important')
        touched.push(e)
      }
    }else{
      for(const e of titles){
        const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT)
        let node
        while(node=walker.nextNode()){
          const text=node.nodeValue
          if(!text.trim()||node.parentElement.closest('[aria-hidden=true],script,style')||touched.includes(node))continue
          const target=node
          undo.push(()=>{target.nodeValue=text})
          target.nodeValue=text+' '+text
          touched.push(target)
          break
        }
      }
    }
    const issues=[]
    for(const [i,e] of titles.entries()){
      const rect=e.getBoundingClientRect()
      if(!visible(e)||!rect.width||!rect.height){issues.push([names[i],'hidden']);continue}
      if(rect.left< -1||rect.right>innerWidth+1)issues.push([names[i],'outside'])
      for(let p=e;p&&root.contains(p);p=p.parentElement){
        const s=style(p)
        const clipped=(axis,overflow,limit)=>['hidden','clip'].includes(s[axis])&&overflow>limit+1
        if(clipped('overflowX',p.scrollWidth,p.clientWidth)||clipped('overflowY',p.scrollHeight,p.clientHeight)){
          issues.push([names[i],'clipped']);break
        }
      }
    }
    return {mode,touched:touched.length,labels:titles.length,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),issues}
  }finally{for(const restore of undo.reverse())restore()}
}
export async function textProbes(ctx,page){
  const values=[]
  for(const mode of ['zoom','long']){
    await charge(ctx)
    const {issues,...sample}=await page.evaluate(stressText,mode)
    ensure(sample.touched<=5010&&sample.labels<=5000,'Text stress budget exceeded')
    values.push({...sample,issues:issues.map(x=>digest(x)).sort()})
  }
  return values
}
export function regressions(before,after){
  ensure(before?.length===2&&after?.length===2,'Missing text stress measurements')
  return after.flatMap((v,i)=>{
    const base=before[i]
    ensure(v.mode===base.mode&&base.mode===(i?'long':'zoom')&&v.labels>=base.labels&&v.touched>=base.touched,
      'Lost labels during text stress')
    const known=[...base.issues]
    const extra=v.issues.filter(id=>{
      const index=known.indexOf(id)
      if(index<0)return true
      known.splice(index,1)
      return false
    })
    return extra.length||v.overflow>base.overflow+1?[v.mode]:[]
  })
}
