const {pathFor}=base
const follow=[
  [['希望安排的時間？',['週六','週日']],['是否需要器材？',['需要','自備']]],
  [['想再參加嗎？',['願意','還不確定']],['希望收到哪種教材？',['筆記','影片']]],
  [['午餐時間？',['中午十二點','下午一點']],['用餐方式？',['內用','外帶']]]
]
const questionSet=(i,v)=>[[v.question,v.options],...structuredClone(follow[i])]
const planFrom=()=>{
  const source=latest()
  return {...structuredClone(source.plan||base.initial),form:active,revision:forms[active].history.length,
    titles:questionSet(active,source),name:forms[active].title,required:source.plan?.required||false}
}
function begin(){
  const s=planFrom()
  if(ctx.route()==='#build'){
    s.titles[0]=[$('#question').value.trim(),['#a','#b','#c'].map(id=>$(id).value.trim())]
    if(!s.titles[0][0]||s.titles[0][1].some(v=>!v)||new Set(s.titles[0][1]).size!==3){
      $('#warning').textContent='請確認問題與三個選項，內容不可空白或重複。';return
    }
  }
  open(s)
}
function trace(s){
  const {rows,loop}=pathFor(s)
  return line(rows.map(({idx,answer})=>['Q'+(idx+1)+' · '+s.titles[idx][0],s.titles[idx][1][answer]]))+
    pill(loop<0?'完成':'迴圈 Q'+(loop+1),loop<0?'ok':'bad')
}
const states=s=>[0,1,2].flatMap(a=>[0,1].flatMap(b=>[0,1].map(c=>pathFor({...s,answer0:a,answer1:b,answer2:c}))))
const paths=s=>new Set(states(s).map(p=>p.rows.map(v=>v.idx+'-'+v.answer).join('/'))).size
let answers={},entryError=''
function shown(){
  const data=latest(),s=data.plan,n=$('#choices input:checked')
  if(!n)return []
  let idx=0
  const rows=[]
  while(idx<3){
    const answer=idx===0?+n.value:answers[idx]
    rows.push({idx,answer})
    if(answer==null||!s)break
    idx=s['path'+idx+answer]
  }
  return rows
}
const questions=place('fill','questions',()=>{
  const s=latest().plan
  if(!s)return ''
  return `<div class="stack">${shown().slice(1).map(({idx,answer})=>{
    const [q,opts]=s.titles[idx]
    return `<article><h3>${esc(q)}</h3><div class="row">${opts.map((txt,j)=>button('answer:'+idx+':'+j,(answer===j?'✓ ':'')+txt)).join('')}</div></article>`
  }).join('')}<div role="alert">${esc(entryError)}</div></div>`
},{answer(i,j){answers[i]=+j;entryError='';for(const k of Object.keys(answers))if(!shown().some(r=>r.idx===+k))delete answers[k]}},
{where:'#extra',before:true,label:'依回答追問'})
const stats=place('answers','breakdown',()=>{
  const [i,j]=version.value.split('-').map(Number),data=forms[i].history[j]
  const titles=data.plan?.titles||questionSet(i,data).slice(0,1)
  return `<div class="stack"><h3>第 ${j+1} 版 · 逐題分母</h3>${titles.map(([q,opts],idx)=>{
    const replies=data.responses.flatMap(r=>(r.shown||[{idx:0,answer:r.index}]).filter(row=>row.idx===idx))
    return `<article>${msg(q,'看過這一題 '+replies.length+' 人')}${fields(opts.map((opt,n)=>{
      const votes=replies.filter(v=>v.answer===n).length
      return [opt,replies.length?votes+' / '+replies.length+' · '+Math.round(100*votes/replies.length)+'%':'無作答']
    }))}</article>`
  }).join('')}${links(records().filter(r=>r.form===i&&r.release===j+1),()=> '查看跳題版本')}</div>`
},{record(){const [i,j]=version.value.split('-').map(Number);readRecord(records().findIndex(r=>r.form===i&&r.release===j+1))}},
{where:'#analysis',after:true,label:'逐題作答人數'})
place('build','builder',()=>`<h3>${esc(forms[active].title)} · v${forms[active].history.length}</h3><p>單題版選 C 時可設定必填追問。需要多題可帶入剛修改的題目。</p>${button('branch','編排多題與測試分支')}`,{branch:begin},{where:'#editor',after:true})
Object.assign(p,{
  initial:{...base.initial,...planFrom()},
  ready(){
    $('#choices').addEventListener('change',()=>{answers={};entryError='';questions()})
    let pending
    $('#poll').addEventListener('submit',e=>{
      const list=shown(),data=latest()
      if(list.some(r=>r.answer==null)){
        e.preventDefault();e.stopImmediatePropagation();entryError='請回答目前的追問。';questions();return
      }
      pending={data,n:data.responses.length,list}
    },true)
    // Native validation may decline the submission. Attach only to its new response.
    $('#poll').addEventListener('submit',()=>{
      const {data,n,list}=pending
      if(data.responses.length>n){
        const row=data.responses[n]
        row.shown=list
        if(!row.note)delete row.note
      }
      pending=null
    })
    version.addEventListener('change',stats)
  },
  visit(s,key){
    if(key==='#fill'){answers={};entryError=''}
    if(key==='#build')Object.assign(s,planFrom())
  },
  draw(s){
    const [title,opts]=s.titles[s.row]
    return `<div class="survey">
      <section class="stack"><h2>表單問題 · v${s.revision}</h2>${s.titles.map(([q],i)=>choice('row',i,s.row,'Q'+(i+1)+'　'+esc(q),'question')).join('')}${tick(s,'required','所有人必答第二題')}</section>
      <section class="panel stack"><h2>${esc(title)}</h2>${opts.map((ans,j)=>select(s,'path'+s.row+j,ans,['Q1','Q2','Q3','結束'])).join('')}</section>
      <section class="trial stack"><h2>試填</h2>${pathFor(s).rows.map(({idx})=>`<div><strong>${esc(s.titles[idx][0])}</strong>${seg(s,'answer'+idx,s.titles[idx][1],s.titles[idx][0])}</div>`).join('')}
      ${action('reset-form','重填')}</section></div>${panel('試填路徑 · 共 '+paths(s)+' 種',trace(s))}`
  },
  commit:'發布這版問卷',
  issue(s){
    const error=base.issue(s)
    if(error)return error
    if(s.required&&states(s).some(v=>!v.rows.some(r=>r.idx===1)))return ['有路徑跳過必要的 Q2。','所有第一題選項接到 Q2',{row:0,path00:1,path01:1,path02:1},'path00']
    if(s.revision!==forms[s.form].history.length)return ['已有新版本。','載入最新版本',v=>{choose(v.form);Object.assign(v,planFrom())},'row']
  },
  proof:trace,review:s=>input(s,'name','表單名稱',40)+trace(s),
  save(r,s){
    active=r.form
    const [question,opts]=r.titles[0]
    r.release=r.revision+1
    forms[active].history.push({question,options:opts.slice(),branch:branch.checked,theme:theme.value,responses:[],plan:structuredClone(r)})
    $('#library').children[active].querySelector('h3').textContent=question
    if(!active){
      $('.stage .poster h3').textContent=question
      for(const a of document.querySelectorAll('[data-example]'))a.textContent=letter(+a.dataset.example)+opts[+a.dataset.example]
    }
    choose(active);s.revision=r.release
  },
  export(s){return {version:s.release,questions:s.titles.map(([title])=>title),path:[...pathFor(s).rows],branches:s.titles.map(([,opts],i)=>opts.map((name,j)=>({name,next:s['path'+i+j]}))) }},
  reopen(s){s.revision=forms[s.form].history.length},
  after:()=>jump('fill','填寫已發佈問卷')+jump('answers','查看逐題分母')
})
