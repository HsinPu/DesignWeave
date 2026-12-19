import assert from 'node:assert/strict'
import {readFile,readdir,lstat} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {digest,baseline,verifyPublication,verifyTasks,schedule} from './protocol.mjs'

export const root=fileURLToPath(new URL('../../',import.meta.url))
export const pinned=JSON.parse(await readFile(new URL('./candidate.json',import.meta.url)))
export const seal=JSON.parse(await readFile(new URL('./seal.json',import.meta.url)))
export const fingerprint=digest(JSON.stringify([pinned,seal]))
export const revision=JSON.parse(await readFile(new URL('./revision.json',import.meta.url)))
export const releaseFingerprint=digest(JSON.stringify([pinned,seal,revision]))
// New releases do not change the historical candidates or inherit a trial result.
export const successor=JSON.parse(await readFile(new URL('../extended/runtime.json',import.meta.url)))
const history=name=>new URL('../products/history/1.95.0-'+name+'.json',import.meta.url)
const previousBytes=await readFile(history('runtime'))
const previousHash='9e5104ebab8d247c86d180f13401e453e605404a30f14806e14c4444aca115cb'
export const galleryRelease=JSON.parse(previousBytes)
const earlier=[
  'SKILL.md','assets/cases-lock.json','assets/cases.json','assets/color-evidence-lock.json',
  'assets/color-evidence.json','assets/extended-cases.json','assets/flagship-index.json',
  'assets/flagship-lock.json','assets/flagship-pack.json','assets/spec-examples.json',
  'references/auto-spec-brief.md','references/auto-spec-signals.md','references/auto-spec.md',
  'references/cases.md','references/spec-writing.md','references/spec.md',
  'scripts/auto-spec-audit.mjs','scripts/auto-spec-author.mjs','scripts/auto-spec-browser.mjs',
  'scripts/auto-spec-chrome.mjs','scripts/auto-spec-crosscheck.mjs',
  'scripts/auto-spec-deliver.mjs','scripts/auto-spec-intent.mjs','scripts/auto-spec-markup.mjs',
  'scripts/auto-spec-repair.mjs','scripts/auto-spec-rounds.mjs','scripts/auto-spec-scope.mjs',
  'scripts/auto-spec-screen.mjs','scripts/auto-spec-select.mjs','scripts/auto-spec-styles.mjs',
  'scripts/auto-spec-target.mjs','scripts/auto-spec-transaction.mjs',
  'scripts/auto-spec-verify.mjs','scripts/auto-spec-views.mjs','scripts/auto-spec-work.mjs',
  'scripts/auto-spec.mjs','scripts/extended-cases.mjs','scripts/flagship-root.mjs',
  'scripts/redesign-inventory.mjs','scripts/spec-context.mjs',
  'scripts/spec-contract.mjs','scripts/spec-detail.mjs','scripts/spec-diagrams.mjs',
  'scripts/spec-gallery.mjs','scripts/spec-history.mjs','scripts/spec-layouts.mjs',
  'scripts/spec-model.mjs','scripts/spec-process-style.mjs','scripts/spec-process.mjs',
  'scripts/spec-reference-style.mjs','scripts/spec-render.mjs','scripts/spec-style.mjs',
  'scripts/spec-view.mjs','scripts/spec-writing-model.mjs','scripts/spec-writing-style.mjs',
  'scripts/spec-writing.mjs','scripts/spec.mjs']
const additions=[...earlier,'assets/product-cases.json','scripts/product-cases.mjs','references/auto-redesign.md',
  'scripts/auto-design.mjs','scripts/auto-plan.mjs','scripts/auto-report.mjs','references/flagships.md',
  ...['admin','ai','cut','ops','work'].map(id=>'assets/flagship-'+id+'.json')].sort()
const delta=['assets/flagship-cut.json','assets/flagship-index.json','assets/flagship-lock.json',
  'assets/flagship-pack.json','references/flagships.md','scripts/flagship-data.mjs',
  'scripts/flagship-root.mjs','scripts/flagships.mjs']

