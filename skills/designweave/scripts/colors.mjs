import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {strictJSON,slug,version} from './color-core.mjs'
import {createHash} from 'node:crypto'
import {loadIndex,query} from './color-query.mjs'

export async function portableIndex(root=new URL('../assets/',import.meta.url)){
  const load=async name=>new TextDecoder('utf-8',{fatal:true}).decode(await readFile(new URL(name,root)))
  return loadIndex(await load('palettes.json'),strictJSON(await load('palettes-lock.json')))
}
const hash=v=>createHash('sha256').update(v).digest('hex')
export async function verifiedScope(scope,root=new URL('../assets/',import.meta.url)){
  const read=async file=>readFile(new URL(file,root))
  try{
    const [raw,lockBytes,sites,siteLock,palette]=await Promise.all(
      ['color-evidence.json','color-evidence-lock.json','cases.json','cases-lock.json','palettes.json'].map(read))
    const parse=bytes=>strictJSON(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
    const lock=parse(lockBytes)
    if(![1,2].includes(lock.schemaVersion)||lock.bytes!==raw.length||raw.length>131072||hash(raw)!==lock.sha256||
      hash(sites)!==lock.siteHash||hash(palette)!==lock.paletteHash||parse(siteLock).indexSha256!==lock.siteHash)return null
    const proof=parse(raw),cases=parse(sites)
    const identity=cases.entries.find(e=>e.id===scope.caseId&&e.version===scope.caseVersion)
    const row=proof.eligible.find(e=>e.id===scope.caseId&&e.version===scope.caseVersion)
    if(proof.schemaVersion!==lock.schemaVersion||proof.runtime!==lock.runtime||proof.siteHash!==lock.siteHash||
      proof.paletteHash!==lock.paletteHash||!identity||!row||cases.revoked.includes(row.id)||
      identity.source!==row.source||!version(row.bindingVersion)||!slug(row.id)||!row.states.includes(scope.state)||
      !identity.states.some(s=>s.id===scope.state)||!['mobile','desktop'].includes(scope.device)||
      !['light','dark'].includes(scope.theme))return null
    const width=scope.device==='desktop'?1440:390
    let permits
    if(proof.schemaVersion===2){
      const ids=parse(palette).entries.map(e=>e.id)
      const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
      const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
      if(![proof.runtime,proof.digest,proof.runner,row.coverageHash,row.bindingHash].every(hex)||
        !same(ids,proof.paletteSet)||!ids.length||new Set(ids).size!==ids.length||
        new Set(proof.eligible.map(e=>e.id)).size!==proof.eligible.length||
        !same([...row.states].sort(),identity.states.map(s=>s.id).sort())||
        !same(proof.environment.devices,[[1440,900],[390,844]])||
        !same(row.excludedModes,row.id==='filters'?[['dark',1440,'light','dark'],['dark',390,'light','dark']]:[]))return null
      permits=entry=>ids.includes(entry.id)&&!row.excludedModes.some(([s,w,t])=>
        s===scope.state&&w===width&&t===scope.theme)
    }else{
      permits=entry=>row.palettes.includes(entry.id)&&!row.exceptions.some(([state,w,id,theme])=>
        state===scope.state&&w===width&&id===entry.id&&theme===scope.theme)
    }
    return entry=>{
      if(!permits(entry))return null
      return {...scope,width,height:width===1440?900:844,source:row.source,bindingVersion:row.bindingVersion,
        bindingHash:row.bindingHash,runtime:proof.runtime,chromium:proof.environment.chromium,
        matrix:proof.digest,scope:row.scope}
    }
  }catch{return null}
}
export async function colors(q){
  // Keep evidence optional. Skips and ordinary lookups never require a case package.
  let proof
  return query(q,async()=>{
    const index=await portableIndex()
    if(q.verifiedOnly)proof=await verifiedScope(q.scope)
    return index
  },(row,scope)=>proof?.(row,scope))
}

async function main(argv){
  let q
  if(argv.length!==1)throw Error('argument')
  if(argv[0]==='--json'){
    const parts=[]
    let n=0
    for await(const part of process.stdin){
      n+=part.length
      if(n>8192)throw Error('size')
      parts.push(part)
    }
    q=strictJSON(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)))
  }else{
    if(argv[0].startsWith('--'))throw Error('option')
    q={schemaVersion:1,op:'search',...(/^#/.test(argv[0])?{hex:argv[0]}:{text:argv[0]})}
  }
  return colors(q)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  let result
  try{result=await main(process.argv.slice(2))}catch{result={schemaVersion:1,status:'invalid-query',reason:'invalid input'}}
  process.stdout.write(JSON.stringify(result)+'\n')
  if(['invalid-query','index-unavailable','conflict'].includes(result.status))process.exitCode=1
}
