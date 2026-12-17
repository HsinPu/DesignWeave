import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {manage} from '../../tools/install.mjs'
import {project} from './sites.mjs'
import {fixtures,frozen,verify} from './verify.mjs'

export async function demo(kind='static',{restore=false}={}){
  assert.ok(Object.hasOwn(fixtures,kind),'Use static, react or studio')
  const p=await project(fixtures[kind])
  const before=await p.hash()
  await manage('install',p.root)
  const script=join(p.root,'.agents','skills','designweave','scripts','auto-redesign.mjs')
  async function call(command,...args){
    const {stdout}=await promisify(execFile)(process.execPath,[script,command,...args,'--driver',p.driverRoot,
      '--toolchain',resolve('benchmarks/react'),'--work',p.work],{cwd:p.root,windowsHide:true})
    return JSON.parse(stdout)
  }
  for(const request of frozen.negative){
    const out=await call('run','--request',request,'--synthetic')
    assert.equal(out.status,'not-started')
  }
  assert.equal(await p.hash(),before)
  const run=await call('run','--request',frozen.positive[0],'--synthetic')
  assert.equal(run.status,'applied')
  const result=await verify({kind,...p})
  const preview=await call('restore')
  assert.equal(preview.status,'preview')
  assert.deepEqual(preview.active,run.done)
  assert.equal(await p.hash(),result.output)
  if(restore){
    const reversed=await call('restore','--write')
    assert.equal(reversed.status,'restored')
    assert.equal(await p.hash(),before)
    result.restored=true
  }
  return {...result,negatives:frozen.negative.length,site:p.root,report:run.report}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=process.argv[2]||'static'
  const samples=[]
  for(const kind of arg==='all'?Object.keys(fixtures):[arg]){
    const result=await demo(kind)
    console.log(result)
    samples.push(result)
  }
  if(arg==='all'){
    const {gallery,checkGallery}=await import('./gallery.mjs')
    const path=join(await mkdtemp(join(tmpdir(),'designweave-gallery-')),'index.html')
    await gallery(samples,path)
    await checkGallery(path)
    console.log('Offline gallery:',path)
  }
}
