import {mkdtemp,mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {starter} from '../../skills/designweave/scripts/qa-plan.mjs'
import {alertPage,alertPlan} from './alerts.mjs'

export function planFor(check=alertPlan()){
  const p=starter(structuredClone(check))
  p.data='synthetic'
  return p
}
export function labels(){
  return {group:'section',label:'db-02',role:'button',name:'接手',at:1}
}
export async function site(html=alertPage('C'),plan=planFor()){
  const dir=await mkdtemp(join(tmpdir(),'dw-qa-')),root=join(dir,'site')
  await mkdir(root)
  for(const [file,body] of Object.entries(typeof html==='string'?{'index.html':html}:html))
    await writeFile(join(root,file),body)
  const file=join(dir,'plan.json'),out=join(dir,'result')
  await writeFile(file,JSON.stringify(plan))
  return {dir,root,out,file,plan,driverRoot:process.cwd()}
}
