// Both recovery routes consume the same demonstration codes, including after a lock.
let log=[],recovery=0,others=2
function syncUsed(s){s.used=codes.flatMap((v,i)=>used.has(v)?[i]:[])}
function use(i){if(codes[i]&&!used.has(codes[i])){used.add(codes[i]);log.push('已使用備援名額 '+(i+1))}}
const quota=()=>fields([['一次性備援碼',used.size+' / 3 已用'],['可用名額',3-used.size+' 組']])
function request(){
  if(!recovery){recovery=1;log.push('已送交示範身分復原')}
  session='';ctx.clearAccess()
}
function help(){
  return used.size===3?`<div class="stack">${msg('名額已用盡','示範身分復原不會解鎖保管庫。審核後請另行確認可信任裝置。')}
    ${!recovery?button('recover','提交身分復原'):recovery===1?'等待示範審核'+button('approve','模擬審核完成'):'審核完成，仍需裝置確認。'+jump('verify','前往裝置驗證')}</div>`:''
}
place('backup','allowance',()=>quota()+help(),{recover:request,approve(){if(recovery===1){recovery=2;log.push('身分審核完成')}}},{where:'#result',after:true,label:'備援名額'})
place('vault','vault-log',()=>session?`<div class="stack">${quota()}${fields([['其他工作階段',others+' 台']])}
  ${others?button('end','結束其他裝置'):''}<article><h3>保管庫活動</h3>${log.slice(-6).reverse().map(v=>'<p>'+v+'</p>').join('')||'本次透過裝置確認。'}</article></div>`:'',{
  end(){others=0;log.push('已登出其他裝置')}
},{where:'#lock',before:true,label:'復原活動'})
Object.assign(p,{
  ready(){
    $('#cancel').addEventListener('click',()=>{draft().mode=1;draft().cancelled=true;draft().code=''})
    $('#choices').addEventListener('click',()=>{draft().device=[...$('#choices').children].findIndex(b=>b.getAttribute('aria-pressed')==='true')})
    $('#codes').addEventListener('click',e=>{
      const i=codes.indexOf(e.target.closest('[data-code]')?.dataset.code)
      if(i>=0&&location.hash==='#vault'){log.push('已使用備援名額 '+(i+1));syncUsed(draft())}
    })
  },
  visit(s,key){
    s.code='';syncUsed(s)
    if(key==='#backup'){
      for(const [i,b] of [...$('#codes').children].entries())if(s.used.includes(i))b.textContent='名額 '+(i+1)+'　已使用'
      s.mode=1
    }
  },
  enter:syncUsed,
  draw(s){
    let content=base.draw(s)
    if(s.mode){
      for(const i of s.used)content=content.replace('<b class="mono">'+codes[i]+'</b>','<b>名額 '+(i+1)+'</b>')
      if(!s.used.length)content+=action('sample-used','模擬另一台裝置已使用第一組')
      if(s.used.length===3)content+=panel('備援碼用盡',jump('backup','改用示範身分復原'))
    }
    return content
  },
  click(s,cmd,args){
    if(cmd==='sample-used'){use(0);syncUsed(s);return '第一組已用。'}
    return base.click(s,cmd,args)
  },
  reviewIssue(s){syncUsed(s);return base.issue(s)},
  save(r,s){
    if(s.mode)use(codes.indexOf(s.code.toUpperCase().trim()))
    syncUsed(s);r.used=s.used.slice()
    r.code=s.code='';s.validated=false
    if(r.protect)others=0
    session=r.mode?'備用碼':base.summary(r)[0][1]
    log.push('登入 · '+session)
  },
  after:()=>jump('vault','查看保管庫'),
  reset(){session='';$('#files').hidden=true}
})