// A fresh holdout digest comes from the independent evaluator, never from the ledger.
export function trial(sha256){
  if(sha256===undefined)return {pack:pinned,matrix:'./matrix.json',seal,fingerprint}
  assert.ok(typeof sha256==='string'&&/^[a-f0-9]{64}$/.test(sha256)&&sha256!==seal.sha256,
    'Supply an independently sealed new holdout for the revised gallery')
  return {pack:revision,matrix:'./release-matrix.json',seal:{...seal,sha256},
    fingerprint:digest(JSON.stringify([releaseFingerprint,sha256]))}
}
const hash=async name=>digest(await readFile(name))
export async function verifyRuntime(){
  await verifyPublication()
  assert.equal(pinned.baseline,seal.sha256)
  assert.equal(pinned.matrix,await hash(new URL('./matrix.json',import.meta.url)))
  assert.equal(revision.previous,fingerprint)
  assert.equal(revision.matrix,await hash(new URL('./release-matrix.json',import.meta.url)))
  assert.deepEqual(Object.keys(revision.runtime).sort(),delta)
  for(const name of delta)assert.notEqual(revision.runtime[name],pinned.runtime[name])
  assert.deepEqual(Object.keys(revision.archives).sort(),['flagships','sites','skill'].map(k=>'DesignWeave-'+revision.version+'-'+k+'.zip'))
  assert.equal(revision.archives['DesignWeave-'+revision.version+'-sites.zip'],pinned.archives['DesignWeave-'+pinned.version+'-sites.zip'])
  const assets=join(root,'skills/designweave')
  const files=await readdir(assets,{recursive:true,withFileTypes:true})
  assert.ok(files.every(f=>f.isFile()||f.isDirectory()))
  const names=files.filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(assets.length+1).replaceAll('\\','/')).sort()
  assert.equal(successor.schemaVersion,1)
  assert.equal(digest(previousBytes),previousHash)
  assert.equal(galleryRelease.version,'1.95.0')
  assert.equal(galleryRelease.previous,releaseFingerprint)
  assert.deepEqual(Object.keys(galleryRelease.runtime).sort(),earlier)
  assert.equal(galleryRelease.products.matrix,await hash(history('gallery-matrix')))
  assert.equal(galleryRelease.products.previousArchive,revision.archives['DesignWeave-'+revision.version+'-flagships.zip'])
  assert.equal(galleryRelease.websites.previousArchive,revision.archives['DesignWeave-'+revision.version+'-sites.zip'])
  assert.equal(successor.previous,previousHash)
  assert.deepEqual(Object.keys(successor.runtime).sort(),additions)
  assert.deepEqual(names,[...new Set([...Object.keys(pinned.runtime),...additions])].sort())
  const version=JSON.parse(await readFile(join(root,'package.json'))).version
  assert.equal(version,successor.version)
  assert.notEqual(version,revision.version)
  assert.deepEqual(Object.keys(successor.archives).sort(),['flagships','sites','skill'].map(k=>'DesignWeave-'+version+'-'+k+'.zip'))
  const previous=pack=>galleryRelease.archives['DesignWeave-'+galleryRelease.version+'-'+pack+'.zip']
  const shipped=pack=>successor.archives['DesignWeave-'+version+'-'+pack+'.zip']
  assert.equal(successor.products.previousArchive,previous('flagships'))
  assert.notEqual(shipped('flagships'),previous('flagships'))
  assert.equal(successor.products.matrix,await hash(new URL('./gallery-matrix.json',import.meta.url)))
  assert.equal(successor.websites.previousArchive,previous('sites'))
  assert.notEqual(shipped('sites'),previous('sites'))
  const {execFileSync}=await import('node:child_process')
  const script=['import json','from tools.release import build,sha','from tools.flagship_pack import build as products',
    'print(json.dumps({k:sha(v) for k,v in {**build(),**products()}.items() if k.endswith(("-skill.zip","-sites.zip","-flagships.zip"))}))'].join('\n')
  const rebuilt=JSON.parse(execFileSync('python',['-B','-X','utf8','-c',script],{cwd:root,encoding:'utf8'}))
  assert.deepEqual(rebuilt,successor.archives,'Rebuilt packages differ from the reviewed release')
  for(const name of names){
    const path=join(assets,name)
    assert.equal((await lstat(path)).nlink,1)
    const text=(await readFile(path,'utf8')).replaceAll('\r\n','\n')
    const value=name==='SKILL.md'?text.replace('\n  version: "'+version+'"\n','\n  version: "*"\n'):text
    assert.equal(digest(value),successor.runtime[name]??revision.runtime[name]??pinned.runtime[name],name+' changed after the release freeze')
  }
  return {candidate:pinned.version,version,files:names.length,original:fingerprint,revision:revision.version,
    fingerprint:digest(JSON.stringify([previousHash,successor]))}
}
export async function verifyArchives(dir,releaseSeal){
  const {archives}=trial(releaseSeal).pack
  const required={...archives,'DesignWeave-1.65.0-skill.zip':baseline.archives['DesignWeave-1.65.0-skill.zip']}
  for(const [file,sha] of Object.entries(required)){
    const path=join(dir,file),s=await lstat(path)
    assert.ok(s.isFile()&&s.nlink===1&&s.size<=64*1024*1024)
    assert.equal(await hash(path),sha,file)
  }
  return required
}
export async function heldout(path,releaseSeal){
  const stat=await lstat(path)
  assert.ok(stat.isFile()&&stat.size<8*1024*1024)
  const bytes=await readFile(path)
  const data=verifyTasks(bytes,trial(releaseSeal).seal)
  if(releaseSeal!==undefined){
    const seen=new Set()
    for(const [prefix,rows] of [['t',data.tasks],['l',data.limits],['n',data.natural]]){
      for(const [i,row] of rows.entries()){
        assert.equal(row.id,prefix+String(i+1).padStart(2,'0'))
        assert.ok(typeof row.prompt==='string'&&row.prompt.trim()&&!seen.has(row.prompt.trim()))
        seen.add(row.prompt.trim())
        if(prefix==='n')assert.equal(typeof row.shouldTrigger,'boolean')
        if(prefix==='l')assert.ok(Object.hasOwn(row,'expected'))
        if(prefix==='t')assert.ok(row.files&&typeof row.files==='object'&&!Array.isArray(row.files))
      }
    }
  }
  return data
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [dir,path,releaseSeal,...extra]=process.argv.slice(2)
  assert.equal(extra.length,0)
  const result={runtime:await verifyRuntime()}
  if(dir)result.archives=Object.keys(await verifyArchives(resolve(dir),releaseSeal)).length
  if(path){
    const {tasks,natural,limits}=await heldout(path,releaseSeal)
    const t=trial(releaseSeal)
    result.trial={candidate:t.pack.version,freeze:t.fingerprint,tasks:tasks.length,
      paired:schedule().length,limits:limits.length,natural:natural.length}
  }
  console.log(JSON.stringify(result,null,2))
}
