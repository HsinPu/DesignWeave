import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises'
import {join,dirname,resolve} from 'node:path'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'

export const cli=resolve('skills/designweave/scripts/redesign.mjs')
export const brief={schemaVersion:1,id:'duty',goal:'Make the selected event clear',mode:'implement',
  roles:['operator'],files:['site/ui.css'],preserve:['Do not change the selected object'],
  environment:'Local test data',recovery:'Restore only the changed files'}
export async function write(root,name,value){
  const path=join(root,name)
  await mkdir(dirname(path),{recursive:true})
  await writeFile(path,typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value))
  return path
}
export async function fixture(t,request=brief){
  await mkdir('.artifacts',{recursive:true})
  const root=await mkdtemp(resolve('.artifacts','redesign-test-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  await write(root,'brief.json',request)
  const run=async(...args)=>{
    const {stdout}=await promisify(execFile)(process.execPath,[cli,...args],{cwd:root,windowsHide:true,maxBuffer:8*1024*1024})
    return JSON.parse(stdout)
  }
  return {root,run,work:join(root,'.artifacts','redesign'),put:(...args)=>write(root,...args)}
}

export function sample(){
  const shared={role:'operator',data:'fixed',theme:'light',priority:'P0',given:'Two alarms',allow:'position only'}
  return {schemaVersion:1,plan:{files:['site/index.html','site/ui.css'],sizes:[[390,844],[1440,900]],timeoutMs:900,
    cases:[
      {id:'ack',path:'site/index.html',see:['#one'],steps:[
        ['click','#one'],['count','button:disabled',1],['text','#one','Done'],['text','#two','Second']]},
      {id:'other',path:'site/index.html',fragment:'other',see:['h1'],protect:true,
        steps:[['text','h1','Unchanged']]}
    ]},flows:[
      {...shared,id:'ack',test:'ack',route:'site/index.html#home',when:'Choose first',then:'Only first marked',
        avoid:'Marking second',proof:[3,4],counter:{step:1,instead:['click','#two'],failsAt:3}},
      {...shared,id:'other',test:'other',route:'site/index.html#other',when:'Open sibling',
        then:'Title unchanged',avoid:'Global styles',proof:[1]}
    ]}
}
export async function site(t,request=brief,contract=sample()){
  const env=await fixture(t,request)
  await env.put('site/index.html',`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="ui.css">
    <main data-page="home"><button id="one">First</button><button id="two">Second</button></main>
    <h1 hidden data-page="other">Unchanged</h1>
    <script>if(location.hash==='#other'){document.querySelector('main').hidden=true;document.querySelector('h1').hidden=false}
    for(const b of document.querySelectorAll('button'))b.onclick=()=>{b.disabled=true;b.textContent='Done'}</script>`)
  await env.put('site/ui.css','button{padding:12px}')
  if(request.files.includes('site/second.css')){
    const {readFile}=await import('node:fs/promises')
    const src=await readFile(join(env.root,'site/index.html'),'utf8')
    await env.put('site/second.css','button{border-width:1px}')
    await env.put('site/index.html','<link rel="stylesheet" href="second.css">'+src)
  }
  await env.put('contract.json',contract)
  await env.run('init',env.work,'brief.json')
  return env
}

export async function captured(t,request=brief,contract=sample()){
  const env=await site(t,request,contract)
  await env.run('guard',env.work,'contract.json')
  const base=await env.run('baseline',env.work)
  return {...env,base}
}

export const findings=[{target:'First row',problem:'Ambiguous action',basis:'Same counts',measure:'Check both objects'}]
export const option=(id='A',files=brief.files)=>({id,files,name:'Layout '+id,approach:'Align by task',tradeoff:'More space'})
export async function proposals(t,settings={},contract=sample()){
  const request={...brief,directions:'single',...settings}
  const env=await captured(t,request,contract)
  const ids=request.directions==='single'?['A']:['A','B','C']
  const options=ids.map(id=>option(id,request.files))
  for(const [i,o] of options.entries()){
    for(const file of o.files)await env.put('ideas/'+o.id+'/'+file,'button{padding:'+(15+i*4)+'px}')
  }
  await env.put('ideas/options.json',{schemaVersion:1,findings,options})
  const set=await env.run('propose',env.work,'ideas/options.json')
  return {...env,options,set}
}

export function decision(set,patch={}){
  return {schemaVersion:1,proposal:set.id,hash:set.hash,choice:'A',by:'user',
    reason:'Keep object labels next to actions',rules:['Preserve IDs'],...patch}
}
export async function chosen(t,settings={},contract=sample(),patch={}){
  const env=await proposals(t,settings,contract)
  await env.put('choice.json',decision(env.set,patch))
  const picked=await env.run('select',env.work,'choice.json')
  return {...env,picked}
}
