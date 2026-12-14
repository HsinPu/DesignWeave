import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {fields,roles,modes,version,slug,safeText,series,engineVersion,failUnless as ok,strictJSON,
  distance,validatePalette,requirePairs} from '../skills/designweave/scripts/color-core.mjs'

export const sha=data=>createHash('sha256').update(data).digest('hex')
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const compare=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
const checks=['surface.page','surface.panel','text.body','action.fill','status.warning.fg','chart.cat.1']
const sample=values=>modes.flatMap(m=>checks.map(k=>values[m][k]))

export function compile(catalog,items){
  fields(catalog,['schemaVersion','catalogVersion','series','revoked','roles','distinctions'])
  const {schemaVersion,catalogVersion,revoked,distinctions}=catalog
  ok(schemaVersion===1&&version(catalogVersion)&&equal(catalog.roles,roles),'catalog')
  ok(equal(catalog.series.map(row=>row.id),series),'series order')
  for(const row of catalog.series){
    fields(row,['id','name','keywords'])
    ok(safeText(row.name,30)&&Array.isArray(row.keywords)&&row.keywords.length>0&&
      row.keywords.every(w=>safeText(w,40))&&row.keywords.length===new Set(row.keywords).size,'keywords')
  }
  ok(Array.isArray(revoked)&&revoked.every(slug)&&new Set(revoked).size===revoked.length,'revoked')
  const exceptions=new Map()
  for(const row of distinctions){
    fields(row,['ids','reason'])
    ok(Array.isArray(row.ids)&&row.ids.length===2&&row.ids.every(slug)&&row.ids[0]<row.ids[1]&&
      safeText(row.reason,180)&&!exceptions.has(row.ids.join('/')),'distinction')
    exceptions.set(row.ids.join('/'),row.reason)
  }
  const ids=new Set(),names=new Set(),hashes=new Set(),samples=new Map(),entries=[],near=[]
  for(const item of [...items].sort(compare)){
    const {id,name,aliases,tags,series,version,seed,source,review}=item
    const values=validatePalette(item)
    ok(!ids.has(id),'duplicate id '+id)
    ids.add(id)
    if(review.status==='withdrawn')ok(revoked.includes(id),'unlisted withdrawal '+id)
    if(review.status!=='approved'||revoked.includes(id))continue
    requirePairs(values)
    for(const alias of [name,id,...aliases]){
      const label=alias.normalize('NFKC').toLowerCase().trim()
      ok(!names.has(label),'name collision '+label)
      names.add(label)
    }
    const colors=modes.map(m=>roles.map(k=>values[m][k]))
    const normal=sha(JSON.stringify(colors)),inverse=sha(JSON.stringify([...colors].reverse()))
    ok(!hashes.has(normal)&&!hashes.has(inverse),'duplicate palette '+id)
    hashes.add(normal)
    const points=sample(values)
    for(const [other,x] of samples){
      const count=x.filter((c,i)=>distance(c,points[i])<.03).length
      if(count<10)continue
      const key=other+'/'+id
      near.push({ids:[other,id],count,reason:exceptions.get(key)})
      exceptions.delete(key)
    }
    samples.set(id,points)
    entries.push({id,version,series,name,aliases,tags,seed,source,hash:sha(JSON.stringify(item)),colors})
  }
  const undecided=near.filter(p=>!p.reason)
  if(undecided.length)throw Error('Review similar palettes '+JSON.stringify(undecided))
  ok(!exceptions.size,'expired distinctions')
  ok(entries.length>0,'empty catalog')
  return {index:{schemaVersion,catalogVersion,engineVersion,roles,series:catalog.series,revoked:[...revoked].sort(),entries},near}
}

export function readSources(root){
  function parse(path){
    ok(lstatSync(path).isFile(),'palette path')
    const text=new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path))
    return strictJSON(text)
  }
  const directory=join(root,'items')
  ok(lstatSync(directory).isDirectory(),'palette directory')
  return [parse(join(root,'catalog.json')),readdirSync(directory).sort().map(name=>{
    const data=parse(join(directory,name))
    ok(name===data.id+'.json','filename '+name)
    return data
  })]
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {index,near}=compile(...readSources(fileURLToPath(new URL('../library/palettes/',import.meta.url))))
  const data=JSON.stringify(index)+'\n'
  const size=Buffer.byteLength(data)
  ok(size<=256*1024,'index exceeds 256 KiB')
  const lock=JSON.stringify({schemaVersion:1,catalogVersion:index.catalogVersion,engineVersion,
    sha256:sha(data),bytes:size,count:index.entries.length},null,2)+'\n'
  process.stdout.write(JSON.stringify({data,lock,near}))
}
