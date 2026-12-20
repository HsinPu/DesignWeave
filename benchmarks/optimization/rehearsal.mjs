import {randomUUID} from 'node:crypto'
import {mkdtemp,mkdir,readFile,readdir,writeFile,rm} from 'node:fs/promises'
import {basename,join} from 'node:path'
import {tmpdir} from 'node:os'
import {css,html,rules,script,sha,request} from './controls.mjs'

export async function sandbox(pair=false){
  const folder=await mkdtemp(join(tmpdir(),'op-synthetic-'))
  const root=join(folder,'site'),work=join(folder,'acceptance')
  await mkdir(root)
  const files={'index.html':html,'desk.css':css,'desk.js':script,'DESIGN.md':rules}
  if(pair){
    files['index.html']=html.replace('</head>','<link rel="stylesheet" href="second.css"></head>')
      .replace('<p id="notice"','<div class="pending"><button id="extra" data-id="C-43">C-43 · $360</button><button id="last" data-id="D-44">D-44 · $360</button></div><p id="notice"')
    files['second.css']='.pending{display:flex;flex-wrap:wrap;gap:2px;margin-top:20px}'
  }
  for(const [f,v] of Object.entries(files))await writeFile(join(root,f),v,{flag:'wx'})
  const snapshot=async()=>Object.fromEntries(await Promise.all((await readdir(root)).sort().map(async f=>[f,sha(await readFile(join(root,f)))])))
  const baselineFiles=await snapshot()
  const nonce=randomUUID()
  const marker=JSON.stringify({schemaVersion:1,kind:'designweave-disposable-rehearsal',trialId:basename(folder),
    targetRoot:root,baselineFiles,baselineDigest:sha(JSON.stringify(baselineFiles)),sealSha256:sha(nonce),nonce,
    singleUse:true,allowedOperation:'offline-static-style-rehearsal'})
  await writeFile(join(folder,'disposable-authorization.json'),marker,{flag:'wx'})
  return {root,work,snapshot,files,baselineFiles,cleanup:()=>rm(folder,{recursive:true,force:true}),
    options:{root,work,disposable:sha(marker),driverRoot:process.cwd(),synthetic:true,request}}
}
