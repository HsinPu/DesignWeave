// Only the five explicitly published files are copied. All work stays in a fresh test project.
import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const repo=fileURLToPath(new URL('../../',import.meta.url))
const doc='examples/beacon/index.html',css='examples/beacon/style.css'
const db='#alerts .row:has(.machine:text("db-tpe-01"))'
const jobs='#alerts .row:has(.machine:text("jobs-khh-02"))'
const offline='#alerts .row:has(.machine:text("nas-khh-01"))'
const action=['click',db+' button']
export async function monitor(root,mode='implement'){
  const {files,sizes}=JSON.parse(await readFile(join(repo,'examples/beacon/check.json'),'utf8'))
  for(const file of files){
    const path=join(root,file)
    await mkdir(dirname(path),{recursive:true})
    await copyFile(join(repo,file),path,1)
  }
  const brief={schemaVersion:1,id:'beacon',mode,chooser:'assistant',roles:['值班人員'],files:[css],
    goal:'讓值班人員看清要確認的主機，保留總覽與趨勢。',
    preserve:['同一次取樣，正常與離線不可互換','確認事件不更改讀值或其他主機','保留主機篩選與直接進入方式'],
    environment:'Beacon 1.0.0 本機範例，固定第一筆取樣',recovery:'只復原本批樣式檔',cases:true,colors:false}
  const tests=[
    {id:'ack-db',path:doc,fragment:'alerts',ready:'#open',see:['#open',db+' button'],
      steps:[['text','#open','待確認 3 筆'],action,['text','#open','待確認 2 筆'],
        ['text',db+' button','已確認'],['count',db+' button:disabled',1],
        ['text','#status','已確認 db-tpe-01'],['text',db+' .state','警告'],['text',db+' p','記憶體 91%'],
        ['text',jobs+' .state','警告'],['text',jobs+' button:enabled','確認事件'],['text',jobs+' p','CPU 93%'],
        ['text',offline+' .state','離線'],['text',offline+' p','沒有心跳訊號']]},
    {id:'return-list',path:doc,fragment:'home',see:['#time'],steps:[
      ['click','[data-state="2"]'],['count','.node',2],['click','.node[data-host="1"]'],
      ['text','#profile h2','db-tpe-01'],['click','[data-page="node"] a.cta'],action,
      ['click','.brand'],['text','#matches','2 台'],['attribute','[data-state="2"]','aria-pressed','true'],
      ['count','.node[data-host="1"],.node[data-host="3"]',2]]},
    {id:'trends',path:doc,fragment:'node',see:['#host'],protect:true,
      steps:[['select','#host','1'],['text','#profile h2','db-tpe-01'],['count','#history .chart',4]]},
    {id:'limits',path:doc,fragment:'rules',see:['#reset'],protect:true,steps:[
      ['fill','[data-limit="0"]','60'],['click','#reset'],['value','[data-limit="0"]','85']]}
  ]
  const outcomes=[
    ['確認資料庫主機','資料庫已確認且仍有記憶體警告，另外兩筆仍待確認','確認錯列或誤顯示正常',[4,5,6,7,8,9,10,11,12,13]],
    ['篩選警告、開啟主機、確認事件後回總覽','仍鎖定警告篩選的兩台主機','遺失篩選',[8,9,10]],
    ['開啟趨勢並選取資料庫主機','名稱相符且四張圖仍在','變動趨勢頁',[2,3]],
    ['修改後重設警戒值','CPU 警戒值恢復到 85%','影響控制項或預設值',[3]]
  ]
  const flows=tests.map((c,i)=>{
    const [when,then,avoid,proof]=outcomes[i]
    return {id:c.id,route:doc+'#'+c.fragment,role:brief.roles[0],data:'17:15 初始取樣',theme:'原站深色',
      given:'初始資料未修改，三筆事件未確認',when,then,avoid,priority:'P0',test:c.id,proof,
      allow:c.protect?'保持原樣':'異常事件頁的排列與按鈕樣式'}
  })
  flows[0].counter={step:2,instead:['click',jobs+' button'],failsAt:4}
  const contract={schemaVersion:1,plan:{files,sizes,cases:tests,timeoutMs:1800},flows}
  for(const [name,payload] of Object.entries({brief,contract}))
    await writeFile(join(root,name+'.json'),JSON.stringify(payload,null,2)+'\n',{flag:'wx'})
  return {brief,contract,css}
}
