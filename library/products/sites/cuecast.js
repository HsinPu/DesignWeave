const lengths=[30,55,20,25,15]
let offset=0,interrupted=null
const currentLabel=()=>visible?title.filter(Boolean).join(' ／ '):''
const target=s=>s.caption?s.title:''
const clockAt=sec=>pad(Math.floor(sec/60))+':'+pad(sec%60)
const parts=()=>cues.map(([name,cam],i)=>[clockAt(sum(lengths.slice(0,i))+(i>=next?offset:0)),name+' · '+cameras[cam]+' · '+lengths[i]+' 秒'])
const restore=()=>{
  const n=interrupted
  if(!n)return
  open({cue:n.cam,live:program,currentTitle:currentLabel(),title:n.label,caption:n.visible,target:n.target,mode:2,seconds:0})
}
const breakdown=place('rundown','shows',()=>`<div class="stack">${msg('現場試排 · 25 fps','原節目單保留鏡位順序。插播只順延還沒播出的段落，需核對後才切換。')}
  ${fields(parts())}${fields([['累計延後',offset+' 秒'],['播出中',cameras[program]],['下一段',cues[next][0]]])}
  <div class="actions">${button('prepare','預監下一段')}${interrupted?button('restore','回到原演出'):button('break','插播與回切')}</div></div>`,{
    prepare(){open({cue:cues[next][1],live:program,currentTitle:currentLabel(),title:title.filter(Boolean).join(' ／ '),caption:visible,mode:0,target:next,seconds:lengths[next]})},
    break(){open({cue:program===2?0:2,live:program,currentTitle:currentLabel(),title:'臨時現場 · 舞台轉播',caption:true,mode:1,target:next,seconds:15})},
    restore
  },{where:'#cues',after:true,label:'時間與插播'})
place('output','program',()=>`<div class="stack">${fields([['播出',cameras[program]],['實際字卡',currentLabel()||'關閉'],['順延',offset+' 秒']])}
  ${interrupted?button('restore','回到原演出'):jump('rundown','下一段')}${links(records(),(r,i)=>'切換 '+(i+1)+' · '+cameras[r.cue])}</div>`,{restore},{where:'#outputLabel',after:true})
const actionName=s=>s.mode===1?'臨時插播':s.mode===2?'回到原演出':cues[s.target][0]
const sync=s=>Object.assign(s,{live:program,currentTitle:currentLabel()})
const issue=s=>busy||s.live!==program?['現場已切換，請重新載入播出鏡位。','核對目前播出',sync]:base.issue(s)
Object.assign(p,{
  initial:{...base.initial,target:1,seconds:lengths[1],mode:0},
  enter(s){
    sync(s)
    if(!s.mode&&pending!=null)Object.assign(s,{cue:preview,target:pending,seconds:lengths[pending]})
  },
  draw(s){
    return base.draw(s)+panel(actionName(s),(s.mode===1?num(s,'seconds','插播長度',1,180,' 秒'):'')+
      live(line([['原播出',currentLabel()||'關閉'],['切換後',target(s)||'字卡關閉'],['確認後順延',(offset+(s.mode===1?s.seconds:0))+' 秒']]))+
      '<p>訊號中斷時原播出維持。可改選備用全景或其他可用機位。</p>')
  },
  issue,reviewIssue:issue,
  summary:s=>[...base.summary(s),['節目段落',actionName(s)],['長度',s.seconds+' 秒'],['累計順延',(s.shift??(offset+(s.mode===1?s.seconds:0)))+' 秒']],
  save(r,s){
    if(r.mode===1){
      interrupted={cam:program,label:title.filter(Boolean).join(' ／ '),visible,target:next}
      offset+=r.seconds
    }else if(r.mode===2){next=r.target;interrupted=null}
    else next=(r.target+1)%cues.length
    r.shift=offset
    preview=program;program=r.cue;pending=null
    visible=r.caption
    if(visible){
      const [name,...rest]=r.title.split(' ／ ')
      title=[name,rest.join(' ／ ')]
      resetTitle()
    }
    record(actionName(r)+' · '+cam(r.live)+' → '+cam(r.cue)+' · '+(target(r)||'關閉')+' · +'+offset+' s')
    repaint();breakdown()
    Object.assign(s,{live:program,currentTitle:target(r),cue:preview,target:next,mode:0,seconds:lengths[next]})
    delete s.shift
  },
  reopen(s){Object.assign(s,{live:program,currentTitle:currentLabel(),cue:preview,mode:0,target:next,seconds:lengths[next]});delete s.shift},
  export:r=>({program:cameras[r.cue],caption:target(r),shift:r.shift,segment:actionName(r),seconds:r.seconds}),
  after:()=>jump('output','確認節目輸出'),
  reset(){offset=0;interrupted=null}
})
