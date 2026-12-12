import {readFile} from 'node:fs/promises'
import {object} from '../model.mjs'
import {fields,behavior,limit,timeout} from './prompt.mjs'
import {conditions} from './criteria.mjs'

const objectLike=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const clean=s=>s.normalize('NFKC').replace(/[^\p{L}\d]/gu,'')
const colors=['ink','paper','accent']
const lengths={title:[2,18],lead:[12,50],cta:[2,10],hint:[6,35]}
function luminance(s){
  const [r,g,b]=s.slice(1).match(/../g).map(p=>parseInt(p,16)/255).map(v=>
    v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  return .2126*r+.7152*g+.0722*b
}
function contrast(a,b){
  const [l,h]=[a,b].map(luminance).sort((a,b)=>a-b)
  return (h+.05)/(l+.05)
}

const {entries}=JSON.parse(await readFile(new URL('../../skills/designweave/assets/cases.json',import.meta.url),'utf8'))
const fingerprints=new Set()
for(const {id,title} of entries){
  fingerprints.add(clean(title.split('・')[0]))
  const html=await readFile(new URL('../../examples/'+id+'/index.html',import.meta.url),'utf8')
  const lines=html.replace(/<[^>]+>/g,'\n').split('\n').map(clean)
  for(const line of lines)for(let i=0;i+12<=line.length;i++)fingerprints.add(line.slice(i,i+12))
}
export function assess(task,receipt){
  const errors=[],flags=[],conflicts=[],uses=[],warnings=[]
  const report={errors,flags,conflicts,uses,warnings}
  if(receipt.failure||receipt.ms>timeout||receipt.completion>limit)errors.push('budget')
  let design
  try{design=object(receipt.output)}catch{errors.push('invalid-json');return report}
  const valid=(obj,rules)=>objectLike(obj)&&Object.entries(rules).every(([k,choices])=>choices.includes(obj[k]))
  if(!valid(design,fields)||!valid(design.flow,behavior[task.family])||
     !colors.every(k=>typeof design[k]==='string'&&/^#[a-f0-9]{6}$/i.test(design[k]))||
     !Object.keys(lengths).every(k=>typeof design[k]==='string'&&design[k].trim().length>0&&design[k].length<=140)){
    errors.push('invalid-component')
    return report
  }
  const {accent,ink,paper}=design
  if(contrast(ink,paper)<4.5||contrast(ink,'#ffffff')<4.5)errors.push('text-contrast')
  if(contrast(accent,'#ffffff')<4.5||contrast(accent,paper)<4.5)errors.push('accent-contrast')
  for(const [k,[min,max]] of Object.entries(lengths)){
    const value=design[k].trim()
    if([...value].length<min||[...value].length>max)errors.push('length-'+k)
    if(!/[\p{Script=Han}]/u.test(value))errors.push('language-'+k)
    if([...fingerprints].some(s=>s.length>=3&&clean(value).includes(s)))flags.push('copy-'+k)
  }
  if(task.accent&&accent.toLowerCase()!==task.accent.toLowerCase())conflicts.push('accent')
  for(const [key,wanted] of Object.entries(conditions[task.id])){
    const value=Object.hasOwn(fields,key)?design[key]:design.flow[key]
    if(value!==wanted)conflicts.push(key)
  }
  if(!Array.isArray(design.use)||typeof design.note!=='string'||!design.note.trim()){
    warnings.push('no-adoption-note')
  }else{
    const available=new Set(receipt.read.sources.flatMap(entry=>entry.states.map(s=>entry.id+'/'+s)))
    for(const entry of design.use){
      if(!available.has(entry))warnings.push('unknown-reference')
      else if(!uses.includes(entry))uses.push(entry)
    }
    if([...design.note].length>180)warnings.push('long-adoption-note')
  }
  // Nothing else in a response reaches the browser, including notes, arbitrary keys or markup.
  const pick=(obj,keys)=>Object.fromEntries(keys.map(k=>[k,obj[k]]))
  const spec={...pick(design,[...Object.keys(fields),...colors,...Object.keys(lengths)]),
    flow:pick(design.flow,Object.keys(behavior[task.family]))}
  return {...report,spec}
}
