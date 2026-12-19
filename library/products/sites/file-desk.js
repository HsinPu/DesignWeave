const logbook=[],occupied=new Set()
const originalNames=files.map(r=>r[2])
function sync(s){
  for(const [i,[id,,name]] of files.entries())base.files[i]=name
  if(s&&selected.size)files.forEach(([id],i)=>s['file'+i]=selected.has(id))
}
const selectedIds=s=>files.flatMap(([id],i)=>s['file'+i]?[id]:[])
const filename=id=>files.find(r=>r[0]===id)
const view=()=>`<div class="stack"><h2>檔案版本</h2>
  ${links(records(),(r,i)=>'N-'+pad(i+1)+' · '+r.label)}
  ${logbook.map((r,j)=>`<article>${msg(r.id+' ／ '+labels[filename(r.id)[1]],r.from+' → '+r.to)}
    <p>${esc(r.restored?'還原到 '+r.restored:r.message||'')}</p>
    ${!r.restored&&filename(r.id)[2]===r.to&&!bin.has(r.id)?`<div class="actions">${button('restore:'+j,'只還原這件')+button('conflict:'+j,'模擬原檔名被占用')}</div>`:''}</article>`).join('')}
    ${occupied.size?msg('其他人已建立的檔案',[...occupied].join('、')):''}</div>`
function restore(i){
  const r=logbook[i],file=filename(r.id)
  if(!file||r.restored||file[2]!==r.to||bin.has(r.id))return
  let next=r.from,n=1
  const conflict=key=>occupied.has(key)||files.some(row=>row[0]!==r.id&&row[2].toLowerCase()===key.toLowerCase())
  while(conflict(next))next=r.from.replace(/(\.[^.]+)$/,` (復原 ${n++})$1`)
  file[2]=r.restored=next
  render();browse('stars');sync()
}
place('stars','versions',view,{restore,conflict(i){
  const v=logbook[i]
  occupied.add(v.from);v.message='已占用。還原時會另加尾碼並保留兩件檔案。'
}},{label:'逐件還原'})
place('preview','identity',()=>!filename(opened)?'<p>沒有可預覽檔案。</p>':msg('固定編號 '+opened,filename(opened)[2])+'<p>從星號清單查看改名與還原紀錄。</p>')
Object.assign(p,{
  enter:sync,commit:'套用命名',
  issue(s){
    if(selectedIds(s).some(id=>bin.has(id)))return ['已選素材在回收區。','取消選取已刪除項',v=>files.forEach(([id],i)=>{if(bin.has(id))v['file'+i]=false})]
    if(base.targets(s).some(([,n])=>occupied.has(n)))return ['其他人已建立同名檔案。','改起始號碼',{start:Math.min(994,s.start+1)}]
    return base.issue(s)
  },
  reviewIssue(s){return this.issue(s)},
  draw:s=>base.draw(s)+panel('固定識別碼',line(files.map(([id,group,name])=>[id+' ／ '+labels[group],name+(bin.has(id)?' · 回收區':'')]))),
  apply(r){
    const ids=selectedIds(r)
    r.changes=base.targets(r).map(([from,to],i)=>({from,to,id:ids[i]}))
    r.info=base.summary(r)
    for(const item of r.changes){
      if(item.from!==item.to){filename(item.id)[2]=item.to;logbook.push({...item})}
    }
    sync();render()
  },
  summary:s=>s.info||base.summary(s),receipt:s=>line(s.changes.map(x=>[x.id,x.from+' → '+x.to])),
  reopen(s){delete s.changes;delete s.info;s.start=Math.min(994,s.start+selectedIds(s).length);sync()},
  after:()=>jump('stars','查看星號及還原'),
  export:s=>({renames:s.changes}),
  reset(){logbook.length=0;occupied.clear();files.forEach((v,i)=>v[2]=originalNames[i]);sync();render()}
})
