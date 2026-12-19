// G0 and F0 measured the reusable layout entries. Pin those exact bytes and
// check every field of the current index except its independently released version.
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export async function layouts(){
  const historical=await readFile(new URL('./g0/cases.json',import.meta.url))
  const before=JSON.parse(historical)
  const current=JSON.parse(await readFile(new URL('../../skills/designweave/assets/cases.json',import.meta.url)))
  const release=JSON.parse(await readFile(new URL('../../library/catalog.json',import.meta.url)))
  const g0=JSON.parse(await readFile(new URL('./baseline.json',import.meta.url)))
  assert.equal(createHash('sha256').update(historical).digest('hex'),g0.publication['skills/designweave/assets/cases.json'])
  assert.equal(current.catalogVersion,release.catalogVersion)
  assert.notEqual(current.catalogVersion,before.catalogVersion)
  assert.deepEqual(current,{...before,catalogVersion:release.catalogVersion})
  return {historical,before,current}
}
