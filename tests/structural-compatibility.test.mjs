import test from 'node:test'
import {realpath,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {manage} from '../tools/install.mjs'
import {compatibility,verifyCompatibility} from '../benchmarks/structural/compatibility.mjs'

test('SR9 | the installed ranker respects 86 compatible tasks, exclusions and 25 named operators',async()=>{
  const root=await mkdtemp(join(await realpath(tmpdir()),'dw-known-'))
  await manage('install',root)
  const report=await compatibility(join(root,'.agents','skills','designweave'))
  verifyCompatibility(report)
  await manage('remove',root)
})
