// Small development projects. The end-to-end holdout and answer key never ship.
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {inventory} from '../skills/designweave/scripts/auto-spec-scope.mjs'
import {prompt} from '../benchmarks/auto-spec/protocol.mjs'

export async function fixture(t,files={},request=prompt,entry){
  const parent=await mkdtemp(join(tmpdir(),'dw-spec-'))
  const root=join(parent,'project'),work=join(parent,'private'),file=join(parent,'brief.json')
  await mkdir(root)
  if(t)t.after(()=>rm(parent,{force:true,recursive:true}))
  for(const [name,src] of Object.entries(files)){
    await mkdir(dirname(join(root,name)),{recursive:true})
    await writeFile(join(root,name),src)
  }
  const scope=await inventory(root,request,entry)
  const save=async brief=>writeFile(file,JSON.stringify(brief))
  const args=[root,request,file,work,...entry?[entry]:[]]
  return {parent,root,work,file,request,scope,save,args}
}
export async function localCase(t,request=prompt){
  const context=await fixture(t,{'index.html':'<button id="reveal" aria-expanded="false">詳情</button>\n'+
    '<section id="detail" hidden>票種適用範圍</section>\n'+
    '<script>const btn=document.querySelector("button");btn.onclick=()=>{detail.hidden=!detail.hidden;btn.setAttribute("aria-expanded",String(!detail.hidden))}</script>'},request)
  const brief={input:context.scope.input,id:'pass-type',title:'票種詳情切換',summary:'購票前，讀者可在原地確認適用範圍及收合說明。',
    audience:['選擇票種的鍵盤使用者'],goals:['可展開與收合詳情，焦點留在原按鈕。'],
    architecture:[{title:'票種面板',detail:'原生按鈕觸發 click，更新 hidden 和 aria-expanded。'}],
    screens:[{id:'UI-01',title:'購票',detail:'詳情按鈕後接票種適用範圍。',regions:['詳情按鈕','票種適用範圍']}],
    facts:[{id:'E1',source:'index.html',line:1,end:3,claim:'原生按鈕控制同一個說明區，預設收合。',
      attributes:{component:'詳情按鈕',behavior:'切換區域可見性',keyboard:'原生按鈕可由 Enter 或空白鍵啟用'}}],
    rules:[{id:'FR-01',title:'切換票種詳情',facts:['E1'],priority:'P0',screen:'UI-01',region:1,
      rule:'每次啟用切換可見性，aria-expanded 和 hidden 必須相反。',
      checks:[{id:'AC-01',given:'詳情收合且焦點在按鈕',when:'按 Enter 一次',then:'顯示詳情，aria-expanded 為 true。'},
        {id:'AC-02',given:'詳情已展開',when:'按空白鍵一次',then:'說明隱藏，aria-expanded 為 false。'}]}],
    notApplicable:{api:{facts:['E1'],reason:'操作只更新本機 DOM，沒有傳輸。'},sequence:{facts:['E1'],reason:'沒有跨角色服務訊息。'}}}
  await context.save(brief)
  return {...context,brief}
}
