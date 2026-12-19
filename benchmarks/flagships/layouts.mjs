// G0 and F0 measured the reusable layout entries. Pin those exact bytes and
// bind current identities to separately reviewed layout receipts. All other fields stay frozen.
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
  const revisions=JSON.parse(await readFile(new URL('../colors/layout-revisions.json',import.meta.url)))
  assert.deepEqual(Object.keys(revisions).sort(),['daymark','flowkit','gatehouse','pulsegrid'])
  const entries=before.entries.map(row=>{
    if(!Object.hasOwn(revisions,row.id))return row
    const change=revisions[row.id]
    assert.deepEqual(Object.keys(change).sort(),['approval','source','version'])
    return {...row,version:change.version,source:change.source}
  })
  assert.deepEqual(current,{...before,catalogVersion:release.catalogVersion,entries})
  for(const [id,r] of Object.entries(revisions)){
    const raw=await readFile(new URL('../../library/cases/'+id+'/approval.json',import.meta.url))
    assert.equal(createHash('sha256').update(raw).digest('hex'),r.approval)
    const {evidence}=JSON.parse(raw)
    assert.deepEqual([evidence.id,evidence.version,evidence.source],[id,r.version,r.source])
  }
  const inventory=rows=>rows.map(item=>({...item,...revisions[item.id]}))
  return {historical,before,current,inventory}
}
