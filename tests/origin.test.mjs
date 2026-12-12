import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdir,mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {run} from '../skills/designweave/scripts/check.mjs'

async function listen(t,fn) {
  const server=createServer(fn)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.closeAllConnections();server.close()})
  return 'http://127.0.0.1:'+server.address().port
}

test('local origin: deny redirects, external requests and POST, reject hidden result text',async t=>{
  const remote=[]
  const traffic=[]
  const other=await listen(t,(req,res)=>{remote.push(req.url);res.end('outside')})
  const origin=await listen(t,(req,res)=>{
    traffic.push([req.method,req.url])
    if(req.url==='/go'){res.writeHead(302,{location:other+'/redirected'});res.end();return}
    if(req.url==='/ok'){res.end('done');return}
    res.setHeader('Content-Type','text/html')
    res.end('<!doctype html><h1>Title</h1><p hidden>done</p><output></output><script>'+
      'Promise.allSettled([fetch("'+other+'/outside"),fetch("/go"),fetch("/edit",{method:"POST"})])'+
      '.then(()=>fetch("/ok")).then(r=>r.text()).then(v=>document.querySelector("output").textContent=v)</script>')
  })
  await mkdir('.artifacts',{recursive:true})
  const root=await mkdtemp('.artifacts/test-origin-')
  const spec={path:'/',query:{view:'測試 & proof'},see:['h1'],ready:'output'}
  const report=await run({origin,sizes:[[390,800]],timeoutMs:1500,cases:[
    {...spec,id:'normal',steps:[['text','output','done']]},
    {...spec,id:'hidden',steps:[['text','p','done']]}
  ]},{out:join(root,'network')})
  assert.deepEqual(remote,[])
  assert.ok(traffic.some(([,path])=>path==='/?view=%E6%B8%AC%E8%A9%A6+%26+proof'))
  assert.ok(traffic.some(([,path])=>path==='/go'))
  assert.ok(traffic.every(([method,path])=>method==='GET'&&path!=='/edit'))
  assert.deepEqual(report.cases.map(r=>r.status),['passed','failed'])
  assert.equal(report.cases[1].issues[0].reason,'step-1-text')
})
