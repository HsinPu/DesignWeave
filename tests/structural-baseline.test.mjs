import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {project} from '../benchmarks/auto/sites.mjs'
import {classify} from '../skills/designweave/scripts/auto-intent.mjs'
import {readTree} from '../skills/designweave/scripts/auto-source.mjs'
import {candidate} from '../skills/designweave/scripts/auto-design.mjs'

const fixed=JSON.parse(await readFile(new URL('../benchmarks/structural/frozen.json',import.meta.url)))
test('SR0 | source, absent cohorts and both ways of invoking the skill stay in the denominator',()=>{
  const f=fixed.holdout
  assert.equal(f.series*f.strata.length*f.arms.length*f.prompts.length,f.total)
  assert.equal(f.total,264)
  assert.equal(new Set([f.frame,f.spec,fixed.source,fixed.skill,fixed.sites]).size,5)
  for(const key of [f.frame,f.spec,fixed.source,fixed.skill,fixed.sites])assert.match(key,/^[0-9a-f]{64}$/)
  for(const prompt of f.prompts){
    assert.equal(classify(prompt).write,true)
    assert.deepEqual(classify(prompt+' ./App/frontend'),{route:'automatic',choose:true,write:true,site:'App/frontend'})
    for(const denied of [prompt+' ./../app',prompt+' 唯讀',prompt+'，先等我選',prompt+'？','規劃'+prompt,'「'+prompt+'」'])
      assert.equal(classify(denied).write,false)
    assert.equal(classify(prompt,'page').write,false)
  }
})
test('SR0 | legacy style-only candidates still refuse markup and new files before rendering',async()=>{
  const p=await project({'index.html':'<style>p{color:navy}</style><main><p>Hello</p></main>'})
  const tree=await readTree(p.root)
  const ctx={root:p.root,tree,access:{async check(op){assert.equal(op,'candidate')}}}
  const original=await p.hash()
  for(const [file,body,error] of [
    ['index.html','<main>Hello</main>',/append-only/],
    ['index.html','<style>p{color:navy}</style><main><p>Hello</p><button>OK</button></main>',/append-only/],
    ['added.js','void 0',/additional files/]
  ])await assert.rejects(candidate(ctx,'A','trial',new Map([...tree.sources,[file,Buffer.from(body)]])),error)
  assert.equal(original,await p.hash())
})
