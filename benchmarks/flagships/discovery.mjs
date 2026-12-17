// Capture the first request to an inert local fixture. It cannot test model tool selection.
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {mkdir,writeFile} from 'node:fs/promises'
import {probe} from '../../tools/probe.mjs'
import {manage} from '../../tools/install.mjs'
import {workspace} from './replay.mjs'
import {verifyRuntime,heldout,fingerprint} from './freeze.mjs'

const [path]=process.argv.slice(2)
const runtime=await verifyRuntime()
// verifyRuntime pins all content except the release number. Record the actual install too.
const {natural}=await heldout(resolve(path))
const dir=await workspace(),results=[]
for(let r=0;r<3;r++){
  const home=join(dir,String(r+1)),project=join(home,'project')
  await mkdir(project,{recursive:true})
  const {target}=await manage('install',project)
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>
    /^(path|pathext|systemroot|comspec|temp|tmp|programdata|windir|localappdata|appdata|userprofile|home|lang)$/i.test(key)))
  env.CODEX_HOME=home
  const options={cwd:project,windowsHide:true,env}
  const cli=execFileSync('codex',['--version'],{...options,encoding:'utf8'}).trim()
  const order=[...natural.slice(r*3),...natural.slice(0,r*3)]
  const rows=await probe(options,target,{inputs:order.map(n=>[n.id,n.prompt]),variants:[false]})
  for(const [i,row] of rows.entries()){
    const n=order[i]
    assert.equal(n.prompt,row.prompt)
    results.push({id:n.id,repeat:r+1,expected:n.shouldTrigger,bodyLoaded:row.bodyLoaded})
  }
  await manage('remove',project)
  await writeFile(join(dir,'load.json'),JSON.stringify({fingerprint,version:runtime.version,candidate:runtime.candidate,cli,results,scope:'inert-first-request-only'},null,2)+'\n')
}
console.log(JSON.stringify({dir,total:results.length,positives:results.filter(a=>a.expected&&a.bodyLoaded).length,
  negatives:results.filter(a=>!a.expected&&a.bodyLoaded).length}))
