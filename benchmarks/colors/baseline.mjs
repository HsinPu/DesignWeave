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
export const census=async page=>{
  const raw=(await layouts()).historical.toString('utf8')
  const index=JSON.parse(raw)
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
    const file='benchmarks/fixtures/color-baseline.json'
    if(process.argv[2]==='--initial')await writeFile(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
    else assert.deepEqual(data,JSON.parse(await text(file)),'Census drift: review originals independently')
    console.log(data.items.length,'sites,',count,'with six root colors,',data.items.length-count,'different,',data.items.flatMap(i=>i.states).length,'states')
  }finally{await browser.close()}
}
