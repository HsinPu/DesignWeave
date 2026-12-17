import {prepare} from '../../skills/designweave/scripts/auto-plan.mjs'
import {proposals} from '../../skills/designweave/scripts/auto-design.mjs'
import {compare} from '../../skills/designweave/scripts/auto-compare.mjs'
import {choose} from '../../skills/designweave/scripts/auto-select.mjs'
import {applyVerified} from '../../skills/designweave/scripts/auto-recover.mjs'
import {sourceId,originals} from './sites.mjs'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const [root,work]=process.argv.slice(2)
const inputs=await Promise.all(Object.keys(originals.static).map(async f=>[f,await readFile(join(root,f))]))
assert.equal(sourceId(Object.fromEntries(inputs)),sourceId(originals.static))
const ctx=await prepare({request:'使用 DesignWeave 全自動重構網站',synthetic:true,root,work,driverRoot:process.cwd()})
const pick=await choose(ctx,await compare(ctx,{},await proposals(ctx)))
await applyVerified(ctx,pick,{checks:async({phase})=>{
  if(phase==='batch2')process.exit(73)
  return true
}})
throw Error('Did not reach the crash point')
