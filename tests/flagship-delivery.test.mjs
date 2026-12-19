import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {revision,successor} from '../benchmarks/flagships/freeze.mjs'
import {checkDelivery,qualifies} from '../benchmarks/flagships/delivery.mjs'

test('G9 | preserved gallery and matrix identities keep the pilot separate from publication',async()=>{
  const item=await checkDelivery()
  assert.equal(item.publication,'unverified')
  assert.equal(item.pilotSessions,6)
  assert.equal(item.candidate,'1.73.0')
  assert.equal(item.historicalCatalog,'1.5.2')
  assert.equal(item.catalog,'1.6.0')
  assert.equal(qualifies(item),false)
  assert.equal(qualifies({...item,external:{candidate:item.candidate,publication:'eligible'}}),false)
  assert.equal(qualifies({...item,external:{candidate:item.version,publication:'unverified'}}),false)
  assert.equal(item.version,successor.version)
  assert.notEqual(item.version,revision.version)
  const external={candidate:revision.version,publication:'eligible'}
  assert.equal(qualifies({...item,external}),false)
  assert.equal(qualifies({...item,external:{...external,candidate:item.version}}),false)
  assert.equal(qualifies({...item,version:revision.version,external}),true)
  assert.deepEqual(item.viewport,{runs:200,checks:1122})
  assert.equal(item.legacy.sites,81)
  assert.deepEqual(item.required,{runs:216,limitations:18,natural:30})
  assert.ok(Object.values(item.textBytes).every(n=>n>0&&n<=65536))
  assert.equal(item.scope,'stored-evidence-only')
  const run=(...args)=>spawnSync(process.execPath,['benchmarks/flagships/delivery.mjs',...args],
    {encoding:'utf8',windowsHide:true,timeout:30000})
  const blocked=run('--require-publication')
  assert.equal(blocked.status,2)
  assert.deepEqual(JSON.parse(blocked.stdout),item)
  assert.match(blocked.stderr,/Publication blocked/)
  const incomplete=run('--hash','a'.repeat(64))
  assert.notEqual(incomplete.status,0)
  assert.match(incomplete.stderr,/Supply --ledger/)
})
