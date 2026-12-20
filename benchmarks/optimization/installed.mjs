// Deterministic installed control. Kept separate from independent assistant trials.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {sandbox} from './rehearsal.mjs'

const [skill,host=process.cwd()]=process.argv.slice(2)
assert.ok(skill,'Pass the installed skill directory')
const cli=join(resolve(skill),'scripts','auto-optimize.mjs')
const run=async(...args)=>JSON.parse((await promisify(execFile)(process.execPath,[cli,...args],{windowsHide:true})).stdout)
const p=await sandbox()
const {root,work,options:{disposable,request}}=p
const scope=['--root',root,'--work',work,'--driver',resolve(host),'--synthetic']
try{
  for(const prompt of [request,'$designweave 全自動優化網站'])
    assert.equal((await run('route','--request',prompt)).route,'optimize')
  const outcome=await run('rehearse','--request',request,...scope,'--disposable',disposable)
  assert.equal(outcome.status,'applied',JSON.stringify(outcome))
  assert.equal(outcome.target,root)
  assert.equal(outcome.transaction.verified.interactions.total,29)
  assert.deepEqual(outcome.targetFiles,['desk.css'])
  assert.equal(await readFile(join(root,'desk.css'),'utf8'),p.files['desk.css'].replace('gap:2px','gap:8px'))
  assert.match(await readFile(outcome.report,'utf8'),/副本通過本次檢查/)
  const preview=await run('restore',...scope)
  assert.deepEqual(preview.active,['batch1'])
  const restored=await run('restore',...scope,'--write')
  assert.equal(restored.status,'restored')
  assert.equal(restored.verified.interactions.hash,outcome.transaction.verified.interactions.hash)
  assert.deepEqual(await p.snapshot(),p.baselineFiles)
  console.log(JSON.stringify({installed:true,invocations:2,verified:outcome.transaction.verified.interactions,
    status:outcome.status,recovery:restored.status,changed:outcome.targetFiles,coverage:restored.verified.coverage}))
}finally{await p.cleanup()}
