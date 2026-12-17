// Verify the extracted bundle against the installed manifest before opening any pages.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {verifyGallery} from '../../skills/designweave/scripts/flagships.mjs'
import {domains} from '../../skills/designweave/scripts/flagship-data.mjs'
import {sample} from './palettes.mjs'
import {replay} from './replay.mjs'

const [dir,...extra]=process.argv.slice(2)
assert.ok(dir&&!extra.length,'Supply an extracted flagships/ directory')
const root=resolve(dir)
const pack=await verifyGallery(root)
const product=await replay(domains,{root,shots:true})
console.log(product)
assert.deepEqual(await verifyGallery(root),pack)
const colors=await sample(root)
assert.deepEqual(await verifyGallery(root),pack)
console.log(JSON.stringify({pack,product,colors},null,2))
