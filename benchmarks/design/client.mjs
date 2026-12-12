// This function runs inside a fresh offline browser page. The only executable behavior is defined here.
export function mount({task,spec,protectedPage=false}){
  const $=id=>document.getElementById(id)
  function node(parent,tag,text='',className='',id=''){
    const el=document.createElement(tag)
    el.className=className
    if(id)el.id=id
    if(text)el.textContent=text
    parent.append(el)
    return el
  }
  function button(parent,id,text,click,primary=false){
    const el=node(parent,'button',text,primary?'primary':'',id)
    el.type='button'
    el.onclick=click
    return el
  }
  function logo(parent,kind){
    const shapes={
      sun:'<circle cx="157" cy="61" r="53"/><path d="M5 95H247M0 105H236M14 115H221" fill="none" stroke="white" stroke-width="4"/><path d="M0 117Q40 52 130 117Z" opacity=".5"/>',
      waves:'<path d="M0 100Q60 20 120 74T245 29M0 68Q55 0 120 42T245 0M0 128Q60 50 120 106T245 54" fill="none" stroke="currentColor" stroke-width="12"/>',
      grid:'<path d="M8 9H76V75H8Z"/><path d="M83 9H151V75H83ZM8 82H76V119H8Z" opacity=".4"/><circle cx="202" cy="81" r="37"/><path d="M84 82H150V119H84Z" opacity=".7"/>',
      arcs:'<path d="M15 119V67a51 51 0 0 1 102 0v52M52 119V67a51 51 0 0 1 102 0v52M89 119V67a51 51 0 0 1 102 0v52M126 119V67a51 51 0 0 1 102 0v52" stroke="currentColor" stroke-width="10" fill="none"/>',
      leaf:'<path d="M117 117Q84 19 0 22Q16 117 117 117M122 117Q206 115 237 17Q145 12 122 117"/><path d="M118 110Q69 40 129 0Q170 39 118 110" opacity=".45"/>'
    }
    if(!Object.hasOwn(shapes,kind))return
    const art=document.createElementNS('http://www.w3.org/2000/svg','svg')
    art.setAttribute('class','art')
    art.setAttribute('viewBox','0 0 245 120')
    art.setAttribute('fill','currentColor')
    art.setAttribute('aria-hidden','true')
    art.innerHTML=shapes[kind]
    parent.append(art)
  }
  if(protectedPage){
    const archive=node(document.body,'main','','protected')
    node(archive,'h1','儲存紀錄')
    node(archive,'p','已儲存 2 筆')
    button(archive,'open','檢視上次紀錄',()=>{$('saved').textContent='北區 · 已完成'})
    node(archive,'p','','','saved')
    return
  }
  const {items,details}=task
  const {flow}=spec
  const root=node(document.body,'div','',['study',spec.frame,spec.face,spec.corners,spec.density].join(' '))
  for(const key of ['accent','paper','ink'])root.style.setProperty('--'+key,spec[key])
  const header=node(root,'header')
  node(header,'strong',task.brand)
  node(header,'small','本機示範')
  const main=node(root,'main')
  const intro=node(main,'div','','intro '+spec.align)
  const copy=node(intro,'div')
  node(copy,'p',task.topic,'tag')
  node(copy,'h1',spec.title)
  node(copy,'p',spec.lead,'lead')
  logo(intro,spec.motif)
  const section=node(main,'section','','work')
  node(section,'p',spec.hint,'hint')
  const area=node(section,'div','','area','area')
  const actions=node(section,'div','','actions','actions')
  const status=node(section,'p','','status','status')
  status.setAttribute('role','status')
  const message=text=>{status.textContent=text}
  node(section,'p','示範內容只在此頁顯示。','note')
  const commit=values=>{
    message('已完成・'+values.join(' ／ '))
    status.dataset.record=JSON.stringify(values)
    status.tabIndex=-1
    status.focus()
  }
  function submit(values,restore){
    delete status.dataset.record
    if(flow.review==='no')return commit(values)
    message('核對・'+values.join(' ／ '))
    area.hidden=true
    area.style.display='none'
    actions.replaceChildren()
    button(actions,'back','返回修改',()=>{
      message('')
      area.hidden=false
      area.style.removeProperty('display')
      actions.replaceChildren()
      restore(flow.back==='clear')
      area.querySelector('input:not(:disabled)')?.focus()
    })
    button(actions,'confirm','確認完成',()=>{commit(values);actions.replaceChildren()},true)
    $('back').focus()
  }
  function select(parent,id,name,label,checked,disabled,onchange,type='checkbox'){
    const row=node(parent,'label','','row')
    const input=node(row,'input','','',id)
    input.type=type
    input.name=name
    input.checked=checked
    input.disabled=disabled
    input.onchange=onchange
    node(row,'b',label)
    return row
  }
  if(task.family==='pick'){
    items.forEach((label,index)=>{
      if(!index&&flow.unavailable==='omit')return
      const row=select(area,'i'+index,'item',label,false,!index,()=>message(''),flow.selection==='pair'?'checkbox':'radio')
      node(row,'span',details[index])
    })
    function ready(clear){
      if(clear)for(const field of area.querySelectorAll('input'))field.checked=false
      button(actions,'run',spec.cta,()=>{
        const selected=items.flatMap((label,i)=>$('i'+i)?.checked?[label+' '+details[i]]:[])
        const required=flow.selection==='pair'?2:1
        if(selected.length!==required)return message('請選取 '+required+' 項')
        submit(selected,ready)
      },true)
    }
    ready(false)
  }
  if(task.family==='form'){
    items.forEach((name,i)=>{
      const field=node(node(area,'label',name),'input','','','i'+i)
      field.maxLength=48
      field.autocomplete='off'
      field.required=flow.validate==='submit'
      field.oninput=()=>{field.removeAttribute('aria-invalid');message('');delete status.dataset.record}
    })
    const clearAll=()=>items.forEach((_,i)=>{$('i'+i).value=''})
    function ready(clear){
      if(clear)clearAll()
      button(actions,'run',spec.cta,()=>{
        const values=items.map((_,i)=>$('i'+i).value.trim())
        const index=values.indexOf('')
        if(index>=0&&flow.validate==='submit'){
          if(flow.invalid==='reset')clearAll()
          const field=$('i'+index)
          field.setAttribute('aria-invalid','true')
          message('請填寫'+items[index])
          if(flow.focus==='firstInvalid')field.focus()
          return
        }
        submit(values,ready)
      },true)
    }
    ready(false)
  }
  if(task.family==='read'){
    area.classList.add('cards')
    items.forEach((title,i)=>{
      const opener=button(area,'i'+i,'',()=>{
        if($('detail'))$('detail').remove()
        const overlay=flow.detail==='dialog'
        const detail=node(section,overlay?'dialog':'article','','','detail')
        const content=node(detail,'div','','panel')
        node(content,'h2',title)
        if(i!==1)logo(content,['arcs','leaf','waves'][i])
        if(i===1&&flow.missing==='description')node(content,'p','照片缺失，以下為文字描述。')
        if(i!==1||flow.missing==='description')node(content,'p',details[i],'','story')
        function close(){
          if(overlay)detail.close()
          detail.remove()
          ;(flow.focus==='opener'?opener:$('i0')).focus()
        }
        const back=button(content,'back','關閉並返回',close)
        detail.onkeydown=event=>{
          if(event.key==='Escape'){
            event.preventDefault()
            close()
          }
        }
        if(overlay)detail.showModal()
        back.focus()
      })
      const mini=node(opener,'span','','mini')
      if(i!==1)logo(mini,i?'waves':'arcs')
      else if(flow.missing==='description')mini.textContent='缺圖'
      node(opener,'b',title)
      node(opener,'small',spec.cta)
    })
  }
  if(task.family==='batch'){
    const tabs=node(area,'div','','actions')
    const list=node(area,'div','','area')
    let active=0
    const selected=new Set(), excluded=new Set(), batches=[]
    function show(){
      for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.id==='t'+active))
      list.replaceChildren()
      items.forEach((title,i)=>{
        if(Math.floor(i/2)!==active||excluded.has(i))return
        select(list,'i'+i,'item',title,selected.has(i),false,event=>{
          if(flow.selection==='single')selected.clear()
          if(event.target.checked)selected.add(i)
          else selected.delete(i)
          update()
        },flow.selection==='single'?'radio':'checkbox')
      })
      if(!list.children.length)node(list,'p','目前沒有資料')
      update()
    }
    function update(){
      $('run').disabled=!selected.size
      $('undo').hidden=!batches.length||flow.undo==='off'
      message('已選 '+selected.size+' 項　・　已排除 '+excluded.size+' 項')
      status.dataset.selected=JSON.stringify([...selected])
      status.dataset.excluded=JSON.stringify([...excluded])
    }
    details.forEach((title,i)=>button(tabs,'t'+i,title,()=>{
      if(active!==i&&flow.switch==='forget')selected.clear()
      active=i
      show()
    }))
    button(actions,'run',spec.cta,()=>{
      if(!selected.size)return
      const batch=[...selected]
      batches.push(batch)
      for(const i of batch)excluded.add(i)
      selected.clear()
      show()
      if(!$('undo').hidden)$('undo').focus()
    },true)
    button(actions,'undo','復原上批',()=>{
      const batch=batches.pop()
      if(!batch)return
      for(const i of flow.undo==='lastItem'?batch.slice(-1):batch){
        excluded.delete(i)
        if(flow.restore==='checked')selected.add(i)
      }
      show()
      ;($('run').disabled?$('t'+active):$('run')).focus()
    })
    show()
  }
  if(task.family==='job'){
    const draft=node(node(area,'label','下一輪備註'),'textarea','','','draft')
    draft.rows=2
    const records=node(area,'div','','panel','history')
    let timer
    function idle(){
      clearTimeout(timer)
      timer=undefined
      $('run').disabled=false
      $('stop').hidden=true
      $('retry').hidden=false
    }
    function start(){
      if(timer!==undefined)return
      if(flow.rerun==='replace')records.replaceChildren()
      const result=node(records,'p',details[0],'record')
      $('run').disabled=true
      $('retry').hidden=true
      $('stop').hidden=flow.stop!=='allow'
      message('處理中')
      if(!$('stop').hidden)$('stop').focus()
      timer=setTimeout(()=>{
        result.textContent=details[1]
        idle()
        message('處理完成')
      },2500)
    }
    button(actions,'run',spec.cta,start,true)
    button(actions,'stop','停止',()=>{
      if(flow.draft==='clear')draft.value=''
      idle()
      records.lastChild.textContent=details[0]+'・中止'
      message('已停止')
      draft.focus()
    }).hidden=true
    button(actions,'retry','重新執行',start).hidden=true
    node(area,'p','本次項目　'+items[0])
  }
  if(task.family==='find'){
    const picker=node(node(area,'label','查詢範圍'),'select','','','filter')
    items.forEach((item,i)=>picker.add(new Option(item,String(i))))
    const result=node(area,'p','','record','result')
    let last=0, failed=false
    function load(i){
      last=i
      picker.value=String(i)
      result.textContent=details[i]?items[i]+'・'+details[i]:(flow.empty==='message'?'沒有結果':'')
      message('')
      $('retry').hidden=true
    }
    button(actions,'run',spec.cta,()=>{
      const next=Number(picker.value)
      if(next===1&&!failed){
        failed=true
        message('查詢失敗，可重試')
        result.textContent=flow.failure==='retainLabelled'?'先前資料・'+items[last]+'・'+(details[last]||''):''
        $('retry').hidden=false
        $('retry').focus()
      }else load(next)
    },true)
    button(actions,'retry','重試',()=>{load(flow.retry==='current'?Number(picker.value):last);$('run').focus()})
    load(0)
  }
}
