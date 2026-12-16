import {join} from 'node:path'
import {site,planFor} from './site.mjs'
export const html='<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="ui.css"></head><body><h1 id="title">Activity</h1><p id="hint">No edits pending</p><nav><button id="save">+</button><button id="other">−</button></nav><output>Idle</output><script>save.onclick=()=>document.querySelector("output").textContent="Saved"</script></body></html>'
export const css='body{background:white;color:#121212;font:16px Arial}nav{display:flex;gap:2px}button{padding:0;line-height:14px;width:18px;height:18px;border:0}#hint{color:#999}'
export const good=css.replace('#999','#333').replaceAll('18px','44px')
export async function example({mode='fix',styles=css,protect=false,plan:patch={}}={}){
  const files={'index.html':html,'ui.css':styles}
  if(protect)files['other.html']=html.replace('Activity','Original')
  const cases=[{id:'save',path:'index.html',see:['#save'],steps:[['click','#save'],['text','output','Saved']]}]
  if(protect)cases.push({...cases[0],id:'other',path:'other.html',protect:true})
  const plan=planFor({files:Object.keys(files),sizes:[[390,844]],cases})
  plan.mode=mode
  if(!['preview','audit'].includes(mode))plan.writable=['ui.css']
  Object.assign(plan,patch)
  const ctx=await site(files,plan)
  const candidate=async (style,changes={})=>(await site({...files,'ui.css':style,...changes},plan)).root
  return {...ctx,planFile:ctx.file,work:join(ctx.dir,'session'),file:undefined,stylePath:join(ctx.root,'ui.css'),copy:candidate}
}
