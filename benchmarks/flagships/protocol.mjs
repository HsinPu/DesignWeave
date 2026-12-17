// The evaluator keeps raw prompts, source files and screenshots outside the repository.
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
export const digest=input=>createHash('sha256').update(input).digest('hex')
export const baseline=JSON.parse(await readFile(new URL('./baseline.json',import.meta.url)))
export const domains=['ops','admin','work','cut','ai','mixed']
export const modes=['create','preview','auto']
export const conditions=['V','O','S','F']
export function schedule(){
  return Array.from({length:18},(_,i)=>[0,1,2].flatMap(r=>{
    const rotation=(i+r)%4
    const id='t'+String(i+1).padStart(2,'0')
    return [...conditions.slice(rotation),...conditions.slice(0,rotation)].map(arm=>({
      id,domain:domains[Math.floor(i/3)],mode:modes[i%3],arm,repeat:r+1,
      seed:1000+3*i+r,key:[id,r+1,arm].join('-')
    }))
  })).flat()
}

export function verifyTasks(bytes,seal){
  assert.equal(digest(bytes),seal.sha256,'Holdout changed')
  const {schemaVersion,tasks,limits,natural}=JSON.parse(bytes)
  assert.equal(schemaVersion,1)
  assert.equal(tasks.length,18)
  for(const [i,t] of tasks.entries()){
    const {id,domain,mode}=schedule()[12*i]
    assert.deepEqual([t.id,t.domain,t.mode],[id,domain,mode])
    assert.equal(typeof t.prompt,'string')
    assert.ok(t.criteria.length>0)
    if(mode!=='create')assert.deepEqual(Object.keys(t.files).sort(),['help.html','index.html','site.css'])
  }
  assert.equal(limits.length,6)
  assert.equal(natural.length,10)
  assert.equal(natural.filter(t=>t.shouldTrigger===true).length,5)
  return {tasks,limits,natural}
}

export async function verifyPublication(){
  for(const [path,hash] of Object.entries(baseline.publication)){
    assert.equal(digest(await readFile(new URL('../../'+path,import.meta.url))),hash,path+' differs from G0')
  }
}
if(process.argv[1]&&import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href){
  await verifyPublication()
  const frozen=JSON.parse(await readFile(new URL('./seal.json',import.meta.url)))
  if(process.argv[2])verifyTasks(await readFile(process.argv[2]),frozen)
  console.log('G0',Object.keys(baseline.publication).length,'unchanged sources,',schedule().length,'scheduled comparisons.',process.argv[2]?'Holdout verified.':'Private prompts not opened.')
}
