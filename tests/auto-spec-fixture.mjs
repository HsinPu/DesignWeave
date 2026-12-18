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
    journeys:[{id:'FL-01',title:'操作詳情按鈕',moves:[
      {from:'收合',to:'展開',actor:'購票者',check:'AC-01'},
      {from:'展開',to:'收合',actor:'購票者',check:'AC-02'}]}],
    notApplicable:{api:{facts:['E1'],reason:'操作只更新本機 DOM，沒有傳輸。'},sequence:{facts:['E1'],reason:'沒有跨角色服務訊息。'}}}
  await context.save(brief)
  return {...context,brief}
}

export async function httpCase(t,request=prompt){
  const c=await fixture(t,{'index.html':'<button>下一頁</button>\n<script>fetch("/items?cursor=P2")</script>',
    'server/index.js':'router.get("/items", list)\n// GET /items accepts optional cursor. No auth. 200 title and next (nullable).\n// 410 CURSOR_EXPIRED retain query, confirm restart then omit cursor. 410 SNAPSHOT_GONE stop paging.'},request)
  const brief={input:c.scope.input,id:'items',title:'素材續頁',summary:'打開下一頁時保留可讀結果，游標過期須經確認才重查。快照移除時停止續查。',
    audience:['剪輯人員'],goals:['失效游標不得自動重送。','收到新的結果後才取代舊清單。'],
    architecture:[{title:'結果面板',detail:'服務提供下一頁。面板保管目前的條件與選取。'}],
    entities:[{title:'分頁游標',detail:'只供下一次查詢，最後一頁為 null。'}],
    screens:[{id:'UI-01',title:'素材面板',detail:'搜尋列下方是結果清單。',regions:['結果清單','續頁與重查']}],
    facts:[{id:'E1',source:'server/index.js',line:1,end:3,claim:'讀取素材，末頁仍回傳 next。',
      attributes:{method:'GET',path:'/items',parameters:'cursor',success:'200',failure:'410'},
      counterexample:{input:'P2',when:'游標已過期',then:'請求確認後才重查'}},
      {id:'E2',source:'index.html',line:1,end:2,claim:'按下一頁送出 P2。'},
      {id:'E3',source:'server/index.js',line:3,claim:'410 游標已過期。',retain:'搜尋條件與清單',
        effect:'保留搜尋條件與清單，確認後省略 cursor 重查第一頁。'},
      {id:'E4',source:'server/index.js',line:3,claim:'410 快照已移除，停止續查。'}],
    rules:[{id:'FR-01',title:'讀取結果',facts:['E1','E2'],screen:'UI-01',region:1,rule:'按下一頁時保留舊結果，成功後替換清單。',checks:[
      {id:'AC-01',given:'清單顯示下一頁',when:'按下一頁',then:'送出 P2，等待服務回應。',api:'API-01'},
      {id:'AC-02',given:'等待回應',when:'收到 200',then:'用新結果替換舊清單。',api:'API-01'}]},
    {id:'FR-07',title:'重查',facts:['E3'],screen:'UI-01',region:2,rule:'游標失效後保留搜尋條件與清單，等待確認。',checks:[
      {id:'AC-07',given:'游標過期',when:'收到 410 CURSOR_EXPIRED',then:'保留搜尋條件與清單，確認後省略 cursor 重查第一頁。',api:'API-01',error:'CURSOR_EXPIRED'}]},
    {id:'FR-08',title:'快照移除',facts:['E4'],screen:'UI-01',region:2,checks:[
      {id:'AC-08',given:'快照永久移除',when:'收到 410 SNAPSHOT_GONE',then:'停止續查並顯示原因。',api:'API-01',error:'SNAPSHOT_GONE'}]}],
    operations:[{id:'API-01',title:'讀取素材',facts:['E1'],auth:'none',access:'允許公開讀取。',retry:'失效後不可直接重送。',status:200,
      parameters:[{in:'query',name:'cursor',type:'string',required:false,rule:'第一頁省略。',example:'P2'}],
      returns:[{name:'title',type:'string',required:true,rule:'素材名稱',example:'晚霞'},
        {name:'next',type:'string',required:true,nullable:true,rule:'末頁為 null。',example:null}],
      failures:[{check:'AC-07',status:410},{check:'AC-08',status:410}]}],
    journeys:[{id:'FL-01',title:'取得素材頁與游標過期復原',moves:[
      {from:'清單',to:'等待',actor:'面板',label:'取得素材頁',check:'AC-01',messages:[
        {from:'讀者',to:'面板',label:'按下一頁',wire:false},{from:'面板',to:'服務',label:'續查 P2'}]},
      {from:'等待',to:'確認重查',actor:'面板',label:'等待確認',check:'AC-07',branch:{question:'游標有效？',pass:'有效',fail:'過期',returnTo:'P02'},
        messages:[{from:'服務',to:'面板',label:'410 CURSOR_EXPIRED'}]},
      {from:'確認重查',to:'等待',actor:'讀者',event:'確認重查',recoveryOf:'B03',effect:'省略 cursor，保留舊清單。',check:'AC-07',label:'重查第一頁',
        messages:[{from:'讀者',to:'面板',label:'確認重查',wire:false},
          {from:'面板',to:'服務',label:'查第一頁，省略 cursor',wire:false}]},
      {from:'等待',to:'清單',actor:'面板',label:'顯示結果',check:'AC-02',messages:[{from:'服務',to:'面板',kind:'reply',label:'200 新清單'}]}
    ]}]}
  // Snapshot removal terminates this request. It cannot precede a successful
  // response in the cursor-recovery exchange.
  brief.journeys.push({id:'FL-08',title:'快照移除後停止續查',moves:[
    structuredClone(brief.journeys[0].moves[0]),
    {from:'等待',to:'停止',actor:'面板',label:'停止續查',check:'AC-08',
      messages:[{from:'服務',to:'面板',label:'410 SNAPSHOT_GONE'}]}
  ]})
  await c.save(brief)
  return {...c,brief}
}
