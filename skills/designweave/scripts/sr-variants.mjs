import {digest,ensure,json} from './spec-model.mjs'
import {writeNew} from './spec-io.mjs'
import {prepareBlueprint} from './sr-plan.mjs'
import {createVariant,hostChecks} from './sr-transform.mjs'
import {beginStudy,charge,closeStudy,testPoint} from './sr-study.mjs'
import {observePage,settle} from './sr-browser.mjs'

export async function exerciseNavigation(page,variant,target){
  const root=page.locator('[data-dw-sr-root="'+target.id+'"]')
  const nav=root.locator('[data-dw-sr-menu]')
  const anchors=nav.locator('a[data-dw-sr-jump]')
  const ids=await root.locator('[data-dw-sr-panel]').evaluateAll(nodes=>nodes.map(n=>n.dataset.dwSrPanel))
  ensure(digest(ids)===digest(variant.order)&&await anchors.count()===ids.length&&await nav.isVisible(),
    'Missing active task destinations')
  const active=el=>el===document.activeElement
  const visible=el=>{
    const r=el.getBoundingClientRect(),s=getComputedStyle(el)
    const x=r.left+r.width/2,y=r.top+Math.min(r.height/2,24)
    return r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&y<innerHeight&&
      el.contains(document.elementFromPoint(x,y))&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&
      s.outlineColor!=='rgba(0, 0, 0, 0)'
  }
  const source=await observePage(page)
  let tabs=0
  while(!await anchors.first().evaluate(active)){
    ensure(tabs++<140,'Index not keyboard reachable')
    await page.keyboard.press('Tab')
  }
  const visited=[]
  for(const [i,id] of variant.menu.entries()){
    if(i)await page.keyboard.press('ArrowRight')
    const anchor=anchors.nth(i)
    const group=target.groups.find(g=>g.id===id)
    ensure(await anchor.evaluate(active)&&await anchor.evaluate(visible)&&
      (await anchor.textContent()).endsWith(group.label),'Keyboard focus missing on a navigation choice')
    await page.keyboard.press('Enter')
    const panel=root.locator('[data-dw-sr-panel="'+id+'"]')
    ensure(await panel.evaluate(active)&&await panel.evaluate(visible)&&await panel.getAttribute('aria-label')===group.label&&
      await anchor.getAttribute('aria-current')==='location'&&
      await panel.evaluate(el=>document.querySelectorAll('#'+el.id).length===1),'Wrong keyboard destination')
    visited.push(id)
    await page.keyboard.press('Escape')
    ensure(await anchor.evaluate(active),'Lost return focus')
  }
  for(const link of await root.locator('[data-dw-sr-tools] a').all()){
    const to=await link.getAttribute('data-dw-sr-jump')
    const up=await link.getAttribute('data-dw-sr-up')!==null
    await link.click({timeout:1400})
    ensure(await page.evaluate(({to,up})=>up?document.activeElement?.getAttribute('data-dw-sr-jump')===to:
      document.activeElement?.id===to,{to,up}),'Broken task handoff')
  }
  let resume=null
  if(variant.pattern!=='outline'){
    const primary=root.locator('[data-dw-sr-panel="'+variant.focus+'"]')
    const next=primary.locator('[data-dw-sr-tools] a').last()
    const back=root.locator('[data-dw-sr-panel="'+variant.follow+'"] [data-dw-sr-resume]')
    const options=primary.locator('button[id]:enabled,input[id]:enabled,select[id]:enabled')
    const fields=(await root.getAttribute('data-dw-sr-fields')).split(' ').filter(Boolean)
    const usable=await options.evaluateAll((items,names)=>items.filter(e=>e.getClientRects().length&&
      names.every(k=>e.closest('['+k+']')?.getAttribute(k))).map(e=>e.id),fields)
    if(usable.length){
      resume=usable.at(-1)
      ensure(await page.evaluate(id=>{
        const el=document.getElementById(id)
        el?.focus()
        return !!el&&el===document.activeElement
      },resume),'Cannot focus original task')
      await next.click({timeout:1400})
      await back.click({timeout:1400})
      ensure(await page.evaluate(id=>document.activeElement.id===id,resume),'Did not return to the original control')
    }
  }
  await settle(page)
  const end=await observePage(page)
  ensure(end.proof===source.proof&&end.path===source.path,'Navigation changed a protected outcome')
  return {tabs,visited,resume,return:true,proof:end.proof,order:ids}
}
export async function smoke(ctx,candidate){
  const checks=[]
  for(const sample of ctx.study.samples){
    await charge(ctx)
    const {point}=sample
    const t=ctx.plan.targets.find(t=>t.paths.includes(point.path))
    const v=ctx.plan.proposals.find(p=>p.id===candidate.id).targets.find(v=>v.id===t?.id)
    const out=await testPoint(ctx.browser,candidate.view,{...point,mocks:ctx.options.entryMocks?.[point.path]},
      t?async page=>exerciseNavigation(page,v,t):undefined)
    const {data,aria,evidence}=out.result
    ensure(!out.gaps.length&&!data.gaps.length&&data.proof===sample.data.proof&&
      (t?aria!==sample.aria:aria===sample.aria)&&digest(out.calls)===digest(sample.calls),'Changed original data or an unrelated page')
    checks.push({point,proof:data.proof,aria,evidence})
  }
  return checks
}
export async function threeCopies(ctx){
  if(ctx.plan.status!=='planned')return []
  const starting=await hostChecks(ctx,ctx.tree.sources,'original')
  const results=[]
  for(const p of ctx.plan.proposals){
    try{
      const candidate=await createVariant(ctx,p.id)
      const checks=await smoke(ctx,candidate)
      results.push({id:p.id,status:'rendered',hash:candidate.identity,checks,files:candidate.diff,
        outstanding:candidate.checks.outstanding})
    }catch(error){results.push({id:p.id,status:'rejected',reason:error.message})}
  }
  await writeNew(ctx.work,{'copies.json':json({schema:1,blueprint:ctx.plan.id,starting,results})})
  return results
}
export async function draftSite(options){
  let ctx
  try{
    ctx=await beginStudy(options)
    const plan=await prepareBlueprint(ctx)
    const copies=await threeCopies(ctx)
    return {status:plan.status==='planned'?copies.every(c=>c.status==='rendered')?'drafted':'incomplete':plan.status,
      files:[],work:ctx.work,plan:plan.id,blocked:plan.blocked,retained:plan.retained,
      copies:copies.map(({checks,...c})=>c),usage:ctx.usage}
  }finally{await closeStudy(ctx)}
}
