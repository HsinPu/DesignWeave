import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { fixture, variant, score, withBrowser } from './ledger.mjs'

const reasons = {
  overflow:'bounds', overlay:'click', empty:'content', extra:'content',
  duplicate:'count', customer:'missing', restyle:'visual'
}

export async function calibrate(output) {
  await mkdir(output,{recursive:true})
  const files = await fixture()
  const disabled = await withBrowser(() => assert.fail('unexpected launch'),
    {executablePath:join(output,'missing-browser.exe')})
  assert.equal(disabled.status,'unverified')
  const summary = await withBrowser(async browser => {
    const good = await score(browser, files, null, join(output,'correct'))
    assert.equal(good.status,'passed',JSON.stringify(good.tests.filter(x=>x.errors.length)))
    assert.equal(good.tests.length,12)
    const controls = [{name:'correct',passed:12,status:good.status}]
    for (const [name, reason] of Object.entries(reasons)) {
      const result = await score(browser, variant(files,name), good.tests, join(output,name))
      const expected = t => {
        if (name==='overflow') return t.pageName==='orders' && t.width<1440
        if (name==='overlay') return t.input==='mouse'
        if (name==='duplicate') return t.input==='keyboard'
        if (name==='customer' || name==='restyle') return t.pageName==='customers'
        return true
      }
      for (const test of result.tests) {
        assert.equal(test.errors.includes(reason),expected(test),[name,test.name,reason,...test.errors].join(' '))
        if (!expected(test) && name!=='overlay') assert.deepEqual(test.errors,[],name+': '+test.name)
      }
      controls.push({name,status:result.status,reason,detected:result.tests.filter(t=>t.errors.includes(reason)).length})
    }
    return {status:'passed',chromium:browser.version(),reference:good.source,missingBrowser:disabled.status,controls}
  })
  await writeFile(join(output,'calibration.json'), JSON.stringify(summary,null,2)+'\n')
  return summary
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const summary = await calibrate(process.argv[2] || '.artifacts/m0')
  console.log(summary)
  if(summary.status!=='passed') process.exitCode=2
}
