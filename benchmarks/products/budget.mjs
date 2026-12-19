import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

// Use the same measurements and limits for a new profile and a saved acceptance report.
export function checkBudget(report,base){
  assert.deepEqual(report.host,base.profile.host,'A direct comparison requires the same host and browser')
  assert.equal(report.samples,5)
  assert.deepEqual(Object.keys(report.sites).sort(),base.sites.map(r=>r.id).sort())
  const targets={readyMs:450,switchMs:110}
  const summary={}
  for(const [name,limit] of Object.entries(targets)){
    const ms=Object.values(report.sites).flatMap(widths=>base.widths.map(w=>widths?.[w]?.[name]))
    assert.ok(ms.every(x=>Number.isSafeInteger(x?.median)&&Number.isSafeInteger(x?.max)&&
      x.median>=0&&x.max>=x.median),name+' requires full integer samples at both widths')
    const all=ms.map(x=>x.median).sort((a,b)=>a-b)
    const p95=all[Math.ceil(all.length*.95)-1],max=Math.max(...ms.map(x=>x.max))
    summary[name]={count:ms.length,p95,max}
    assert.ok(p95<=limit,name+' p95 '+p95+' ms exceeds '+limit)
    assert.ok(max<=2500,name+' max '+max+' ms requires review')
  }
  assert.ok(Number.isSafeInteger(report.runtimeBytes)&&report.runtimeBytes>0&&report.runtimeBytes<=1400000,
    'Shared site runtime must be present and within 1.4 MB')
  return {version:report.version,summary,runtimeBytes:report.runtimeBytes}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=async p=>JSON.parse(await readFile(p,'utf8'))
  console.log(checkBudget(await read(process.argv[2]),await read(new URL('baseline.json',import.meta.url))))
}
