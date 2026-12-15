import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'

// Authored variants for the isolated Beacon pilot, not a theme forced onto other projects.
const shared=`
[data-page=alerts] .head{justify-content:space-between;align-items:center;gap:10px}
[data-page=alerts] .head h1{letter-spacing:.02em}
[data-page=alerts] .head #open{font-weight:650;letter-spacing:.03em;background:#273552;color:#dce6ff;border-radius:30px;padding:6px 14px}
[data-page=alerts] #alerts{display:grid;gap:14px;margin:22px 0 16px}
#alerts .surface{margin:0;min-width:0;position:relative}
#alerts .surface>*{margin:0;min-width:0}
#alerts .state{color:var(--t);white-space:nowrap;font-weight:700}
#alerts .machine{justify-self:start;justify-content:flex-start;overflow-wrap:anywhere}
#alerts .machine:focus-visible,#alerts button:focus-visible{outline:3px solid #ffca65;outline-offset:3px}
#alerts button{min-height:44px;font-weight:bold;background:#293651;color:#e0eaff;border-color:#566889}
#alerts button:hover:enabled{background:#36476a}
#alerts button:disabled{opacity:1;color:#8be9d2;background:#143635;border-color:#2a6c60}
#alerts button:disabled::before{content:'✓';font-size:14px}
[data-page=alerts] #status:not(:empty){padding:10px 14px;border-left:3px solid #70debd;color:#a1efd6;background:#12332f;margin-bottom:14px}
[data-page=alerts]>.cta{min-height:44px}
`
const layouts={
  A:`
[data-page=alerts] #alerts{gap:0;border:1px solid #394866;border-radius:12px;overflow:hidden}
#alerts .row{display:grid;grid-template-columns:100px 1fr 1fr auto;border:0;border-radius:0;padding:14px 22px;gap:6px 16px;background:#151e30}
#alerts .row+.row{border-top:1px solid #344059}
#alerts .row:hover,#alerts .row:focus-within{background:#202d46}
#alerts .machine{font-size:18px}
#alerts p{color:#e1e6f0;font-size:16px}
#alerts button{min-width:105px}
@media(max-width:760px){
  #alerts .row{grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;padding:16px}
  #alerts .row .state{grid-column:1;grid-row:1;font-size:13px}
  #alerts .machine{grid-column:1;grid-row:2}
  #alerts p{grid-column:1;grid-row:3;font-size:14px}
  #alerts button{grid-column:2;grid-row:1/4;min-width:0;padding-inline:10px}
}
`,
  B:`
[data-page=alerts] #alerts{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
#alerts .row{display:grid;grid-template-columns:1fr auto;align-content:start;padding:20px;gap:15px;border-radius:14px;background:#edf2fb;color:#16233f;border:0;border-top:5px solid var(--t)}
#alerts .state{grid-area:1/2;font-size:13px;background:#fff1d5;color:#704202;padding:4px 9px;border-radius:30px}
#alerts .row:has([data-host="5"]) .state{color:#9e2743;background:#ffe2e7}
#alerts .machine{grid-area:1/1;color:#203453;font-size:clamp(16px,1.6vw,21px)}
#alerts .machine:hover{text-decoration:underline}
#alerts p{grid-column:1/-1;font-size:clamp(18px,1.9vw,28px);font-weight:700;color:#1d3350;padding:14px 0 18px;border-bottom:1px solid #c2cede}
#alerts button{grid-column:1/-1;background:#244b93;color:white;border:0}
#alerts button:disabled{background:#cdece3;color:#005040}
#alerts button:focus-visible,#alerts .machine:focus-visible{outline-color:#173571}
@media(max-width:940px){
  [data-page=alerts] #alerts{grid-template-columns:1fr;gap:12px}
  #alerts .row{gap:10px;padding:14px 16px}
  #alerts .machine{grid-column:1}
  #alerts p{grid-column:1;border:0;padding:0;font-size:16px}
  #alerts button{grid-area:2/2;padding:8px 12px}
}
`,
  C:`
[data-page=alerts] #alerts{grid-template-columns:1.12fr 1fr;gap:16px}
#alerts .row{display:grid;grid-template-columns:1fr auto;gap:9px 12px;padding:20px 22px;border-color:#364863;background:#141f30}
#alerts .machine{grid-area:1/1;font-size:clamp(18px,1.8vw,22px)}
#alerts .state{grid-area:1/2;justify-self:end}
#alerts p{font-size:16px;color:#d1ddec}
#alerts .row:has([data-host="1"]){grid-row:1/3;align-content:center;gap:16px 12px;padding:26px;border:1px solid #407a78;background:linear-gradient(120deg,#153736,#143038)}
#alerts .row:has([data-host="1"])::before{content:"本次核對";grid-area:1/1;background:#234d4b;color:#9df3d9;border-radius:4px;justify-self:start;padding:4px 11px;font-size:14px}
#alerts [data-host="1"]{grid-area:2/1/3/3;font-size:clamp(24px,3vw,35px);letter-spacing:.015em}
#alerts .row:has([data-host="1"]) p{grid-column:1/-1;font-size:22px;color:#e6f1f0;border-top:1px solid #416362;padding:14px 0 4px}
#alerts .row:has([data-host="1"]) button{grid-column:1/-1;background:#77e0c3;color:#082f2b;border-color:#77e0c3}
#alerts .row:has([data-host="1"]) button:hover:enabled{background:#9df3d9}
#alerts .row:has([data-host="1"]) button:disabled{color:#acfae8;background:#1e4943;border-color:#488b7f}
@media(max-width:810px){
  [data-page=alerts] #alerts{grid-template-columns:1fr;gap:12px;margin-top:14px}
  #alerts .row,#alerts .row:has([data-host="1"]){gap:8px 10px;padding:14px 16px}
  #alerts .row:has([data-host="1"]) p{font-size:18px;padding:8px 0 2px}
  #alerts .row p{font-size:14px}
  #alerts .row button{padding-inline:10px}
}
`}
export async function directions(root,file='examples/beacon/style.css'){
  const original=await readFile(join(root,file),'utf8')
  const findings=[{problem:'每列使用相同的確認按鈕，手機上可能認錯對象。',basis:'第一筆取樣有兩台主機同時警告。確認任一台後，待確認數都會減為兩筆。',
    target:'異常事件清單',measure:'逐列核對主機、警告、讀值與按鈕。另需觀察值班人員操作，才能判斷誤按率是否下降。'}]
  const options=[]
  for(const [id,name,approach,tradeoff] of [
    ['A','密集清單','把主機、狀態、原因與按鈕排在同一列，方便逐列巡查。','適合大量主機，長名稱在手機上需要重排。'],
    ['B','狀態分區','每台主機各有一塊淺色面板，並排查看原因，狀態保留文字。','少量主機容易比較，數量增加時需要捲動。'],
    ['C','主從檢視','放大這次要核對的資料庫事件，保留其餘兩台的操作入口。','此副本固定突出指定主機。若要切換主要目標，還需要由實際選取狀態驅動畫面。']
  ]){
    const path=join(root,'ideas',id,file)
    await mkdir(dirname(path),{recursive:true})
    await writeFile(path,original+'\n'+shared+layouts[id],{flag:'wx'})
    options.push({id,name,approach,tradeoff,files:[file],references:[{caseId:'beacon',version:'1.0.0',state:'host-ack',
      reason:'對照原站確認單一事件與保持其他主機狀態的操作。'}]})
  }
  const input=join(root,'ideas','designs.json')
  await writeFile(input,JSON.stringify({schemaVersion:1,findings,options},null,2)+'\n',{flag:'wx'})
  return input
}
