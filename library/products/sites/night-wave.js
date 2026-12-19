const {timeline,setLength,timecode,fadeLimit}=base
const order=a=>a.map(i=>tracks[i].title).join(' → ')
function pauseOriginal(){sequencing=false;stop();display()}
const sequence=s=>[...s.queue.map((i,k)=>[pad(k+1),tracks[i].title+' · '+s['length'+i]+' 秒']),
  ['交疊',s.fade+' 秒 × 2'],['編輯總長',timecode(setLength(s))]]
const queueNow=place('queue','mix',()=>{
  const orderNow=[...new Set([...queue,...likes,...draft().queue])]
  return `<div class="stack">${msg('編一張三曲 EP','依現有佇列、收藏與剩餘曲目排序。這裡仍可依序播放原曲。')}
    ${fields([['將使用',order(orderNow)],['我的收藏',order([...likes])||'尚未收藏']])}${button('mix','帶入轉場編輯')}
    ${records().map((r,i)=>`<article><h3>${esc(r.name)}</h3>${fields(sequence(r))}
      <div class="actions">${button('load:'+i,'還原混音')}${button('native:'+i,'依此曲序排入原曲')}${button('record:'+i,'匯出')}</div></article>`).join('')}</div>`
},{
  mix(){pauseOriginal();open({queue:[...new Set([...queue,...likes,...draft().queue])],listen:0})},
  load(i){pauseOriginal();open(records()[i])},
  native(i){pauseOriginal();queue.splice(0,queue.length,...records()[i].queue);drawQueue()}
},{where:'#left',after:true,label:'EP 排列'})
place('studio','diary',()=>links(records(),r=>r.name+' · '+order(r.queue))+'<p>'+jump('queue','依收藏順序排歌')+'</p>')
Object.assign(p,{
  ready(){new MutationObserver(queueNow).observe($('#playlist'),{childList:true})},
  enter(){if(location.hash.startsWith('#workbench'))pauseOriginal()},
  draw:s=>base.draw(s)+panel('轉場試播範圍',live(line([['起迄',order(s.queue.slice(s.listen,s.listen+2))],
    ['本次上限',fadeLimit(s)+' 秒'],['自第',s.fade>fadeLimit(s)?'請先縮短交疊':timecode(timeline(s)[s.listen+1].start)+' 開始交接']]))),
  export:s=>({...base.export(s),overlap:s.fade,duration:setLength(s),title:s.name,preview:s.listen}),
  after:()=>jump('queue','回到佇列及混音')
})
