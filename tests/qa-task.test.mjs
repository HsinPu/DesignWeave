import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {replay,visibleTarget} from '../skills/designweave/scripts/qa-task.mjs'
import {matrix,snapshot} from '../skills/designweave/scripts/qa-plan.mjs'
import {site,labels,planFor} from '../benchmarks/qa/site.mjs'
import {sizes,alertPage} from '../benchmarks/qa/alerts.mjs'

let browser
before(async()=>{browser=await chromium.launch()})
after(async()=>browser.close())
async function paths(html,plan=planFor(),width=390){
  const {root}=await site(html,plan)
  const {assets}=await snapshot(plan,root)
  const point=matrix(plan).points.find(p=>p.size[0]===width)
  return replay({browser,plan,point,assets})
}
const clean=p=>p.rows.every(i=>i.status==='passed')
test('Q4 | missing, hidden, partial, duplicate and clipped labels cannot be guessed',async()=>{
  const page=await browser.newPage()
  for(const row of ['db-021','db-02-other','<b hidden>db-02</b>','<b style="opacity:0">db-02</b>',
    '<b style="width:15px;display:block;white-space:nowrap;overflow:hidden">db-02</b>','db-02</section><section>db-02']){
    await page.setContent('<section>'+row+'<button aria-label="接手">+</button></section>')
    assert.ok(!(await visibleTarget(page,labels())).control,row)
  }
  await page.close()
})
test('Q4 | A and B lack a visible choice, C and D succeed in both orders, E changes the wrong record',async()=>{
  const p=planFor()
  p.tasks[0].target=labels()
  // Bound the intentional failure in E without imposing a 250 ms budget on valid clicks.
  p.check.timeoutMs=1000
  for(const id of ['A','B','C','D','E'])for(const [width] of sizes){
    const results=await paths(alertPage(id,{reverse:width===1440}),p,width)
    const [exact,visible,keyboard]=results
    assert.equal(clean(exact),id!=='E',JSON.stringify(results))
    assert.equal(visible.rows.find(r=>r.rule==='TXT-01')?.status,['A','B'].includes(id)?'failed':'passed')
    assert.equal(clean(visible),['C','D'].includes(id),JSON.stringify(results))
    assert.equal(clean(keyboard),['C','D'].includes(id),JSON.stringify(results))
    if(id==='E')assert.ok(results.every(r=>r.rows.some(i=>i.why==='step-2-text')))
  }
})
test('Q4 | cancel, retry, re-submit and same counts with swapped payloads',async()=>{
  const p=planFor()
  p.check.cases[0]={id:'ack',path:'index.html',see:['button#save'],
    steps:[['click','#save'],['text','output','error'],['click','#cancel'],['text','output','ready'],
      ['click','#save'],['text','output','saved'],['click','#save'],['text','output','saved'],['text','aside','unchanged']],
    events:{commit:[{id:17}]}}
  p.tasks[0].feedback={selector:'output',text:'saved'}
  const html='<button id="save">Save</button><button id="cancel">Cancel</button><output>ready</output><aside>unchanged</aside><script>let i=0;const o=document.querySelector("output");cancel.onclick=()=>o.innerText="ready";save.onclick=()=>{i++;if(i===1)return o.innerText="error";if(i>2)return;o.innerText="saved";document.dispatchEvent(new CustomEvent("commit",{detail:{id:17}}))}</script>'
  for(const v of [html.replace('id:17','id:19'),html.replace('if(i>2)return;',''),html]){
    const [exact]=await paths(v,p)
    assert.equal(clean(exact),v===html,JSON.stringify(exact))
    if(v!==html)assert.ok(exact.rows.some(r=>r.status==='failed'&&r.why==='event-payload-and-count'))
  }
})
