import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replay} from '../benchmarks/flagships/replay.mjs'

test('Flagship admin | ten direct views, five operations and five independent negative controls',async()=>{
  const r=await replay(['admin'],{sizes:[[390,844]],themes:['light']})
  assert.deepEqual([r.views,r.flows,r.faults],[10,5,5])
})

import {checkTable} from '../benchmarks/flagships/table.mjs'
for(const react of [false,true])test('Ledgerly | aligned amounts without invented batch controls '+(react?'React':'native'),
  async()=>checkTable(react))
