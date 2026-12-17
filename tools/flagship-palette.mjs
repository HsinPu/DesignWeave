// Derive compact, contrast-checked workspace roles from the original portable catalog.
import assert from 'node:assert/strict'
import {portableIndex} from '../skills/designweave/scripts/colors.mjs'
import {contrast,rgb,canonical,modes} from '../skills/designweave/scripts/color-core.mjs'

export function mix(ink,paper,amount){
  const b=rgb(paper)
  return '#'+rgb(ink).map((x,i)=>Math.round(255*(x*amount+b[i]*(1-amount))).toString(16).padStart(2,'0')).join('').toUpperCase()
}
function adapt(values,theme){
  const toward=theme==='light'?'#000000':'#FFFFFF'
  const v=key=>values[key]
  const bg=v('surface.page'),panel=v('surface.panel')
  const soft=mix(bg,v('surface.raised'),.55),tint=mix(v('surface.selected'),panel,.54)
  const paper=[bg,panel,soft,tint]
  // Tint, badge and pill labels double as chart or action colors. Move lightness only when necessary.
  const readable=(key,min=4.5,extra=[])=>{
    for(let i=0;i<=100;i++){
      const fg=mix(toward,v(key),i/100)
      if([...paper,...extra,mix(fg,panel,.13)].every(b=>contrast(fg,b)>=min+.05))return fg
    }
    throw Error('Cannot adapt '+key)
  }
  const accent=readable('action.fill',4.5,[v('action.on-fill')])
  return {bg,panel,soft,tint,ink:readable('text.body'),muted:readable('text.muted'),line:v('border.subtle'),
    control:readable('border.control',3),accent,on:v('action.on-fill'),ok:readable('status.success.fg'),
    bad:readable('status.danger.fg'),warn:readable('status.warning.fg'),focus:readable('focus.outer',3),
    chart:readable('chart.cat.1'),chart2:readable('chart.cat.2'),cursor:readable('status.warning.mark')}
}
export function inspect(p,id){
  const papers=[p.bg,p.panel,p.soft,p.tint]
  assert.equal(Object.keys(p).length,17)
  assert.ok(Object.values(p).every(canonical),id)
  for(const role of ['ink','muted','accent','ok','bad','warn','chart','chart2','focus','cursor','control']){
    const min=['focus','control'].includes(role)?3:4.5
    for(const surface of [...papers,mix(p[role],p.panel,.13)])assert.ok(contrast(p[role],surface)>=min,id+' '+role)
  }
  assert.ok(contrast(p.on,p.accent)>=4.5,id)
  if(id==='cut')for(const [role,n] of [['chart',.22],['chart2',.2]]){
    assert.ok(contrast(p.ink,mix(p[role],p.panel,n))>=4.5,role+' clip')
  }
}
export async function palettes(){
  const {entries,series,roles,revoked}=await portableIndex()
  const result={}
  for(const group of series)for(const entry of entries.filter(e=>e.series===group.id)){
    if(revoked.some(v=>v===entry.id||v.id===entry.id))continue
    const item={title:group.name+' · '+entry.name,series:group.id}
    for(const [i,theme] of modes.entries()){
      item[theme]=adapt(Object.fromEntries(roles.map((r,k)=>[r,entry.colors[i][k]])),theme)
      inspect(item[theme],'cut')
    }
    result[entry.id]=item
  }
  return result
}
export const paletteScript=data=>'window.WeavePalettes='+JSON.stringify(data)+'\n'
