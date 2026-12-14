'use strict'
const $ = selector => document.querySelector(selector)
const parts=[
  ['主持人',18,'清晨四點半，第一批載滿蔬菜的小貨車抵達了。','第一班車'],
  ['來賓',12,'等一下，我先把麥克風移近一點。','收音調整'],
  ['主持人',21,'你還記得小時候來市場，第一個聽見的聲音嗎？','最早的聲音'],
  ['來賓',33,'是推車。鐵輪滾過石板的聲音，從巷尾一直滾進客廳。','穿過老街'],
  ['來賓',25,'再來是豆漿舖掀開鍋蓋，蒸氣掠過玻璃，留下一層霧。','豆漿的香氣'],
  ['主持人',29,'天亮了。下一站，我們沿著市場前的街道走到碼頭。','走向碼頭']
]
let order=parts.map((_,i)=>i),clean=false
const historyStack=[]
const clock=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
function render(){
  let original=0,edited=0
  $('#tape').replaceChildren()
  $('#words').replaceChildren()
  parts.forEach(([person,len,body],i)=>{
    const kept=order.includes(i)
    const shade=person==='主持人'?'#bc370d':'#2c6354'
    const b=document.createElement('button')
    b.setAttribute('aria-label','定位第 '+(i+1)+' 段')
    b.className=kept?'':'muted'
    b.style.cssText=`flex-grow:${len};--t:${shade}`
    b.innerHTML=Array.from({length:len},(_,k)=>`<i style="height:${10+Math.abs(Math.sin(k+i*4)*Math.cos(k*.3))*87}%"></i>`).join('')
    b.onclick=()=>{
      if(!kept&&clean){clean=false;render()}
      $('#line'+i).focus()
    }
    $('#tape').append(b)
    if(!clean||kept)$('#words').insertAdjacentHTML('beforeend',`<div id="line${i}" tabindex="-1" class="speech ${kept?'':'cut'}" style="--t:${shade}"><span><b>${person}</b><small>${clock(original)}</small></span><p>${body}</p><button data-id="${i}" ${kept&&order.length===1?'disabled':''}>${kept?'剪除':'恢復'}</button></div>`)
    original+=len
  })
  $('#clean').setAttribute('aria-pressed',clean)
  $('#undo').disabled=!historyStack.length
  $('#sequence').replaceChildren()
  $('#titles').replaceChildren()
  $('#article').replaceChildren()
  order.forEach((i,j)=>{
    const [person,len,body,title]=parts[i]
    const pos=clock(edited)
    const h=document.createElement('h2')
    h.textContent=pos+'　'+title
    const p=document.createElement('p')
    p.textContent=person+'　'+body
    $('#article').append(h,p)
    const row=document.createElement('div')
    row.className='item'
    row.innerHTML=`<small>${pos}</small><b></b><button data-step="-1" ${j?'':'disabled'}>上移</button><button data-step="1" ${j===order.length-1?'disabled':''}>下移</button>`
    row.querySelector('b').textContent=title
    row.onclick=e=>{
      const d=+e.target.dataset.step
      if(!d)return
      historyStack.push([...order])
      order[j]=order[j+d]
      order[j+d]=i
      render()
    }
    $('#sequence').append(row)
    const label=document.createElement('label')
    label.innerHTML=pos+'　'+person+'<input maxlength="32">'
    label.lastChild.value=title
    label.lastChild.oninput=e=>{parts[i][3]=e.target.value.trim()||'未命名段落'}
    $('#titles').append(label)
    edited+=len
  })
  $('#duration').textContent=clock(edited)
  $('#amount').textContent='保留 '+order.length+' 段 · 剪除 '+(original-edited)+' 秒'
}
$('#words').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const i=+b.dataset.id
  historyStack.push([...order])
  if(order.includes(i))order=order.filter(x=>x!==i)
  else order.push(i)
  $('#status').textContent=order.includes(i)?'已恢復至片尾':'已剪除第 '+(i+1)+' 段'
  render()
}
$('#clean').onclick=()=>{clean=!clean;render()}
$('#undo').onclick=()=>{order=historyStack.pop();$('#status').textContent='已復原';render()}
document.addEventListener('siteview',render)
