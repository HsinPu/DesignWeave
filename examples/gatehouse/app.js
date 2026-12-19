(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const el = (tag, text='', cls='') => Object.assign(document.createElement(tag), {textContent:text, className:cls})
  const roles = ['管理員','編輯','校對','訪客']
  const resources = [['文章','專題與快訊'],['媒體庫','圖片與影片'],['頁面','首頁與品牌頁'],['電子報','期刊與訂閱內容']]
  const actions = ['檢視','編輯','發布']
  const people = ['陳以真','周澤文','吳芷晴','林青','方以寧','陸宇']
  const assigned = [0,1,1,2,3,2]
  // Each resource has a level from 0 (no access) to 3 (publish).
  const levels = [[3,3,3,3],[3,2,1,2],[2,1,1,1],[1,1,0,0]]
  const drafts = levels.map(values=>values.slice())
  const records = []
  let active = 1
  const count = r => assigned.filter(v=>v===r).length
  const changes = r => {
    const diff = []
    for (const [i, level] of drafts[r].entries()) {
      actions.forEach((action,j)=>{
        if ((j<level)!==(j<levels[r][i])) {
          diff.push((j<level?'開啟':'關閉')+' '+resources[i][0]+' · '+action)
        }
      })
    }
    return diff
  }
  function rolesList() {
    $('roles').replaceChildren(...roles.map((role,i)=>{
      const button = el('button')
      button.setAttribute('aria-pressed',active===i)
      const name = el('span',role)
      name.append(el('small',count(i)+' 位成員'))
      button.append(el('span',role[0],'glyph g'+i),name)
      if (changes(i).length) button.append(el('em','草稿'))
      button.onclick = ()=>{
        active = i
        render()
        $('roles').children[i].focus({preventScroll:true})
      }
      return button
    }))
  }
  function sync() {
    const n = changes(active).length
    for (const input of $('matrix').querySelectorAll('input')) {
      const [row,col] = input.value.split('-').map(Number)
      input.checked = col < drafts[active][row]
      input.parentElement.toggleAttribute('data-change',input.checked!==(col<levels[active][row]))
    }
    $('diff').textContent = n ? n+' 項變更　·　影響 '+count(active)+' 位成員' : active===0 ? '管理員權限固定' : '尚無待套用的變更'
    $('apply').disabled = $('reset').disabled = !n
    rolesList()
  }
  function render() {
    $('role').textContent = roles[active]
    $('info').textContent = assigned.flatMap((role,i)=>role===active?[people[i]]:[]).join('、') || '尚無成員'
    $('as').textContent = count(active) ? '預覽權限' : '分配成員'
    $('as').href = count(active) ? '#preview' : '#members'
    $('rule').textContent = active===0 ? '管理員具有全部內容權限，並可管理成員和角色。' : '發布包含編輯與檢視。取消檢視會一併移除編輯和發布。'
    const head = el('div','','permission')
    head.append(...['資源',...actions].map(a=>el('span',a)))
    $('matrix').replaceChildren(head)
    resources.forEach(([name,detail],i)=>{
      const row = el('div','','permission')
      const title = el('span')
      title.append(el('b',name),el('small',detail))
      row.append(title)
      actions.forEach((action,j)=>{
        const label = el('label')
        const input = Object.assign(el('input'),{type:'checkbox',value:i+'-'+j,disabled:active===0})
        input.setAttribute('aria-label',name+' · '+action)
        input.onchange = ()=>{
          drafts[active][i] = input.checked ? j+1 : j
          sync()
        }
        label.append(input)
        row.append(label)
      })
      $('matrix').append(row)
    })
    sync()
  }
  $('apply').onclick = ()=>{
    const diff = changes(active)
    if (!diff.length) return
    records.unshift({type:'權限',title:roles[active]+'　·　'+diff.length+' 項變更',detail:diff.join('\n')})
    levels[active] = drafts[active].slice()
    sync()
    $('diff').textContent = '已套用 '+diff.length+' 項變更'
  }
  $('reset').onclick = ()=>{
    drafts[active] = levels[active].slice()
    sync()
  }
  $('as').onclick = ()=>{
    const i = assigned.indexOf(active)
    if (i>=0) $('person').value = i
  }
  function members() {
    $('size').textContent = people.length+' 位成員'
    $('members').replaceChildren(...people.map((name,i)=>{
      const line = el('article')
      const person = el('div',name,'person')
      person.prepend(el('i',name[0],'g'+assigned[i]))
      const select = el('select')
      select.setAttribute('aria-label',name+' 的角色')
      select.append(...roles.map((r,j)=>new Option(r,j)))
      select.value = assigned[i]
      const save = el('button','套用','light')
      const last = assigned[i]===0 && count(0)===1
      save.disabled = true
      select.disabled = last
      if (last) save.textContent = '唯一管理員'
      select.onchange = ()=>{save.disabled = Number(select.value)===assigned[i]}
      save.onclick = ()=>{
        const before = assigned[i]
        const next = Number(select.value)
        if (before===next || (before===0 && count(0)===1)) return
        assigned[i] = next
        const detail = roles[before]+' → '+roles[next]
        records.unshift({type:'成員',title:name,detail})
        $('feedback').textContent = name+'　'+detail
        $('person').value = i
        members()
        $('members').children[i].querySelector('select').focus({preventScroll:true})
      }
      line.append(person,select,save)
      return line
    }))
  }
  function preview() {
    const person = Number($('person').value)
    const role = assigned[person]
    $('scope').textContent = people[person]+'　／　'+roles[role]+'　·　僅顯示已套用的權限'
    $('allowed').replaceChildren(...resources.map(([resource],i)=>{
      const level = levels[role][i]
      const line = el('article')
      line.append(el('b',resource),el('strong',actions.slice(0,level).join('、') || '無權限',level?'':'empty'))
      return line
    }))
  }
  function history() {
    const visible = records.filter(r=>!$('type').value || r.type===$('type').value)
    $('history').replaceChildren(...visible.map(record=>{
      const line = el('article')
      const description = el('div')
      description.append(el('strong',record.title),el('p',record.detail))
      line.append(el('b',record.type),description)
      return line
    }))
    if (!visible.length) $('history').append(el('article','沒有符合的異動。'))
  }
  $('person').append(...people.map((name,i)=>new Option(name,i)))
  $('person').value = 1
  $('person').rolesForPreview = index=>({name:people[index],role:roles[assigned[index]],levels:levels[assigned[index]].slice()})
  $('person').onchange = preview
  $('type').onchange = history
  document.addEventListener('siteview',({detail})=>{
    if (detail==='home') render()
    if (detail==='members') {
      $('feedback').textContent = ''
      members()
    }
    if (detail==='preview') preview()
    if (detail==='audit') history()
  })
})()
