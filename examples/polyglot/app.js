'use strict'
const $ = selector => document.querySelector(selector)
const terms=[
  ['welcome.title','Hello, {name}!','嗨，{name}！','こんにちは、{name}さん！'],
  ['files.count','You have {count} files.','你有 {count} 份檔案。','ファイルは {count} 件です。'],
  ['welcome.open','Open workspace','開啟工作區','ワークスペースへ'],
  ['welcome.close','Maybe later','稍後再說','あとで']
]
let lang=1,row=0,display=1
const tokens=s=>(s.match(/\{[a-z]+\}/g)||[]).sort().join(', ')
function format(i,l){
  return terms[i][l+1].replaceAll('{name}',()=>$('#user').value||'小佳').replaceAll('{count}',$('#files').value)
}
function preview(){
  $('#welcome').textContent=format(0,display)
  $('#button').textContent=format(2,display)
  $('#string').textContent=terms[0][display+1]
  for(const b of $('#langs').children)b.setAttribute('aria-pressed',+b.dataset.lang===display)
  $('#demo').replaceChildren()
  ;['b','div','span','div'].forEach((tag,i)=>{
    const el=document.createElement(tag)
    el.textContent=format(i,lang)
    $('#demo').append(el)
  })
  $('#json').textContent=JSON.stringify(Object.fromEntries(terms.map(t=>[t[0],t[lang+1]])),null,2)
}
function choose(){
  $('#lang').value=lang
  $('#key').textContent=terms[row][0]
  $('#source').textContent=terms[row][1]
  $('#target').value=terms[row][lang+1]
  $('#status').textContent=''
  $('#strings').innerHTML=terms.map(([key],i)=>`<button data-id="${i}" aria-pressed="${i===row}">${key}<b></b></button>`).join('')
  terms.forEach((t,i)=>{$('#strings').children[i].firstElementChild.textContent=t[lang+1]})
  preview()
}
$('#langs').onclick=e=>{
  if(!e.target.matches('button'))return
  display=+e.target.dataset.lang
  if(display){lang=display;choose()}
  else preview()
}
$('#strings').onclick=e=>{
  const b=e.target.closest('button')
  if(b){row=+b.dataset.id;choose();$('#target').focus()}
}
$('#lang').onchange=e=>{display=lang=+e.target.value;choose()}
$('#save').onclick=()=>{
  const source=terms[row][1],target=$('#target').value.trim()
  if(!target||tokens(target)!==tokens(source)||/[{}]/.test(target.replace(/\{[a-z]+\}/g,''))){
    $('#status').textContent='請填寫譯文並保留原文變數'+(tokens(source)?' '+tokens(source):'')+'。'
    return
  }
  terms[row][lang+1]=target
  display=lang
  choose()
  $('#status').textContent='已儲存 '+terms[row][0]
}
$('#user').oninput=$('#files').onchange=preview
choose()
