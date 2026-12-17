// Cross-domain development host. Uses neither the sealed tasks nor an example's data.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {prepare} from '../../skills/designweave/scripts/auto-plan.mjs'
import {dispose} from '../../skills/designweave/scripts/auto-build.mjs'
import {proposals} from '../../skills/designweave/scripts/auto-design.mjs'
import {host,source,without} from './transfer.mjs'
import {measureGroups,evidence} from '../../skills/designweave/scripts/flagship-adopt.mjs'

const markup=source['index.html'].split('<main>')[0]+
  '<main><h1>對話草稿</h1><article id="model" data-thread="p-48"><b>服務中 W4</b><strong>選取模型 W6</strong>'+
  '<span>載入失敗，保留草稿</span><button>送出</button></article>'+
  '<article id="reading" data-device="32"><b>GPU #32</b><strong>5.25 GiB</strong><time>17:01</time></article>'+
  '<p id="draft">原始輸入<br>不因切換而送出</p></main>'+
  '<script>document.querySelector("button").onclick=e=>{e.target.textContent="已送往 W4";e.target.disabled=true}</script></html>'
const root={...source,'index.html':markup,'host.css':source['host.css'].replace('#unit0,#unit1','#model,#reading')}

export async function cross(){
  const {options,before,hash}=await host(root,false)
  const ctx=await prepare(options)
  const browser=await chromium.launch()
  try{
    assert.deepEqual(ctx.flagship.use.map(x=>x.flow).sort(),['ai-02','ops-02'])
    const choices=await proposals(ctx)
    assert.equal(choices.length,3)
    for(const v of choices){
      assert.equal(v.design.flagships.items.length,2)
      assert.ok(v.intact&&!v.domain.gaps.length&&!v.domain.result.invalid)
      const full=v.sources.get('host.css').toString()
      for(const width of [390,1440]){
        const page=await browser.newPage({viewport:{width,height:844},offline:true})
        await page.setContent(markup.replace('<link rel="stylesheet" href="host.css">',''))
        const style=await page.addStyleTag({content:full})
        const targets=ctx.flagship.targets.filter(t=>t.width===width)
        assert.equal(targets.length,2)
        const check=async()=>{
          const probes=await page.evaluate(measureGroups,[])
          const r=evidence({targets:targets.map(t=>({...t,i:0}))},[{case:targets[0].case,size:[width,844],probes}])
          return r
        }
        const current=await check()
        assert.ok(!current.invalid&&current.list.every(x=>x.improved))
        for(const flow of ['ops-02','ai-02']){
          await style.evaluate((s,sheet)=>{s.textContent=sheet},without(full,flow))
          const missing=await check()
          assert.deepEqual(targets.filter((t,i)=>!missing.list[i].after.passed).map(t=>t.flow),[flow])
        }
        await style.evaluate((s,sheet)=>{s.textContent=sheet},full)
        await page.evaluate(()=>{document.querySelector('#reading').dataset.device='33'})
        assert.equal((await check()).invalid,true)
        assert.equal(await page.locator('#draft').innerText(),'原始輸入\n不因切換而送出')
        assert.equal(await page.locator('button').innerText(),'送出')
        await page.press('button','Enter')
        assert.equal(await page.locator('button').innerText(),'已送往 W4')
        await page.close()
      }
    }
    assert.equal(await hash(),before)
    return {directions:choices.length,removed:12}
  }finally{await browser.close();await dispose(ctx)}
}
