import {createServer} from 'node:http'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join,dirname} from 'node:path'
import {mkdir,readFile,writeFile,cp} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {html,good} from './repair.mjs'

const exec=promisify(execFile)
function installed(target,project){
  return async(...args)=>{
    try{
      const {stdout}=await exec(process.execPath,[join(target,'scripts/qa.mjs'),...args],
        {cwd:project,maxBuffer:8*1024*1024,windowsHide:true,timeout:120000})
      return JSON.parse(stdout)
    }catch(e){throw Error('Installed QA '+args[0]+': '+(e.stdout||e.stderr||e.message).slice(0,1200))}
  }
}
export async function staticTrial(project,target){
  const cli=installed(target,project),web=join(project,'qa-sample'),base=join(dirname(project),'static-qa')
  await mkdir(web)
  await writeFile(join(web,'index.html'),html)
  await writeFile(join(web,'ui.css'),good)
  const p=await cli('draft','index.html','--root',web)
  assert.equal(p.data,'confirm')
  p.check.cases=[{id:'initial',path:'index.html',see:['#save'],steps:[['click','#save'],['text','output','Saved']]}]
  p.tasks[0].goal='Save without leaving the activity page'
  p.data='synthetic'
  p.mode='create'
  const file=join(project,'qa-plan.json')
  await writeFile(file,JSON.stringify(p))
  const result=await cli('run',file,base,'--root',web,'--driver',project)
  const full=await cli('decide',base,'--root',web)
  assert.equal(result.status,'passed')
  assert.equal(full.score,100)
  const page=await cli('report',base,base+'-report','--root',web)
  assert.match(await readFile(page.path,'utf8'),/約定範圍已通過/)
  return {points:result.points,covered:full.covered,status:full.status,report:page.status}
}
async function serve(root){
  const map=new Map()
  for(const [path,file,type] of [['/','index.html','text/html'],['/app.js','app.js','text/javascript'],['/ledger.css','ledger.css','text/css']])
    map.set(path,{body:await readFile(join(root,file)),type})
  let wrong=false
  const server=createServer((req,res)=>{
    const file=map.get(req.url)
    if(!file||req.method!=='GET'){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':file.type+'; charset=utf-8','Cache-Control':'no-store'})
    res.end(wrong&&req.url==='/ledger.css'?'body{color:red}':file.body)
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {origin:'http://127.0.0.1:'+server.address().port,stale:()=>{wrong=true},
    close:()=>new Promise(done=>{server.close(done);server.closeAllConnections()})}
}
export async function compiledTrial(project,target){
  const web=join(project,'client'),copy=join(project,'second-client')
  const cli=installed(target,project)
  await cp(web,copy,{recursive:true,errorOnExist:true,force:false})
  // The candidate is a distinct build, with an identical protected UI and task.
  await writeFile(join(copy,'ledger.css'),(await readFile(join(web,'ledger.css'),'utf8'))+'\n/* isolated copy */')
  const a=await serve(web),b=await serve(copy)
  try{
    const {sizes,cases}=JSON.parse(await readFile(join(web,'plan.json'),'utf8'))
    const plan={schemaVersion:1,rulesVersion:'1.0.0',mode:'audit',roles:['analyst'],routes:['/'],profiles:['admin'],data:'synthetic',
      build:{'/':'index.html','/app.js':'app.js','/ledger.css':'ledger.css'},
      check:{origin:a.origin,sizes,cases:cases.map(c=>({...c,path:'/'}))},
      tasks:cases.map(c=>({id:c.id,role:'analyst',goal:'Preview selected June report',seed:'june',
        feedback:{selector:'#status',text:'已準備好 R-06'}}))}
    const file=join(project,'client-qa.json'),base=join(dirname(project),'compiled-base'),after=base+'-candidate'
    await writeFile(file,JSON.stringify(plan))
    const baseline=await cli('run',file,base,'--root',web,'--driver',project)
    const current=await cli('run',file,after,'--root',copy,'--driver',project,'--origin',b.origin,'--baseline',base)
    assert.equal(current.status,'passed')
    assert.equal(current.points,8)
    assert.equal(baseline.status,'passed')
    b.stale()
    const {measure}=await import(pathToFileURL(join(target,'scripts/qa-run.mjs')))
    const {decide}=await import(pathToFileURL(join(target,'scripts/qa-decision.mjs')))
    const stale=await measure({...plan,check:{...plan.check,sizes:[sizes[0]],cases:[plan.check.cases[0]]},tasks:[plan.tasks[0]]},
      {root:copy,driverRoot:project,out:after+'-stale',origin:b.origin})
    assert.notEqual(decide(stale).exit,0)
    assert.ok(stale.records.some(r=>r.gaps.some(g=>g.includes('stylesheet'))))
    return {points:current.points,status:current.status,staleRejected:true,isolatedOrigins:a.origin!==b.origin}
  }finally{await Promise.all([a.close(),b.close()])}
}
