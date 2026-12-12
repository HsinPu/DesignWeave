import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calibrate } from '../benchmarks/calibrate.mjs'

test('A: control passes and each independent fault is detected on the intended cases',async () => {
  const report = await calibrate('.artifacts/test-ledger')
  assert.equal(report.status,'passed',report.reason)
})
