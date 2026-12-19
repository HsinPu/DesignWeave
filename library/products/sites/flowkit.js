const {targets}=base
const history=[]
const config=()=>({limit:rule.limit,yes:targets.indexOf(rule.yes),no:targets.indexOf(rule.no)})
const known=()=>({amount:valid($('#price').valueAsNumber)?$('#price').valueAsNumber:p.initial.amount,...config()})
const entry=()=>open({...known(),exit:0,extra:false})
function route(s,amount=s.amount){
  const yes=amount>=s.limit
  const pick=targets[yes?s.yes:s.no]
  return ['收到申請',yes?'達到門檻':'低於門檻',pick,...(s.exit===2?['留存收據']:[]),'完成']
}
function verify(s){
  if(!s.yes||!s.no)return base.issue(s)
  if(s.exit===1)return ['分支退回同一條件，形成無終止的循環。','接回完成',{exit:0},'exit']
  if(s.extra&&s.exit!==2)return ['留存收據是孤立節點。','接上收據步驟',{exit:2},'exit']
}
const samples=s=>[s.limit-1,s.limit,s.limit+1].filter(valid)
function test(s){
  if(verify(s))return '<p>請接好兩個分支並消除循環，才能逐筆試跑。</p>'
  return line(samples(s).map(v=>[money(v),route(s,v).join(' → ')]))
}
function logEvent(v,amount,steps,kind){
  history.unshift({id:history.length+1,version:v.version,limit:v.limit,amount,steps:[...steps],kind})
}
place('rules','graph-edit',()=>actionRow(button('build','以目前已儲存版本編排節點'),jump('runs','試跑紀錄')),{build:entry},{where:'#msg',after:true})
place('simulate','boundary',()=>`<div class="stack">${msg('邊界檢查 · v'+rule.version,'各筆只執行符合條件的分支。')}
  ${fields(samples(config()).map(v=>[money(v),v>=rule.limit?rule.yes:rule.no]))}
  <div class="row">${button('try','試跑門檻上下')}${button('build','以這筆金額編排')}</div>${jump('runs','執行軌跡')}</div>`,{
  build:entry,try(){for(const n of samples(config())){$('#price').value=n;$('#fire').click()}location.hash='runs'}
},{where:'#result',after:true})
place('runs','trace',()=>`<div class="stack"><h3>版本與路徑</h3>${history.map(h=>`<article><small>#${h.id} · v${h.version} · 門檻 ${h.limit}</small>
  <h3>${esc(h.kind)} · ${money(h.amount)}</h3><p>${esc(h.steps.join(' → '))}</p>${button('rerun:'+h.id,'用目前規則重試')}</article>`).join('')||'請先執行一次。'}
  ${links(records(),r=>'v'+r.version+' · '+r.run)}</div>`,{
  rerun(i){const h=history.find(r=>r.id===+i);$('#price').value=h.amount;$('#fire').click()}
},{where:'#log',before:true,label:'版本與路徑'})
Object.assign(p,{
  initial:{...base.initial,exit:0,extra:false},
  commit:'發佈規則並試跑',
  ready(){
    for(const id of ['#ifTrue','#ifFalse'])for(const v of targets.slice(1))if(![...$(id).options].some(o=>o.value===v))$(id).add(new Option(v,v))
    $('#apply').addEventListener('click',()=>{
      if(valid($('#threshold').valueAsNumber))Object.assign(draft(),config(),{exit:0,extra:false})
    })
    $('#fire').addEventListener('click',()=>{
      const v=$('#price').valueAsNumber
      if(valid(v))logEvent(rule,v,route({...config(),exit:rule.exit},v),'本機試跑')
    })
  },
  draw(s){
    return base.draw(s)+panel('合流與終止',tick(s,'extra','新增留存收據節點')+seg(s,'exit',['直接完成','回到原條件','留存收據再完成'],'分支後續')+
      live(test(s))+action('boundary','重新試跑門檻上下'))
  },
  click(s,key,args){
    if(key==='boundary'){
      const result=verify(s)
      if(result)return result[0]
      return '已依序試跑 '+samples(s).length+' 筆，結果列於上方。'
    }
    return base.click(s,key,args)
  },
  change(s,k){if(k==='exit'&&s.exit===2)s.extra=true;if(k==='extra'&&!s.extra&&s.exit===2)s.exit=0},
  issue:verify,
  reviewIssue:s=>verify(s)||base.reviewIssue(s),
  review:s=>base.review(s)+test(s),
  save(r){
    rule={version:rule.version+1,limit:r.limit,yes:targets[r.yes],no:targets[r.no],exit:r.exit}
    r.version=rule.version;r.steps=route(r)
    logEvent(rule,r.amount,r.steps,r.run)
    runs.unshift({price:r.amount,rule,decision:r.steps[2]})
    $('#result').textContent='';render()
  },
  summary:r=>[...base.summary(r),['版本','v'+(r.version??rule.version+1)],['步驟',(r.steps||route(r)).join(' → ')]],
  export:r=>({version:r.version,path:[...r.steps],boundaries:samples(r).map(n=>({amount:n,path:[...route(r,n)]}))}),
  after:()=>jump('runs','核對各版本路徑'),
  reopen(s){delete s.steps;delete s.version},
  reset(){history.length=runs.length=0;rule={version:1,limit:5000,yes:'主管審核',no:'直接登記'};render()}
})
