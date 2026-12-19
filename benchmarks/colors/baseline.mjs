// Public, isolated source census. No candidate ever writes to the reference.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {layouts} from '../flagships/layouts.mjs'
import {chromium} from 'playwright'

const main=process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href
const text=path=>readFile(path,'utf8')
const words=s=>[...new Set((s.match(/#[a-f\d]{3,8}\b/gi)||[]).map(c=>c.toLowerCase()))].sort()
const file='benchmarks/fixtures/color-baseline.json'
// C0 stays byte-identical. Only reviewed layout identities move forward.
// The browser must still report the same root colors, literals, surfaces and states.
export async function reference(){
  const {before,current,historical}=await layouts()
  const original=await readFile(file)
  const data=JSON.parse(original)
  assert.equal(createHash('sha256').update(original).digest('hex'),'cfe1515586f050f0af623da57213325251550ae51adf587315b60228da5dacee')
  assert.equal(data.catalog,before.catalogVersion)
  assert.equal(data.indexSha256,createHash('sha256').update(historical).digest('hex'))
  assert.deepEqual(data.items.map(r=>[r.id,r.version,r.source,r.states]),
    before.entries.map(r=>[r.id,r.version,r.source,r.states.map(s=>s.id)]))
  const lock=JSON.parse(await text('skills/designweave/assets/cases-lock.json'))
  assert.equal(lock.catalogVersion,current.catalogVersion)
  return {catalog:current.catalogVersion,indexSha256:lock.indexSha256,
    items:data.items.map((row,i)=>{
      const {source,version}=current.entries[i]
      return {...row,version,source}
    })}
}
export const census=async page=>{
  const {current:index}=await layouts()
  const raw=await text('skills/designweave/assets/cases.json')
  assert.deepEqual(JSON.parse(raw),index)
  const items=[]
  for(const {id,version,source,states} of index.entries){
    const c=JSON.parse(await text('library/cases/'+id+'/case.json'))
    assert.equal(c.version,version)
    assert.ok(c.design.palette)
    const files=await Promise.all(c.files.filter(f=>!f.endsWith('.webp')).map(async f=>[f,await text('examples/'+id+'/'+f)]))
    const code=type=>files.filter(([file])=>file.endsWith(type)).map(([,v])=>v).join('\n')
    const css=code('.css'), js=code('.js'),html=code('.html')
    const root=await page.evaluate(css=>{
      const sheet=document.createElement('style')
      document.head.replaceChildren(sheet)
      sheet.textContent=css
      const style=getComputedStyle(document.documentElement)
      return Object.fromEntries(['bg','panel','ink','muted','line','accent'].map(key=>[key,style.getPropertyValue('--'+key).trim()||null]))
    },css)
    const literal=css.replace(/--[\w-]+\s*:[^;}]+/g,'')
    const surfaces={
      media:/<img\b|<video\b|url\(/i.test(html+css),
      composite:/gradient\(|color-mix\(|opacity:|blend-mode|#[a-f\d]{8}\b/i.test(css),
      graph:/<svg\b|createElementNS|<canvas\b|getContext\(/.test(html+js),
      script:/setProperty\(|\.style[.[]|\.fillStyle|\.strokeStyle/.test(js),
      theme:/prefers-color-scheme|data-theme|dataset\.theme/.test(css+js+html)
    }
    items.push({id,version,source,states:states.map(s=>s.id),root,
      literal:words(literal),script:words(js),inMarkup:words(html),inspect:Object.keys(surfaces).filter(k=>surfaces[k])})
  }
  return {catalog:index.catalogVersion,indexSha256:createHash('sha256').update(raw).digest('hex'),items}
}

export function detect(expected,observed){
  const issues=[]
  for(const key of ['button','reading','outside','hash','focus','mode'])
    if(!(key in observed)||expected[key]!==observed[key])issues.push(key)
  return issues
}

if(main){
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light'})
    await page.route('**/*',r=>r.abort())
    const data=await census(page)
    const count=data.items.filter(i=>Object.values(i.root).every(Boolean)).length
    if(process.argv[2]==='--initial')await writeFile(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
    else assert.deepEqual(data,await reference(),'Census drift: review originals independently')
    console.log(data.items.length,'sites,',count,'with six root colors,',data.items.length-count,'different,',data.items.flatMap(i=>i.states).length,'states')
  }finally{await browser.close()}
}
