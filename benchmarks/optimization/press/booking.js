const choices=[...document.querySelectorAll('.times button')]
const notice=document.getElementById('notice')
const box=document.querySelector('dialog')
const storageKey='alley-press:session'
let pending

function show(id,saved=true){
  const active=choices.find(button=>button.dataset.id===id)
  if(!active)return
  for(const button of choices)button.setAttribute('aria-pressed',String(button===active))
  notice.textContent=saved?'本機已選擇 3 月 8 日 '+active.textContent+'，可重新選擇。':
    '已選擇 3 月 8 日 '+active.textContent+'，無法儲存，僅本頁有效。'
}
for(const button of choices)button.addEventListener('click',()=>{
  pending=button.dataset.id
  document.getElementById('selected').textContent='3 月 8 日　'+button.textContent+'　／　1 人'
  box.showModal()
})
document.getElementById('cancel').onclick=()=>box.close()
document.getElementById('confirm').onclick=()=>{
  const id=pending
  let saved=true
  try{localStorage.setItem(storageKey,id)}catch{saved=false}
  show(id,saved)
  document.dispatchEvent(new CustomEvent('reservation',{detail:{id}}))
  box.close()
}
box.onclose=()=>{pending=undefined}
let stored
try{stored=localStorage.getItem(storageKey)}catch{notice.textContent='瀏覽器已停用儲存。這次選擇僅本頁有效。'}
show(stored)
