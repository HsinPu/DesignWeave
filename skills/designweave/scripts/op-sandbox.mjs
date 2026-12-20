import {basename,dirname,join} from 'node:path'
import {mkdtemp,realpath} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {digest,ensure,sha,json,parse} from './spec-model.mjs'
import {readBytes,writeNew,directory} from './spec-io.mjs'
import {readTree,fence} from './auto-source.mjs'
import {copyInputs} from './qa-session.mjs'
import {separate} from './qa-plan.mjs'
import {optimizationAccess} from './op-intent.mjs'

const normalize=s=>process.platform==='win32'?s.replaceAll('\\','/').toLowerCase().replace(/\/$/,''):s
async function claim(root,hash){
  const parent=dirname(root)
  ensure(/^[a-f0-9]{64}$/.test(hash),'Explicit operator marker hash required')
  const bytes=await readBytes(join(parent,'disposable-authorization.json'))
  const record=parse(bytes)
  ensure(sha(bytes)===hash&&record.schemaVersion===1&&record.singleUse===true&&
    record.kind==='designweave-disposable-rehearsal'&&record.allowedOperation==='offline-static-style-rehearsal'&&
    basename(root)==='site'&&basename(parent)===record.trialId&&record.nonce&&/^[a-f0-9]{64}$/.test(record.sealSha256)&&
    normalize(await realpath(await directory(record.targetRoot)))===normalize(root)&&
    record.baselineDigest===digest(record.baselineFiles),'Invalid operator authorization')
  await writeNew(parent,{'disposable-authorization-claim.json':json({hash,nonce:record.nonce})})
  return record
}
export async function disposable(options){
  const access=await optimizationAccess(options)
  try{
    ensure(options.synthetic===true&&access.intent.apply&&options.driverRoot,'A synthetic rehearsal requires the direct request and a trusted host')
    const {root}=access
    if(options.disposable){
      const marker=await claim(root,options.disposable)
      const allowed=async grant=>{
        if(options.allowed&&await options.allowed(grant)!==true)return false
        if(grant.op!=='write'&&grant.op!=='select')return true
        const path=join(dirname(root),'disposable-authorization.json')
        return sha(await readBytes(path))===options.disposable
      }
      return {options:{...options,allowed},root,marker}
    }
    const tree=await readTree(root)
    const inputs=new Map(tree.sources)
    for(const f of Object.keys(tree.rules))inputs.set(f,await readBytes(join(root,f),8*1024*1024))
    const dir=await mkdtemp(join(tmpdir(),'designweave-rehearsal-'))
    const target=join(dir,access.intent.site||'site')
    separate(root,dir)
    await copyInputs(target,inputs)
    await fence({root,tree})
    ensure((await readTree(target)).id===tree.id,'Rehearsal source mismatch')
    return {options:{...options,root:access.intent.site?dir:target},root:target,original:root,tree}
  }finally{access.close()}
}
export async function validateDisposable(ctx,target){
  ensure(target&&normalize(ctx.root)===normalize(target.root),'Unauthorized destination')
  if(target.marker){
    ensure(!ctx.tree.compiled,'This rehearsal is static only')
    const hashes={...ctx.tree.hashes,...ctx.tree.rules}
    ensure(Object.entries(hashes).every(([k,v])=>target.marker.baselineFiles[k]===v)&&
      digest(hashes)===target.marker.baselineDigest,'Disposable source changed')
  }else{
    await fence({root:target.original,tree:target.tree})
    ensure(target.tree.id===ctx.tree.id,'Stale or unrelated rehearsal')
  }
}
