import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const read=async p=>JSON.parse(await readFile(p,'utf8'))
const report=await read(process.argv[2])
const base=await read(new URL('baseline.json',import.meta.url))
assert.deepEqual(report.host,base.profile.host,'A direct comparison requires the same host and browser')
assert.equal(report.samples,5)
assert.deepEqual(Object.keys(report.sites).sort(),base.sites.map(r=>r.id).sort())
const targets={readyMs:450,switchMs:110}
const summary={}
for(const [name,limit] of Object.entries(targets)){
  const ms=Object.values(report.sites).flatMap(widths=>base.widths.map(w=>widths[w][name]))
  assert.ok(ms.every(x=>x.median>=0&&x.max>=x.median))
  const all=ms.map(x=>x.median).sort((a,b)=>a-b)
  const p95=all[Math.ceil(all.length*.95)-1],max=Math.max(...ms.map(x=>x.max))
  summary[name]={count:ms.length,p95,max}
  assert.ok(p95<=limit,name+' p95 '+p95+' ms exceeds '+limit)
  assert.ok(max<=2500,name+' max '+max+' ms requires review')
}
console.log({version:report.version,summary,runtimeBytes:report.runtimeBytes})
assert.ok(report.runtimeBytes<=1400000,'Shared site runtime exceeds 1.4 MB')
