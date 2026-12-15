// Pass a verified source package from before colors or before full-site migration.
import {readFile,writeFile,mkdir,mkdtemp,access,rename} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {manage} from '../tools/install.mjs'
const old=resolve(process.argv[2])
const oldVersion=JSON.parse(await readFile(join(old,'package.json'))).version
assert.ok(['1.10.0','1.18.0'].includes(oldVersion))
const previouslyColored=oldVersion==='1.18.0'
await mkdir('.artifacts',{recursive:true})
const temp=await mkdtemp(resolve('.artifacts/upgrade-'))
const project=join(temp,'旅宿網站')
await mkdir(project)
const files=['DESIGN.md','README.md','settings.json']
for(const f of files)await writeFile(join(project,f),'preserve '+f)
const installed=await manage('install',project,old)
const target=installed.target
const command=(script,arg,input)=>{
  const cli=join(target,'scripts/'+script+'.mjs')
  const res=spawnSync(process.execPath,[cli,arg],{cwd:temp,input:input&&JSON.stringify(input),encoding:'utf8'})
  if(res.error)throw res.error
  assert.equal(res.stderr,'')
  return JSON.parse(res.stdout)
}
const lookup=(args={})=>command('colors','--json',{schemaVersion:1,op:'search',hex:'#1C5144',...args})
const legacy=()=>command('search','營運台')
const before=legacy()
assert.equal(installed.version,oldVersion)
const priorProof=()=>readFile(join(target,'assets/color-evidence.json'))
const initial=previouslyColored?await priorProof():null
const lookupCase=(caseId,caseVersion,state='start',theme='light')=>lookup({
  id:'deep-tide',hex:undefined,verifiedOnly:true,scope:{caseId,caseVersion,state,theme,device:'desktop'}})
async function checkPrior(){
  if(previouslyColored){
    assert.equal(JSON.parse(await priorProof()).schemaVersion,1)
    assert.ok((await priorProof()).equals(initial))
    assert.equal(lookupCase('beacon','1.0.0').status,'matched')
    assert.equal(lookupCase('chroma','1.0.0').status,'no-match')
    assert.equal(lookup().matches[0].id,'cedar-sand')
  }else await assert.rejects(access(join(target,'scripts/colors.mjs')))
}
await checkPrior()
const upgraded=await manage('upgrade',project)
assert.equal(upgraded.status,'upgraded')
assert.equal(upgraded.rollback,oldVersion)
assert.equal(JSON.parse(await priorProof()).schemaVersion,2)
assert.equal(lookupCase('chroma','1.0.0','grade-wipe','dark').status,'matched')
assert.equal(lookupCase('filters','1.1.0','dark','light').status,'no-match')
assert.equal(lookupCase('filters','1.1.0','dark','dark').status,'matched')
assert.deepEqual(legacy(),before)
assert.equal(lookup().matches[0].id,'cedar-sand')
const scope={caseId:'beacon',caseVersion:'1.0.0',state:'start',theme:'light',device:'desktop'}
const verified=()=>lookup({verifiedOnly:true,scope})
assert.equal(verified().status,'matched')
const asset=name=>join(target,'assets/',name+'.json')
for(const name of ['palettes','palettes-lock','color-evidence','color-evidence-lock']){
  const path=asset(name),source=await readFile(path)
  const checkFallback=async()=>{
    const broken=verified()
    if(name.startsWith('color-evidence')){
      assert.equal(broken.status,'no-match')
      assert.equal(lookup().status,'matched')
    }else assert.equal(broken.status,'index-unavailable')
    assert.deepEqual(legacy(),before)
    await assert.rejects(manage('rollback',project))
  }
  const saved=join(temp,name+'.original')
  assert.ok(path.startsWith(project))
  await rename(path,saved)
  try{await checkFallback()}finally{await rename(saved,path)}
  try{
    await writeFile(path,'{"schemaVersion":99}\n')
    await checkFallback()
  }finally{await writeFile(path,source)}
  assert.equal(verified().status,'matched')
}
const prior=await manage('rollback',project)
assert.equal(prior.version,oldVersion)
assert.deepEqual(legacy(),before)
await checkPrior()
assert.equal((await manage('remove',project)).status,'removed')
assert.equal((await manage('status',project)).status,'absent')
for(const f of files)assert.equal(await readFile(join(project,f),'utf8'),'preserve '+f)
console.log(oldVersion+' -> '+upgraded.version+' -> '+prior.version+' -> absent. Four missing and four corrupt resources rejected, project data retained.')
