// Small, local primitives. Individual products own their data, layout and decisions.
(() => {
  'use strict'
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
  const icons = {
    back:'M19 12H5m6-6-6 6 6 6', next:'M5 12h14m-6-6 6 6-6 6', out:'M6 18 18 6M7 6h11v11',
    down:'m6 9 6 6 6-6', check:'m4 12 5 5L20 6', x:'m6 6 12 12M6 18 18 6', plus:'M12 4v16M4 12h16',
    grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
    sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l4 2',
    layers:'m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4',
    tune:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
    alert:'M12 8v5m0 3v.2M11 3.5 2 19q-.6 1 1 1h18q1.5 0 1-1L13 3.5q-1-1.6-2 0Z',
    reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6', download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    pulse:'M2 12h5l3-8 4 16 3-8h5', search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1 5 6 6',
    server:'M3 4h18v6H3zM3 14h18v6H3zM6 7h1m-1 10h1m4-10h7m-7 10h7',
    shield:'M12 2 4 5v7c0 4 3 7 8 10 5-3 8-6 8-10V5l-8-3Zm-4 9 3 3 5-5',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
    screen:'M3 4h18v13H3zM8 21h8m-4-4v4', phone:'M7 2h10v20H7zM11 19h2',
    mail:'M3 5h18v14H3zM3 6l9 7 9-7', pin:'M19 10q0 4-7 12-7-8-7-12a7 7 0 0 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
    file:'M6 2h8l5 5v15H6zM14 2v6h5m-9 4h5m-5 4h5', play:'M7 4v16l13-8Z',
    eye:'M2 12Q12-3 22 12 12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
  }
  const icon = (name, size=18) => `<svg class="ico" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${icons[name]}"/></svg>`
  const action = (cmd, html, style='', attr='') =>
    `<button type="button" class="${style}" data-cmd="${esc(cmd)}" ${attr}>${html}</button>`
  const choice = (key, value, current, html, style='', attr='') =>
    `<button type="button" data-pick="${esc(key)}" data-value="${esc(JSON.stringify(value))}" class="${style}" aria-pressed="${value === current}" ${attr}>${html}</button>`
  const options = values => values.map((v,i)=> Array.isArray(v)?v:[i,v])
  const seg = (s, key, entries, label='', style='') =>
    `<div class="seg ${style}" role="group" aria-label="${esc(label||key)}">${options(entries).map(([value,name]) =>
      choice(key,value,s[key],esc(name))).join('')}</div>`
  const select = (s, key, title, list) =>
    `<label class="field"><span>${esc(title)}</span><select data-field="${key}">${options(list).map(([v,name]) =>
      `<option value="${esc(JSON.stringify(v))}"${s[key]===v?' selected':''}>${esc(name)}</option>`).join('')}</select></label>`
  const num = (s,key,title,min,max,unit='',step=1) =>
    `<label class="field"><span>${esc(title)}</span><span class="unit"><input type="number" required data-field="${key}" min="${min}" max="${max}" step="${step}" value="${esc(s[key])}"><span>${esc(unit)}</span></span></label>`
  const range = (s,key,title,min,max,unit='',step=1) =>
    `<label class="field scale"><span>${esc(title)}<output data-for="${key}" data-unit="${esc(unit)}">${esc(s[key])}${esc(unit)}</output></span><input type="range" data-field="${key}" min="${min}" max="${max}" step="${step}" value="${esc(s[key])}"></label>`
  const input = (s,key,title,max=80,attr='') =>
    `<label class="field"><span>${esc(title)}</span><input autocomplete="off" data-field="${key}" maxlength="${max}" value="${esc(s[key])}" ${attr}></label>`
  const area = (s,key,title,max=240,rows=3) =>
    `<label class="field"><span>${esc(title)}</span><textarea data-field="${key}" maxlength="${max}" rows="${rows}">${esc(s[key])}</textarea></label>`
  const tick = (s,key,title) =>
    `<label class="tick"><input type="checkbox" data-field="${key}"${s[key]?' checked':''}>${esc(title)}</label>`
  const pill = (text, tone='') => `<span class="pill ${tone}">${esc(text)}</span>`
  const fact = (name,value,sub='',tone='') =>
    `<div class="fact"><span>${esc(name)}</span><strong class="${tone}">${esc(value)}</strong>${sub?`<small>${esc(sub)}</small>`:''}</div>`
  const facts = (...items) => `<div class="facts">${items.map(v=>fact(...v)).join('')}</div>`
  const clamp = (n,low,high) => Math.min(high,Math.max(low,n))
  const meter = (percent,tone='') =>
    `<span aria-hidden="true" class="meter ${tone}"><i style="width:${clamp(percent,0,100)}%"></i></span>`
  const line = (items,style='') =>
    `<dl class="lines ${style}">${items.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`
  const live = (html,style='') => `<div data-live class="${style}">${html}</div>`
  const money = v => 'NT$ '+v.toLocaleString('en-US',{maximumFractionDigits:0})
  const pad = n => String(n).padStart(2,'0')
  const clock = mins => pad(Math.floor(mins/60))+':'+pad(Math.floor(mins%60))
  const table = (headers,rows,caption) =>
    `<div class="scroll" tabindex="0" role="region" aria-label="${esc(caption)}"><table><caption class="sr">${esc(caption)}</caption><thead><tr>${headers.map(v=>`<th scope="col">${esc(v)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((v,i)=>i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
  const svg = (width,height,title,markup,cls='') =>
    `<svg class="diagram ${cls}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}" xmlns="http://www.w3.org/2000/svg">${markup}</svg>`
  const panel = (title,html,top='',cls='') =>
    `<section class="panel ${cls}"><div class="row"><h2>${esc(title)}</h2>${top}</div>${html}</section>`
  const split = (left,right,style='') => `<div class="split ${style}"><div class="stack">${left}</div><div class="stack">${right}</div></div>`
  const sum = values => values.reduce((total,v)=>total+v,0)
  const round = (v,places=1)=>+v.toFixed(places)
  const toggle = (list,i)=>list.includes(i)?list.filter(v=>v!==i):[...list,i]
  const move = (list,idx,delta) => {
    if(idx>=0 && idx<list.length && idx+delta>=0 && idx+delta<list.length)
      list.splice(idx+delta,0,list.splice(idx,1)[0])
  }
  const feature = (kicker,heading,description='') =>
    `<div class="feature-heading"><small>${esc(kicker)}</small><h1 tabindex="-1">${esc(heading)}</h1>${description?`<p>${esc(description)}</p>`:''}</div>`
  const photo = (id,index,alt,style='') =>
    `<span role="img" aria-label="${esc(alt)}" class="crop crop-${index} ${style}" style="--picture:url('../${id}/plates.webp')"></span>`
  const cover = (id,alt) => `<img class="cover" src="../${id}/hero.webp" alt="${esc(alt)}">`
  const registry = Object.create(null)
  window.Studio = {registry,esc,icon,action,choice,seg,select,num,range,input,area,tick,pill,fact,
    facts,meter,line,live,feature,photo,cover,money,pad,clock,table,svg,panel,split,sum,round,toggle,move,clamp}
})()
