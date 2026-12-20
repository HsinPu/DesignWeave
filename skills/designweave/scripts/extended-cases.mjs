// Summary-only companion. No project access, example execution, writes or network.
import {createHash} from 'node:crypto'
import {lstat,readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {loadIndex,interpret,textBudget} from './cases.mjs'

const resource=new URL('../assets/extended-cases.json',import.meta.url)
const sha256='20af69c50a3a1a1cb3c0092461e99ec9d5faa280eb10579720f46878e0c5e594'
const fields=['schemaVersion','mode','caseId','text','limit','requiredDevices','primaryDevice','excludeActions','compare','skip','projectRule']
const empty=(status,reason=status)=>({schemaVersion:1,status,reason,access:'none',items:[]})
const bytes=value=>Buffer.byteLength(JSON.stringify(value)+'\n')
const fold=text=>text.normalize('NFKC').toLowerCase().trim().replaceAll('後臺','後台')
const check=value=>{if(!value)throw Error('invalid-query')}
const idOK=id=>typeof id==='string'&&/^[a-z][a-z0-9-]{0,62}$/.test(id)
const record=value=>value&&typeof value==='object'&&!Array.isArray(value)
const deny=/(?:不要|排除|禁止|避免|不需|無需|不支援|不用|不可|別用|\b(?:no|not|without|exclude|avoid|never|don't|do not)\b)/u

function validate(input){
  check(record(input)&&Object.keys(input).every(k=>fields.includes(k))&&bytes(input)<=8192)
  if('schemaVersion' in input)check(input.schemaVersion===1)
  if('mode' in input)check(['create','redesign','fix','audit','memory'].includes(input.mode))
  for(const k of ['compare','skip','projectRule'])if(k in input)check(typeof input[k]==='boolean')
  if('caseId' in input)check(idOK(input.caseId)&&!('text' in input))
  if('text' in input){
    check(typeof input.text==='string'&&[...input.text].length<=160)
    const value=fold(input.text)
    check(value.length>0&&/^[\p{L}\p{M}\p{N} ·、,，。-]+$/u.test(value))
    check(!/\b(?:bearer|password|api[- ]?key|secret|token)\b|密碼|密鑰/u.test(value))
  }
  if('limit' in input)check(Number.isInteger(input.limit)&&input.limit>=1&&input.limit<=5)
  if('primaryDevice' in input)check(idOK(input.primaryDevice))
  for(const k of ['requiredDevices','excludeActions'])if(k in input)
    check(Array.isArray(input[k])&&input[k].length<=32&&input[k].every(idOK))
}

export async function readCompanion(catalog){
  const info=await lstat(resource)
  if(!info.isFile()||info.nlink!==1||info.size>65536)throw Error('index-unavailable')
  const raw=await readFile(resource)
  if(createHash('sha256').update(raw).digest('hex')!==sha256)throw Error('index-integrity')
  const data=JSON.parse(raw)
  const originals=new Map(catalog.entries.map(row=>[row.id,row]))
  if(data.schemaVersion!==1||data.catalogVersion!==catalog.catalogVersion||
    !Array.isArray(data.entries)||data.entries.length!==originals.size||
    new Set(data.entries.map(row=>row.id)).size!==originals.size||
    !data.entries.every(row=>originals.has(row.id)))throw Error('index-unavailable')
  return data.entries.map(row=>({row,original:originals.get(row.id)}))
}

// Every requested term must be present. A direct ID is not a fallback match.
function score(row,original,terms){
  const names=fold([row.id,original.title,row.task,row.group,row.family,row.terms].join(' '))
  const rest=fold([row.style,row.action,row.recover,row.result,row.pattern,row.accept].join(' '))
  const matches=(text,word)=>/^[a-z0-9]/.test(word)?text.split(/[^a-z0-9-]+/).includes(word):text.includes(word)
  let points=0
  for(const word of terms){
    if(word===row.id||word===row.task)points+=8
    else if(matches(names,word))points+=3
    else if(matches(rest,word))points+=1
    else return 0
  }
  return points
}

export async function workflows(input){
  try{
    validate(input)
    if(input.skip)return empty('skipped','user')
    if(input.projectRule)return empty('project-rule')
    if(input.mode==='memory'||(['audit','fix'].includes(input.mode)&&!input.compare))return empty('skipped','mode')
    const {caseId,text='',...common}=input
    const prompt=fold(text)
    if(deny.test(prompt))return empty('no-match','use-explicit-exclusions')
    const terms=[...new Set(prompt.split(/[ ·、,，。]+/).filter(Boolean))]
    check(caseId||terms.length&&terms.length<=16)
    const {catalog}=await loadIndex()
    const query=interpret({...common,text:prompt},catalog.taxonomy)
    const pool=[]
    for(const {row,original} of await readCompanion(catalog)){
      if(caseId&&caseId!==row.id||catalog.revoked.includes(row.id))continue
      if(!query.requiredDevices.every(d=>original.devices.includes(d)))continue
      if(query.primaryDevice&&!original.devices.includes(query.primaryDevice))continue
      if(original.states.some(state=>state.actions.some(k=>query.excludeActions.includes(k))))continue
      const points=caseId?1:score(row,original,terms)
      if(points)pool.push({row,original,points})
    }
    if(!pool.length)return empty('no-match','no-eligible-workflow')
    pool.sort((a,b)=>b.points-a.points||(a.row.id<b.row.id?-1:a.row.id>b.row.id?1:0))
    const result={schemaVersion:1,catalogVersion:catalog.catalogVersion,status:'matched',access:'summary-only',items:[]}
    for(const {row,original} of pool.slice(0,input.limit??3)){
      const {id,group,style,task,action,recover,result:output,pattern,accept}=row
      const {title,version,avoidWhen}=original
      const item={id,version,title,group,style,task,action,recover,result:output,pattern,accept,avoidWhen,
        example:'examples/'+id+'/index.html#workbench'}
      if(bytes({...result,items:[...result.items,item]})>textBudget-64){
        result.truncated=true
        break
      }
      result.items.push(item)
    }
    return result.items.length?result:empty('no-match','budget')
  }catch(error){
    return empty(error.message==='invalid-query'?'invalid-query':'index-unavailable')
  }
}

async function request(argv){
  const args={},terms=[]
  let json=false
  for(let i=0;i<argv.length;i++){
    const token=argv[i]
    if(token==='--skip')args.skip=true
    else if(token==='--project-rule')args.projectRule=true
    else if(token==='--case'){check(!args.caseId&&idOK(argv[i+1]));args.caseId=argv[++i]}
    else if(token==='--json'){check(!json);json=true}
    else{check(!token.startsWith('--'));terms.push(token)}
  }
  if(json){
    check(!terms.length&&!args.caseId)
    const blocks=[]
    let n=0
    for await(const block of process.stdin){n+=block.length;check(n<=8192);blocks.push(block)}
    const parsed=JSON.parse(Buffer.concat(blocks).toString('utf8').replace(/^\uFEFF/,''))
    check(record(parsed))
    return workflows({...parsed,...args})
  }
  if(terms.length)args.text=terms.join(' ')
  return workflows(args)
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=await request(process.argv.slice(2)).catch(()=>empty('invalid-query'))
  console.log(JSON.stringify(result))
  if(['invalid-query','index-unavailable'].includes(result.status))process.exitCode=2
}
