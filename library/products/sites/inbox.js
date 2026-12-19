// All rules address the same mail objects as search, the reading pane and draft storage.
letters.push(
  ['陳彥','展場設備核銷通知','週一','投影機與腳架已驗收，請留存附件中的設備清單。','場務'],
  ['簡樂','展覽導覽第一版','週一','週日的導覽改由入口集合，團體請先領取耳機。','展覽組'],
  ['蘇斐','讀書會的展場集合點','上週','集合時間為十點，從玻璃門進場。','讀書會'],
  ['簡樂','展場照明時間表','上週','西側走廊的燈將在 18:00 關閉。撤場請走東側。','展覽組'])
palette.push('#f3e4c6','#e4ead7','#eaddf8','#f5dacf')
starred.add(0);starred.add(7)
const attachments={0:'標題校對.pdf',2:'修訂平面圖.png',6:'設備清單.csv',9:'燈光安排.pdf'}
const labels=new Map(),byHand=new Set([6]),seen=[]
const sync=()=>base.letters.splice(0,base.letters.length,...letters.map(([who,title,,,group],i)=>[who,title,group,starred.has(i)]))
const applied=i=>[...new Set([...labels.values()].filter(v=>v.ids.includes(i)).map(v=>base.labels[v.label]))]
const selected=s=>[...new Set([...base.hits(s),...(s.also?base.hits({...s,by:0,pattern:'簡樂'}):[])])]
const thread=place('home','threadLabels',()=>`<div class="stack">${fields([['原始附件',attachments[current]||'無附件'],['手動標籤',byHand.has(current)?'待跟進':'無'],['規則標籤',applied(current).join(' ／ ')||'無']])}
  <div class="row">${button('manual',byHand.has(current)?'移除手動標籤':'手動標為待跟進')+jump('rules','核對自動規則')}</div></div>`,
  {manual(){if(byHand.has(current))byHand.delete(current);else byHand.add(current)}},{where:'#content',after:true,label:'附件與規則來源'})
$('#messages').addEventListener('click',thread)
$('#star').addEventListener('click',sync)
place('rules','runs',()=>`<h2>規則套用紀錄</h2>${button('test','試跑目前條件')}
  ${seen.map((r,i)=>`<article>${msg('R-'+(i+31)+' · '+r.name,(labels.has(i)?'已加標籤':'已撤銷')+' · 共 '+r.ids.length+' 封')}
    <div class="row">${r.ids.map(m=>button('read:'+m,letters[m][1])).join('')}${labels.has(i)?button('undo:'+i,'只撤銷本輪'):''}</div></article>`).join('')}`,
  {test(){open({pattern:$('#match').value||'展場',by:1})},read(i){current=+i;tab=0;$('#search').value='';render();location.hash='home'},
    undo(i){labels.delete(+i)}})
Object.assign(p,{
  initial:{...base.initial,also:false},kicker:'LETTERLY　/　規則標籤',commit:'套用本輪標籤',
  ready(){sync();render();rule()},enter:sync,
  draw:s=>base.draw(s)+panel('第二條規則',tick(s,'also','同時選取簡樂的信件')+live(line([['合併去重後',selected(s).length+' 封']]))+'<p>只替通過保護條件的信件新增標籤。手動標籤、原有星號和草稿維持不變。</p>'),
  issue(s){
    if(!selected(s).length)return base.issue(s)
    if(selected(s).some(i=>starred.has(i)))return ['規則會標記重要信件。','排除已加星號的信件',{protect:true}]
  },
  summary:s=>s.info||[...base.summary(s).slice(0,4),['命中',selected(s).length+' 封']],
  proof:s=>line((s.ids||selected(s)).map(i=>[letters[i][0],letters[i][1]])),
  review:s=>input(s,'name','規則名稱',45)+line(letters.flatMap((r,i)=>starred.has(i)?[['保護',r[1]]]:[])),
  apply(r){
    r.info=p.summary(r);r.ids=selected(r)
    labels.set(seen.length,r);seen.push(r)
  },
  reopen(s){delete s.info;delete s.ids},
  after:()=>jump('rules','從規則開啟原串'),
  export:r=>({subjects:r.ids.map(i=>letters[i][1]),messageIds:r.ids}),reset(){labels.clear();seen.length=0}
})
