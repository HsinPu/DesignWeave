// Optional check with an already installed Chromium channel and a disposable browser profile.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {verifyGallery} from '../../skills/designweave/scripts/flagships.mjs'
import {testPage,workspace} from './replay.mjs'
import {measure} from './focus.mjs'

const [dir,channel,...extra]=process.argv.slice(2)
assert.ok(dir&&!extra.length&&['chrome','msedge'].includes(channel),'Supply the extracted gallery and chrome or msedge')
const root=resolve(dir),pack=await verifyGallery(root),out=await workspace()
const browser=await chromium.launch({channel,headless:true})
const report={channel,version:browser.version(),pack,passed:[],failed:[]}
try{
  for(const id of pack.sites){
    const {cases}=await import('./'+id+'.mjs')
    assert.equal(Object.keys(cases).length,5)
    for(const [task,c] of Object.entries(cases))for(const [width,height,theme] of [[390,844,'light'],[1440,900,'dark']]){
      const key=[task,width,theme].join('-')
      const t=await testPage(browser,root,id,{width,height,theme,task})
      try{
        t.p.setDefaultTimeout(12000)
        await c.run(t,ok=>assert.equal(ok,true))
        await t.done()
        assert.deepEqual((await measure(t.p)).issues,[])
        report.passed.push(key)
      }catch(e){
        report.failed.push({key,reason:e.message.slice(0,240)})
        await t.p.screenshot({path:join(out,key+'.png')})
      }finally{await t.p.close()}
    }
  }
}finally{await browser.close()}
assert.deepEqual(await verifyGallery(root),pack)
await writeFile(join(out,'browser.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log(JSON.stringify({out,channel,version:report.version,passed:report.passed.length,failed:report.failed}))
assert.deepEqual(report.failed,[])
assert.equal(report.passed.length,50)
