// Review, approval and ordinary reproducibility checks are separate operations.
import {readFile,writeFile,lstat,realpath,readdir} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import assert from 'node:assert/strict'
import {compile,domains,sha,json,fields,plain,words} from '../skills/designweave/scripts/flagship-data.mjs'

import {palettes,paletteScript} from './flagship-palette.mjs'

const base='library/flagships/',assets='skills/designweave/assets/'
const trust='tools/flagship-trust.json',anchor='skills/designweave/scripts/flagship-root.mjs'
const [mode='--verify',token,...extra]=process.argv.slice(2)
assert.ok(['--review','--approve','--verify'].includes(mode)&&!extra.length)
assert.equal(!!token,mode==='--approve')
async function get(path){
  const info=await lstat(path)
  assert.ok(info.isFile()&&info.nlink===1&&await realpath(path)===resolve(path)&&info.size<2_000_000,path)
  return readFile(path)
}
async function record(path,bytes){
  assert.equal(await realpath(dirname(path)),resolve(dirname(path)))
  const old=await get(path).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(old?.equals(Buffer.from(bytes)))return
  assert.equal(mode,'--approve','Review required for '+path)
  await writeFile(path,bytes)
}
const config=JSON.parse(await get(base+'catalog.json'))
fields(config,'schemaVersion version sites revoked')
const {sites,version,revoked}=config
words(sites,5)
assert.equal(config.schemaVersion,1)
assert.deepEqual(sites,domains.filter(id=>sites.includes(id)))
const products=[],catalog=[],source={},pack={}
for(const id of sites){
  const product=JSON.parse(await get(base+id+'/patterns.json'))
  const {name,title,terms,patterns}=product
  assert.equal(id,product.id)
  products.push(product)
  const gallery=JSON.parse(await get(base+id+'/gallery.json'))
  fields(gallery,'tag copy captions origin material')
  fields(gallery.captions,'desktop mobile active error')
  for(const s of [gallery.tag,gallery.copy,gallery.origin,gallery.material,...Object.values(gallery.captions)])plain(s)
  const flows=patterns.map(p=>[p.flow,p.label])
  const search=[id,title,name,gallery.copy,gallery.tag,...terms,...patterns.flatMap(p=>[p.label,...p.terms])].join(' ')
  catalog.push({id,name,title,version:product.version,flows,search,...gallery})
}
const db=compile(products,version,revoked)
const swatches=paletteScript(await palettes())
const script='window.weaveCatalog='+JSON.stringify(catalog)+'\n'
for(const name of ['index.html','gallery.js','gallery.css','shared/workspace.js','shared/icons.js','shared/workspace.css',
  ...sites.flatMap(id=>['site/index.html','site/site.css','site/app.js',...['desktop','mobile','active','error'].map(k=>'previews/'+k+'.webp')].map(k=>id+'/'+k))]){
  pack[name]=sha(await get(base+name))
}
pack['shared/palettes.js']=sha(swatches)
pack['catalog.js']=sha(script)
pack['LICENSE']=sha(await get('LICENSE'))
for(const path of ['tools/flagship-build.mjs','tools/flagship_pack.py','tools/flagship-palette.mjs',assets+'palettes.json',assets+'palettes-lock.json','skills/designweave/scripts/flagship-data.mjs',
  'benchmarks/flagships/replay.mjs','benchmarks/flagships/capture.mjs','benchmarks/flagships/palettes.mjs',base+'catalog.json',
  ...sites.flatMap(id=>[base+id+'/patterns.json',base+id+'/gallery.json','benchmarks/flagships/'+id+'.mjs'])]){
  source[path]=sha(await get(path))
}
db['flagship-pack.json']=json({schemaVersion:1,version,sites,files:pack})
const lock=JSON.parse(db['flagship-lock.json'])
lock.files['flagship-pack.json']=sha(db['flagship-pack.json'])
db['flagship-lock.json']=json(lock)
const lockDigest=sha(db['flagship-lock.json'])
const installedRoot='// Reviewed catalog. Regenerate only after review of the source and browser evidence.\nexport const rootHash='+JSON.stringify(lockDigest)+'\n'
const approved=JSON.stringify({schemaVersion:1,version,sites,source,pack,lockDigest},null,2)+'\n'
const signature=sha(approved)
if(mode==='--review')console.log(approved,signature)
else{
  if(mode==='--approve')assert.equal(token,signature,'Sources changed since review')
  await record(trust,approved)
  await record(base+'catalog.js',script)
  await record(base+'shared/palettes.js',swatches)
  for(const [name,bytes] of Object.entries(db))await record(assets+name,bytes)
  await record(anchor,installedRoot)
  const inventory=(await readdir(assets)).filter(k=>k.startsWith('flagship-'))
  assert.deepEqual(inventory.sort(),Object.keys(db).sort())
  console.log('Verified',version,sites.join(' '),signature)
}
