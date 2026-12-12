// Build a standalone comparison from the selected local trial. Do not distribute the raw run folder.
import {readFile,copyFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {briefs,modes} from './prompt.mjs'
import {summarize} from './report.mjs'

const name=process.argv[2]
assert.ok(/^trial-[a-z0-9-]+$/.test(name))
const root=resolve('.artifacts',name)
const read=async k=>JSON.parse(await readFile(join(root,k+'.json'),'utf8'))
const directory=process.argv[3]||'comparison'
assert.match(directory,/^comparison(?:-[a-z0-9]+)?$/)
const target=join(root,directory)
const report=await read('measured')
const votes={order:await read('map'),reviewers:await read('reviews')}
const summary=summarize(report,votes)
const names={A:'原流程',B:'只讀摘要',C:'完整案例'}
const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const list=briefs.map(({id,topic,brand})=>'<a data-link="'+id+'" href="#'+id+'"><small>'+id+'</small>'+safe(topic)+'</a>').join('\n')
const screens=[]
let count=0
await mkdir(target)
await mkdir(join(target,'frames'))
for(const r of report.results){
  const {mode,id,task,repeat,pass,errors,conflicts,flags,checks,ms,tokens,uses,warnings}=r
  assert.equal(id,task+'-'+repeat+'-'+mode)
  const files=[]
  for(const width of [390,1440]){
    for(const suffix of ['','-end']){
      const leaf=width+suffix+'.png'
      try{
        await copyFile(join(root,'views',id,leaf),join(target,'frames',id+'-'+leaf))
        files.push(leaf)
        count++
      }catch(err){
        if(err.code!=='ENOENT'||pass)throw err
      }
    }
  }
  screens.push({mode,id,task,repeat,pass,files,errors,conflicts,flags,checks,ms,tokens,uses,warnings,
    read:r.read.sources.map(s=>s.id+(s.excerpt?'/'+s.excerpt:'')),images:r.read.images.length})
}
const embed=JSON.stringify({screens,briefs,names,summary}).replaceAll('<','\\u003c')
const blocks=modes.map(m=>{
  const g=summary.groups[m]
  return '<div><span>'+m+'　'+names[m]+'</span><strong>'+g.success+'<small> / '+g.n+'</small></strong>'+
    '<span>中位 '+(g.ms/1000).toFixed(2)+' 秒 · '+g.tokens.toLocaleString('en-US')+' tokens</span></div>'
}).join('')
const file=await readFile(new URL('viewer.html',import.meta.url),'utf8')
await writeFile(join(target,'index.html'),file.replace('<!--SUMMARY-->',blocks).replace('<!--NAV-->',list)
  .replace('<!--DATA-->',()=>embed))
for(const key of ['viewer.js','viewer.css'])await copyFile(new URL(key,import.meta.url),join(target,key))
console.log('Offline comparison:',screens.length,'trials,',count,'original screenshots')
