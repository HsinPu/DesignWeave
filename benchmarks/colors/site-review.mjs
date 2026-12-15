// Bind local screenshots and workflow results to the measured build and
// to the exact programs that made them. The Skill never ships these files.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sha} from './replay.mjs'
import {artifactDir} from './site-sources.mjs'

export async function reviewHash(build){
  const files=['benchmarks/colors/site-review.mjs','benchmarks/colors/site-captures.mjs','benchmarks/colors/site-comparisons.mjs',
    'tests/site-navigation.mjs','tests/site-content.mjs','tests/sites.test.mjs','tests/color-site-flows.mjs']
  const tools=await Promise.all(files.map(async file=>sha(await readFile(file))))
  return sha(JSON.stringify({build,tools}))
}

export function reviewPath(runtime,kind,{candidate,batch,ids}={}){
  if(candidate)assert.match(candidate,/^F[2-6]$/)
  if(batch)assert.match(batch,/^(F[2-6]|regression|combined)$/)
  assert.ok(!candidate||!batch||candidate===batch,'Conflicting review groups')
  const base=artifactDir(runtime,kind)
  // Do not overwrite a complete index or its images when debugging one case.
  if(ids)return base+'/selection'
  if(candidate)return base+'/candidates/'+candidate
  if(batch)return base+'/batches/'+batch
  return base
}
