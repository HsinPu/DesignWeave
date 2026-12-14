'use strict'
const $ = selector => document.querySelector(selector)
// Opening subscriptions, new accounts, upgrades from individual to team, cancellations.
let people=100,teams=20,period=12,month=11,tier=2
const price=[300,1200]
const data=Array.from({length:12},(_,i)=>{
  const start=[people,teams]
  const added=[9+i,2+i%3]
  const upgrades=1+i%2
  const lost=[3+i%4,i%3]
  people+=added[0]-lost[0]-upgrades
  teams+=added[1]-lost[1]+upgrades
  const values=[start,added,[-upgrades,upgrades],lost,[people,teams]]
  return values.map(v=>[v[0]*300,v[1]*1200,v[0]*300+v[1]*1200])
})
const money=n=>'NT$ '+n.toLocaleString('en-US')
const types=['個人','團隊','全部']
function render(){
  const max=Math.max(...data.map(x=>x[4][2]))
  $('#metric').textContent=money(data[11][4][2])
  $('#bars').innerHTML=data.map((d,i)=>i<12-period?'':`<a href="#movement" data-i="${i}" class="${month===i?'chosen':''}" aria-label="${i+1} 月 ${money(d[4][2])}" style="height:${100*d[4][2]/max}%"><span>${i+1}</span></a>`).join('')
  for(const b of $('#period').children)b.setAttribute('aria-pressed',+b.dataset.months===period)
  $('#tier').value=tier
  $('#table').innerHTML=data.map((d,i)=>`<a class="line" href="#movement" data-i="${i}">${i+1} 月　/　${types[tier]}<b>${money(d[4][tier])} ↗</b></a>`).join('')
  $('#month').value=month
  $('#heading').textContent=(month+1)+' 月 · '+types[tier]
  $('#rows').innerHTML=['期初','新增','升級淨變化','取消'].map((s,j)=>`<div class="line">${s}<b>${money(data[month][j][tier]*(j===3?-1:1)||0)}</b></div>`).join('')
  $('#result').textContent='期末 '+money(data[month][4][tier])
  $('#split').innerHTML=price.map((p,i)=>{
    const n=data[month][4][i]
    return `<article><h3>${month+1} 月　／　${types[i]}</h3><p>${n/p} 帳戶 × ${money(p)}</p><h2>${money(n)}</h2></article>`
  }).join('')
}
$('#month').innerHTML=data.map((d,i)=>`<option value="${i}">${i+1} 月</option>`).join('')
$('#month').onchange=e=>{month=+e.target.value;render()}
$('#tier').onchange=e=>{tier=+e.target.value;render()}
$('#period').onclick=e=>{if(e.target.matches('button')){period=+e.target.dataset.months;render()}}
document.addEventListener('click',e=>{
  const link=e.target.closest('a')
  if(!link||link.hash!=='#movement')return
  if(link.hasAttribute('data-i'))month=+link.dataset.i
  if(link.closest('.dashboard')){
    tier=2
    if(!link.hasAttribute('data-i'))month=11
  }
})
document.addEventListener('siteview',render)
