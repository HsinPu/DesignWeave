import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {readFile,appendFile} from 'node:fs/promises'
import {project} from '../benchmarks/auto/sites.mjs'
import {prepare,redRun} from '../skills/designweave/scripts/auto-plan.mjs'
import {proposals} from '../skills/designweave/scripts/auto-design.mjs'
import {dispose} from '../skills/designweave/scripts/auto-build.mjs'
import {compare} from '../skills/designweave/scripts/auto-compare.mjs'
import {choose,rank} from '../skills/designweave/scripts/auto-select.mjs'
import {selected} from '../skills/designweave/scripts/redesign-selection.mjs'
const host={request:'使用 DesignWeave 全自動重構網站',synthetic:true,toolchain:resolve('benchmarks/react')}
test('A5 | stable ranking uses raw scores, then scope and identifier',()=>{
  const option=(id,score,count)=>({id,decision:{coverage:1,score},changes:Array(count).fill(0)})
  const sorted=[option('C',96.01,2),option('B',96,1),option('A',96,1),option('D',96,2)].sort(rank)
  assert.equal(sorted.map(i=>i.id).join(''),'CABD')
})
test('A5 | an eligible first pass is selected, frozen and linked to SP-07 with zero repairs',async()=>{
  const p=await project('react'),before=await p.hash()
  const ctx=await prepare({...p,...host})
  try{
    const comparison=await compare(ctx,host,await proposals(ctx,['C','B','A']))
    assert.equal(comparison.used.rounds,0)
    const selection=await choose(ctx,comparison)
    assert.equal(selection.item.name,'option-A')
    const frozen=await selected(await redRun(ctx))
    assert.equal(frozen.coverage.scope,'site')
    assert.equal(frozen.selection.decision.by,'assistant')
    assert.equal(JSON.parse(await readFile(join(frozen.specDir,'data/spec.json'))).layout,'SP-07')
    assert.equal(selection.binding.receipt,selection.item.receipt)
    assert.equal(await p.hash(),before)
    await appendFile(join(frozen.site,'panel.css'),'/* another version */')
    await assert.rejects(selected(await redRun(ctx)),/changed/)
  }finally{await dispose(ctx)}
})
