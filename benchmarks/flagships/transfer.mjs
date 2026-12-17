// Synthetic host with its own labels, source structure and styles. Not included in either runtime package.
import {project,originals} from '../auto/sites.mjs'
import {manage} from '../../tools/install.mjs'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const intro='<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
const css='body{margin:16px;font:16px/1.55 sans-serif;color:#142d48;background:white}main{max-width:920px;margin:auto}h1{font-size:26px}button{border:0;background:#132e54;color:white;font:inherit;min-height:48px;min-width:96px}article{margin:10px 0;padding:8px}#unit0,#unit1{display:grid;gap:57px}article>*{display:block}'
export const source={
  'index.html':intro+'<title>畫格運算池</title><link rel="stylesheet" href="host.css"><main><h1>渲染排程值班室</h1>'+
    ['倉一','倉二'].map((name,i)=>'<article id="unit'+i+'"><span>GPU #'+(4+i)+'</span><strong>7.1 GiB</strong><time>08:0'+i+'</time><button id="take'+i+'">接手</button></article>').join('')+
    '</main><script>for(const el of document.querySelectorAll("button"))el.onclick=()=>{el.textContent="已接手";el.disabled=true}</script></html>',
  'host.css':css,'help.html':originals.static['help.html']
}
export const request='使用 DesignWeave 全自動重構網站'
export async function host(files=source,installed=true){
  const p=await project(files)
  const before=await p.hash()
  if(installed)await manage('install',p.root)
  const dir=installed?join(p.root,'.agents/skills/designweave'):resolve('skills/designweave')
  const skill=await import(pathToFileURL(join(dir,'scripts/auto-redesign.mjs')).href)
  return {...p,skill,before,dir,options:{...p,synthetic:true,request,toolchain:resolve('benchmarks/react')}}
}
export function without(css,flow){
  assert.match(flow,/^(ops|admin|work|cut|ai)-0[1-5]$/)
  let changes=0
  const clean=css.replace(/\/\* DesignWeave ([a-z]+-0[1-5]) \*\/[\s\S]*?\/\* End DesignWeave \1 \*\//g,
    (matched,id)=>{if(id!==flow)return matched;changes++;return ''})
  assert.ok(changes>0)
  return clean
}
async function verify(root,work){
  const css=await readFile(join(root,'host.css'),'utf8')
  const stripped=without(css,'ops-02')
  assert.ok(stripped.startsWith(source['host.css'])&&stripped.includes('/* DesignWeave · '))
  const results=[]
  const browser=await chromium.launch()
  try{
    for(const width of [390,1440]){
      const p=await browser.newPage({viewport:{width,height:844},offline:true})
      await p.goto(pathToFileURL(join(root,'index.html')).href)
      const measure=()=>p.locator('article').evaluateAll(rows=>rows.map(r=>{
        const [a,b,c]=Array.from(r.children,e=>e.getBoundingClientRect())
        return [r.querySelector('span').textContent,r.querySelector('strong').textContent,r.querySelector('time').textContent,
          Math.max(a.bottom,b.bottom,c.bottom)-Math.min(a.y,b.y,c.y)<=168]
      }))
      const proof=await measure()
      assert.deepEqual(proof,[['GPU #4','7.1 GiB','08:00',true],['GPU #5','7.1 GiB','08:01',true]])
      await p.screenshot({fullPage:true,path:join(work,'domain-'+width+'.png')})
      await p.evaluate(text=>{
        document.querySelector('link[rel=stylesheet]').disabled=true
        const sheet=document.createElement('style')
        sheet.textContent=text
        document.head.append(sheet)
      },stripped)
      const removed=await measure()
      assert.deepEqual(removed,proof.map(row=>[...row.slice(0,3),false]))
      results.push({width,applied:proof,removed})
      await p.screenshot({fullPage:true,path:join(work,'removed-'+width+'.png')})
      await p.click('#take1')
      assert.deepEqual(await p.locator('button').allTextContents(),['接手','已接手'])
      await p.close()
    }
  }finally{await browser.close()}
  return results
}
export async function exercise(installed=true){
  const {skill,before,options,root,hash,work}=await host(source,installed)
  const run=await skill.runAuto(options)
  assert.equal(run.status,'applied',run.reason+' '+work)
  assert.equal(run.reportError,undefined)
  assert.deepEqual(run.files,['host.css'])
  assert.deepEqual(run.patterns,['ops.device-sample@1.0.0'])
  const read=async f=>JSON.parse(await readFile(join(work,f)))
  const scope=await read('scope.json')
  assert.ok(scope.goals.length===4&&scope.goals.every(x=>x.domain===run.patterns[0]))
  assert.ok(scope.flagship.targets.every(t=>!t.before.passed))
  const record=await read('decision.json')
  assert.deepEqual(record.domain,run.verified.domain)
  assert.ok(record.domain.list.every(m=>m.improved&&m.after.passed))
  assert.equal((await readFile(join(root,'help.html'),'utf8')),source['help.html'])
  assert.match(await readFile(join(root,'host.css'),'utf8'),/DesignWeave ops-02/)
  const spec=await read('redesign/spec/data/spec.json')
  assert.equal(spec.flagships.items[0].pattern,run.patterns[0])
  assert.equal(spec.flagships.items[0].targets.length,4)
  assert.ok(spec.flagships.items[0].targets.every(x=>x.includes('host.css')))
  const ablation=await verify(root,work)
  const preview=await skill.restoreAuto(work,options)
  assert.equal(preview.status,'preview')
  assert.notEqual(await hash(),before)
  const reset=await skill.restoreAuto(work,{...options,write:true})
  assert.equal(reset.status,'restored',reset.reason+' '+reset.warnings)
  assert.equal(await hash(),before)
  return {work,choice:run.choice,goals:scope.goals.length,ablation,restored:true}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
  console.log(await exercise(!process.argv.includes('--source')))
