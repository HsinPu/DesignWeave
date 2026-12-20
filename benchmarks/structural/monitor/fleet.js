const byId=id=>document.getElementById(id)
const buttons=document.querySelectorAll('#hosts button')
let current=null
for(const button of buttons){
  button.onclick=()=>{
    current=button
    for(const item of buttons)item.setAttribute('aria-pressed',String(item===button))
    const row=button.closest('article').dataset
    byId('focus').textContent=[row.host,row.device,row.sample,row.time].join(' / ')
    byId('temp').textContent=row.temp+' °C'
    byId('vram').textContent=row.ram+' GB'
    const values=row.load.split(',').map(Number)
    byId('range').textContent='10:26 – '+row.time+'　·　每分鐘取樣'
    byId('plot').replaceChildren(...values.map(n=>{
      const bar=document.createElement('span')
      bar.style.height=n+'%'
      return bar
    }))
    byId('trend').textContent='最低 '+Math.min(...values)+'%　 · 　最高 '+Math.max(...values)+'%　 · 　最新 '+values.at(-1)+'%'
    byId('clear').disabled=false
  }
}
byId('clear').onclick=()=>{
  byId('focus').textContent='尚未選取主機'
  byId('temp').textContent='—'
  byId('vram').textContent='—'
  byId('plot').replaceChildren()
  byId('range').textContent='從清單選一台，查看最近 10 分鐘。'
  byId('trend').textContent='每分鐘一筆，共十筆。'
  byId('clear').disabled=true
  current.setAttribute('aria-pressed','false')
  current.focus()
  current=null
}
