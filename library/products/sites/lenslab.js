// L series. One optical specification drives comparison, mounting and the sample request.
const mount=[[22,26,16,'M20'],[32,34,12.8,'M25'],[46,40,16,'M30']]
const span=(s,i=s.lens)=>round(s.dist*s.sensor/data[i][2])
const reason=(s,i=s.lens)=>s.sensor>mount[i][2]?'感測器超出像圈':s.depth<mount[i][0]?'機構空間不足':span(s,i)<s.target?'視野不足':'符合條件'
const spec=s=>[['安裝深度上限',s.depth+' mm'],['目標寬度',s.target+' mm'],['試算結果',reason(s)]]
const model=s=>data[s.lens][0]
function sample(s,i){
  const width=span(s,i), scale=240/Math.max(1,width)
  return svg(240,140,`${data[i][0]} 桌面取像範圍 ${width} mm`,
    `<rect width="240" height="140" fill="#0e2540"/><g transform="translate(120,70) scale(${scale})">
      <rect x="-640" y="-350" width="1280" height="700" fill="#44687c"/>
      <path fill="#638c91" d="M-640 0H640M-640 200H640M-640-200H640" stroke="#94bdbb" stroke-width="3"/>
      <g transform="rotate(-8)"><rect x="-155" y="-105" width="310" height="210" rx="6" fill="#e7e8de"/>
      <path d="M0 -105V105M-128 -67h100m-100 23h90m-90 23h100m-100 23h87m-87 23h100M25 0h100m-100 23h80" stroke="#566676" stroke-width="6"/></g>
      <circle cx="213" cy="-68" r="44" fill="#e2be88"/><circle cx="213" cy="-68" r="34" fill="#774a29"/>
      <rect x="-240" y="-60" rx="5" width="12" height="172" fill="#ff9c36"/>
      <path d="M-${s.target/2} -600v1200M${s.target/2} -600v1200" stroke="#ffc355" stroke-width="${2/scale}" stroke-dasharray="${5/scale}"/></g>
      <path d="M110 70h20m-10 -10v20" stroke="#082839" stroke-width="2"/>`)
}
function mechanical(s){
  const [l,d,,thread]=mount[s.lens],w=l*4
  return svg(420,194,`${model(s)} 鏡身長 ${l}，外徑 ${d} 毫米`,
    `<g stroke="currentColor" fill="none"><path d="M14 102H406" stroke-dasharray="10 3 2 3" opacity=".5"/>
    <rect x="68" y="${102-d*1.6}" height="${d*3.2}" width="${w}" rx="4"/>
    <path d="M${68+w} 72h22v60h-22M68 24v-8m0 4h${w}m0 4v-8M46 ${102-d*1.6}v${d*3.2}"/>
    ${Array.from({length:8},(_,i)=>`<path d="M${75+i*5} ${102-d*1.6}v${d*3.2}"/>`).join('')}
    </g><g fill="currentColor" font-size="14"><text x="5" y="91">Ø ${d}</text><text x="${70+w/2}" y="14">${l} mm</text>
    <text x="295" y="88">${thread} · ${model(s)}</text><text x="295" y="124">${data[s.lens][2]} mm</text></g>`)
}
const blocks=[]
function sync(s){
  $('#count').value=s.amount
  choose(s.lens)
  for(const block of blocks)block.refresh()
}
function handoff(){
  const s=draft()
  s.amount=+$('#count').value
  s.lens=+$('#sku').value
  sync(s);ctx.refresh()
}
const compare=s=>`<div class="stack"><h2>同景取像　/　${s.dist} mm</h2>
  <p>固定工作距離與 ${s.sensor} mm 感測器。橙線為目標兩側，超出取景框時會被裁去。下圖為幾何模擬。</p>
  <div class="grid">${data.map(([m],i)=>`<article>${sample(s,i)}<h3>${m}　·　${span(s,i)} mm</h3>
  <p>${reason(s,i)}</p>${button('take:'+i,i===s.lens?'已選用 '+m:'比較 '+m)}</article>`).join('')}</div>
  ${jump('workbench','調整目標、感測器和安裝限制')}</div>`
Object.assign(p,{
  initial:{...base.initial,depth:55},
  ready(s){
    $('#count').innerHTML=Array.from({length:10},(_,i)=>`<option>${i+1}</option>`).join('')
    for(const id of ['#count','#sku'])$(id).addEventListener('change',handoff)
    document.addEventListener('click',e=>{if(e.target.closest('[data-id]'))handoff()})
    blocks.push(port('#spec','framing',()=>compare(draft()),{take(i){draft().lens=+i;sync(draft());ctx.refresh()}},{after:true,label:'比較三款取景範圍'}))
    blocks.push(port('#table','drawing',()=>{
      const s=draft()
      return `<div class="grid"><figure>${mechanical(s)}<figcaption>安裝包絡示意　/　尺寸單位 mm</figcaption></figure>
        <div>${fields(spec(s))}${jump('workbench','重新試算')}</div></div>
        <h2>機構及感測器相容表</h2><div class="scroll" tabindex="0"><table><thead><tr><th>型號</th><th>接口</th><th>深度</th><th>外徑</th><th>8.8</th><th>12.8</th><th>16</th><th>視野</th></tr></thead><tbody>
        ${mount.map(([l,d,limit,thread],i)=>`<tr><th>${data[i][0]}</th><td>${thread}</td><td>${l}</td><td>${d}</td>${[8.8,12.8,16].map(w=>`<td>${w<=limit?'可':'超出'}</td>`).join('')}<td>${span(s,i)} mm</td></tr>`).join('')}</tbody></table></div>
        <small>感測器相容性按寬度估算。所有規格供示範使用。</small>`
    },{},{after:true,label:'安裝與相容性'}))
    blocks.push(port('#note','sample',()=>{
      const s=draft()
      return `<div class="grid">${sample(s,s.lens)}${fields([...base.summary(s),...spec(s)])}</div>${jump('workbench','回到選型條件')}`
    },{},{after:true,label:'索樣前核對'}))
    sync(s)
  },
  draw:s=>base.draw(s)+panel('可用鏡身空間',num(s,'depth','安裝深度上限',22,90,'mm')+live(mechanical(s)+fields(spec(s)),'mount')),
  issue(s){
    if(s.sensor>mount[s.lens][2]||s.depth<mount[s.lens][0])
      return [model(s)+' '+reason(s)+'。維持物距和目標，改用短鏡身。','換用 L-08',{lens:0},'lens']
    return base.issue(s)
  },
  summary:s=>[...base.summary(s),...spec(s)],
  visit:sync,change(s,k){if(k==='lens')sync(s)},saved:sync,reopen:sync,
  export:s=>({model:model(s),sensorMm:s.sensor,depthMm:s.depth,targetMm:s.target,spanMm:span(s),amount:s.amount}),
  after:()=>action('request','帶入索樣表'),
  click(s,cmd){if(cmd==='request'){Object.assign(s,records()[ctx.current()]);sync(s);location.hash='sample';return false}}
})
