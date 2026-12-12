import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { mkdtemp, cp, mkdir, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

// Only query skills/list. No model call, user account, or changes to the real Codex home.
const home=await mkdtemp(join(tmpdir(),'designweave-host-'))
const project=join(home,'project')
const source=resolve(process.argv[2] || 'skills/designweave')
const dest=join(project,'.agents','skills','designweave')
await mkdir(project)
await cp(source,dest,{recursive:true})
const child=spawn('codex',['app-server','--stdio'],{
  cwd:project,windowsHide:true,env:{...process.env,CODEX_HOME:home},
  stdio:['pipe','pipe','ignore']
})
const closed=new Promise((resolve,reject)=>{child.on('close',resolve);child.on('error',reject)})
const timeout=setTimeout(()=>child.kill(),25000)
const send=obj=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...obj})+'\n')
try {
  const lines=createInterface({input:child.stdout})
  send({method:'initialize',id:1,params:{clientInfo:{name:'designweave_test',version:'1.0.0'}}})
  let found=false
  for await (const line of lines) {
    const msg=JSON.parse(line)
    if (msg.error) throw Error(msg.error.message)
    if (msg.id===1) {
      send({method:'initialized'})
      send({id:2,method:'skills/list',params:{cwds:[project],forceReload:true}})
    }
    if (msg.id===2) {
      const item=msg.result.data[0]
      const skill=item.skills.find(s=>s.name==='designweave' && resolve(s.path)===join(dest,'SKILL.md'))
      assert.ok(skill,JSON.stringify({errors:item.errors,names:item.skills.map(s=>s.name)}))
      assert.ok(skill.enabled)
      assert.equal(skill.interface.displayName,'DesignWeave')
      console.log('Codex skills/list:',skill.name,skill.scope,skill.enabled)
      found=true
      break
    }
  }
  assert.ok(found,'Codex did not return skills/list')
} finally {
  child.stdin.end()
  await closed
  clearTimeout(timeout)
  await rm(home,{recursive:true,force:true,maxRetries:5})
}
