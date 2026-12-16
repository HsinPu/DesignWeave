import {join} from 'node:path'
import {randomInt} from 'node:crypto'
import {digest,ensure,fields,sha,text,json} from './spec-model.mjs'
import {fresh,readBytes,readJSON,writeNew} from './spec-io.mjs'
import {many,one,identity} from './redesign-core.mjs'
import {finding} from './qa-layout.mjs'

export const promptVersion='screen-2'
const key=(run,img)=>digest([promptVersion,run.receipt.id,img.id,img.sha]).slice(0,16)
function eligible(run){
  ensure(run.plan.data==='synthetic'&&!run.errors.length,'Only verified, de-identified evidence can be reviewed')
  const entries=run.records.filter(r=>r.point.checks.includes('VIS-01')&&r.images.some(i=>i.kind==='full')&&r.images.some(i=>i.kind==='detail')&&!r.gaps.length)
  ensure(entries.length,'No reviewable screenshots')
  return entries
}
function match(run,kind){
  return eligible(run).map(r=>{
    const image=r.images.find(i=>i.kind===kind)
    ensure(image&&r.images.every(i=>run.receipt.files[i.file]===i.sha),'Screenshot mismatch')
    return {r,image,id:key(run,image)}
  })
}
const intersects=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]
const original=(a,img)=>[a.rect[0]+img.offset[0],a.rect[1]+img.offset[1],...a.rect.slice(2)]
export function validateAnswers(run,input,first){
  const phase=first?'detail':'full'
  fields(input,'schemaVersion promptVersion reviewer kind model phase answers','review')
  ensure(input.schemaVersion===1&&input.promptVersion===promptVersion&&input.phase===phase,'Wrong review pass or prompt')
  identity(input.reviewer,'reviewer alias')
  one(input.kind,['human','model'],'review type')
  text(input.model,'review method or model version',120)
  if(first){
    validateAnswers(run,first)
    for(const k of ['reviewer','kind','model'])ensure(input[k]===first[k],'Review identity changed')
  }
  const expected=match(run,phase)
  many(input.answers,'responses',{key:a=>a.image,max:2000})
  ensure(input.answers.length===expected.length,'Incomplete visual review')
  for(const a of input.answers){
    fields(a,'image verdict choice rect clue impact confidence retest preference','observation')
    const entry=expected.find(e=>e.id===a.image)
    ensure(entry,'Unknown or stale screenshot')
    const {image,r}=entry
    one(a.verdict,['identified','ambiguous','absent','unknown'],'visual result')
    if(a.verdict==='identified')text(a.choice,'visible choice',160)
    else ensure(a.choice===undefined,'Do not guess an ambiguous choice')
    for(const k of ['clue','impact','retest'])text(a[k],k,500)
    if(a.preference!==undefined)text(a.preference,'preference',500)
    one(a.confidence,['high','medium','low'],'confidence')
    ensure(Array.isArray(a.rect)&&a.rect.length===4&&a.rect.every(Number.isInteger),'Invalid image coordinates')
    const [x,y,w,h]=a.rect
    ensure(x>=0&&y>=0&&w>0&&h>0&&x+w<=image.width&&y+h<=image.height,'Outside screenshot')
    const crop=r.images.find(i=>i.kind==='detail')
    if(!first){
      const [u,v]=crop.offset
      ensure(x+w/2>=u&&x+w/2<u+crop.width&&y+h/2>=v&&y+h/2<v+crop.height,'Observation misses the task area')
    }else{
      const prior=first.answers.find(a=>a.image===key(run,r.images.find(i=>i.kind==='full')))
      ensure(intersects(prior.rect,original(a,image)),'Detail is unrelated to the first observation')
    }
  }
  return input
}
export async function packet(run,out,first){
  if(first)validateAnswers(run,first)
  const phase=first?'detail':'full'
  const images=match(run,phase)
  const items=[],files={}
  for(const {image,r,id} of images){
    const task=run.plan.tasks.find(t=>t.id===r.point.case)
    const bytes=await readBytes(join(run.out,image.file),80*1024*1024)
    ensure(sha(bytes)===image.sha&&bytes.readUInt32BE(16)===image.width&&bytes.readUInt32BE(20)===image.height,'Invalid image bytes')
    files[id+'.png']=bytes
    items.push({image:id,width:image.width,height:image.height,role:task.role,device:r.point.size,
      goal:task.goal,question:task.review.question,...first?{guidance:task.review.guidance||'Confirm the observable cue and grouping.'}:{}})
  }
  for(let i=items.length-1;i>0;i--){
    const j=randomInt(i+1)
    ;[items[i],items[j]]=[items[j],items[i]]
  }
  const brief={schemaVersion:1,promptVersion,phase,items}
  const root=await fresh(out)
  await writeNew(root,{...files,'brief.json':json(brief)})
  return brief
}
export async function readReviews(run,path){
  const reviews=await readJSON(path,8*1024*1024)
  many(reviews,'review pairs',{max:20,key:p=>p.first.reviewer})
  for(const pair of reviews){
    fields(pair,'first detail','review pair')
    validateAnswers(run,pair.detail,pair.first)
  }
  return reviews
}
export function visualRows(run,pairs=[]){
  const rows=[]
  for(const pair of pairs)validateAnswers(run,pair.detail,pair.first)
  for(const r of run.records.filter(r=>r.point.checks.includes('VIS-01'))){
    const task=run.plan.tasks.find(t=>t.id===r.point.case)
    const {expected,selector}=task.review
    const votes=[]
    for(const pair of pairs){
      const [a,b]=['full','detail'].map((k,i)=>{
        const img=r.images.find(x=>x.kind===k)
        return img&&[pair.first,pair.detail][i].answers.find(x=>x.image===key(run,img))
      })
      if(!a||!b)continue
      const choice=x=>x.choice?.normalize('NFKC').toLowerCase()
      const unresolved=a.confidence==='low'||b.confidence==='low'||a.verdict==='unknown'||a.verdict!==b.verdict||choice(a)!==choice(b)
      const result=unresolved?'unverified':a.verdict==='identified'&&choice(a)===expected.normalize('NFKC').toLowerCase()?'passed':'failed'
      const {reviewer,kind,model}=pair.first
      votes.push({reviewer,kind,model,result,first:a,detail:b})
    }
    // Two wrong but different choices do not independently confirm one another.
    const consensus=new Set(votes.map(v=>JSON.stringify([v.result,v.first.verdict,
      v.first.choice?.normalize('NFKC').toLowerCase()])))
    const verdict=consensus.size===1?votes[0].result:'unverified'
    const status=verdict==='failed'&&!votes.some(v=>v.kind==='human')&&votes.length<2?'unverified':verdict
    const why=!votes.length?'visual-review-required':consensus.size>1?'review-disagreement':
      verdict!==status?'independent-confirmation-required':'visual-task'
    rows.push({point:r.point.id,...finding('VIS-01',status,why,{target:selector,rect:votes[0]?.first.rect},votes,expected)})
  }
  return rows
}
