import {digest,ensure} from './spec-model.mjs'
import {withPage} from './qa-browser.mjs'

// Reopen a clean browser context for every action. A previously disabled neighbor
// or residual navigation state must not make a later action look successful.
export async function interact(env,row,custom,check){
  const {plan}=env
  const actions=[],links=[]
  const isolated=async task=>{
    await check()
    const result=await withPage(env,task)
    ensure(!result.gaps.length,'Missing resources during an interaction')
    return result.result
  }
  if(!custom){
    ensure(!row.form,'A form or special control needs an explicit host task')
    const [first]=row.actions
    if(first){
      const all=row.actions
      ensure(first.text&&first.name&&all.length<=24&&(all.length===1||
        new Set(all.map(a=>a.label)).size===all.length&&all.every(a=>a.group&&a.group===first.group&&
          a.name===first.name&&a.label&&a.text)),'Use a host task for ambiguous actions')
      for(const item of all){
        const outcome=await isolated(async({page})=>{
          const start=page.url(),target=page.locator(item.selector)
          await target.click()
          const changed=(await target.innerText()).trim()
          ensure(changed&&changed!==item.text&&start===page.url(),'The selected action must change only its intended item')
          for(const peer of all){
            const button=page.locator(peer.selector)
            if(peer!==item)ensure((await button.innerText()).trim()===peer.text&&await button.isEnabled(),
              'A neighboring action changed')
            if(peer.label)ensure((await page.locator(peer.labelSelector).innerText()).trim()===peer.label,
              'An item label changed')
          }
          return {selector:item.selector,changed,disabled:await target.isDisabled(),attribute:await target.getAttribute('disabled')}
        })
        actions.push(outcome)
      }
    }
  }
  ensure(row.links.length<=50,'Too many links for a bounded replay')
  for(const link of row.links){
    const dest=new URL(link.url)
    const path=decodeURIComponent(dest.pathname.slice(1))+dest.hash
    ensure(dest.origin===(env.origin||plan.check.origin||'http://127.0.0.1:12345')&&
      !dest.search&&!dest.username&&!dest.password&&plan.routes.includes(path),'Unverified navigation target')
    links.push(await isolated(async({page,ready})=>{
      await page.locator(link.selector).click()
      ensure(page.url()===link.url,'Unexpected navigation result')
      await ready('body')
      const title=await page.locator('h1:visible,h2:visible,[role=heading]:visible').first().innerText()
      ensure(title.trim(),'Missing navigation destination heading')
      return {selector:link.selector,path,title:title.trim()}
    }))
  }
  return {actions,links}
}
export function interactionSummary(rows){
  ensure(rows.every(r=>r.proof),'Missing control or navigation evidence')
  const data=rows.map(r=>[r.case,r.size,r.proof])
  const total=key=>rows.reduce((n,r)=>n+r.proof[key].length,0)
  return {hash:digest(data),actions:total('actions'),links:total('links')}
}
