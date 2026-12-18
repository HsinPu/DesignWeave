// Literal native HTML only. Never collect IDs, labels, text, script bodies or
// arbitrary attribute values. No DOM, resource loading or project execution.
import {ensure,text} from './spec-model.mjs'

const roles=['alert','status','log','timer','marquee']
const settings=[['role',roles],['aria-live',['off','polite','assertive']],['aria-atomic',['true','false']]]
const raw=new Set(['script','style','title','textarea','noscript','xmp'])
const limit=64

function endOfTag(s,i){
  let quote=''
  for(;i<s.length;i++){
    const c=s[i]
    if(quote){
      if(c===quote)quote=''
    }else if(c==='>'||c==='<')return i
    else if(c==="'"||c==='"')quote=c
  }
  return s.length
}
function attrs(tag){
  const result=new Map()
  for(const [,name,a,b,c] of tag.matchAll(/\s+([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g)){
    const key=name.toLowerCase()
    if(!result.has(key))result.set(key,(a??b??c??'').toLowerCase())
  }
  return result
}

export function markupEvidence(body,name){
  if(!/\.html?$/i.test(name))return {}
  const html=body.replace(/\r\n?/g,'\n')
  const rows=[],dialogs=[]
  let line=1,offset=0,cursor=0,skip='',templates=0
  while(cursor<html.length){
    const start=html.indexOf('<',cursor)
    if(start<0)break
    cursor=start+1
    if(skip&&!html.startsWith('</',start))continue
    if(html.startsWith('<!--',start)){
      const stop=html.indexOf('-->',start+4)
      if(stop<0)break
      cursor=stop+3
      continue
    }
    const hit=html.slice(start,start+90).match(/^<(\/?)([A-Za-z][\w:-]{0,64})(?=[\s/>])/)
    if(!hit)continue
    const closing=!!hit[1],tag=hit[2].toLowerCase()
    if(skip&&tag!==skip)continue
    const end=endOfTag(html,start+hit[0].length)
    cursor=end+(html[end]==='>'?1:0)
    if(html[end]!=='>')continue
    if(raw.has(tag)){skip=closing?'':tag;continue}
    if(tag==='template'){templates=Math.max(0,templates+(closing?-1:1));continue}
    if(templates)continue
    if(closing){
      if(tag==='dialog')dialogs.pop()
      continue
    }
    if(end-start>8192)return {markup:rows,markupLimited:true}
    const a=attrs(html.slice(start+hit[0].length,end))
    if(!dialogs.length&&tag!=='dialog'&&!a.has('aria-live')&&!roles.includes(a.get('role')))continue
    for(;offset<start;offset++)if(html[offset]==='\n')line++
    if(tag==='dialog'){
      const item={kind:'dialog',line,choices:0}
      dialogs.push(item)
      rows.push(item)
    }
    if(dialogs.length&&(tag==='button'||tag==='input'&&['button','reset','submit'].includes(a.get('type'))))
      dialogs.at(-1).choices++
    const explicit=settings.filter(([key,allowed])=>allowed.includes(a.get(key)))
    if(explicit.some(([key])=>key!=='aria-atomic')){
      const tokens=explicit.map(([key])=>key+'="'+a.get(key)+'"')
      rows.push({kind:'announcement',line,tag:/^(?:div|span|p|output|section|aside|ul|ol|li|form|main)$/.test(tag)?tag:'element',tokens})
    }
    if(rows.length>limit)return {markup:rows.slice(0,limit),markupLimited:true}
  }
  return rows.length?{markup:rows}:{}
}

export function attachMarkup(scope,facts,rules,screens){
  const evidence=[]
  const entry=scope.entry?.split(/[?#]/)[0]
  for(const file of scope.files){
    if(!file.markup)continue
    const current=facts.filter(f=>f.type==='current'&&f.source===file.source)
    if(file.source!==entry&&!current.length)continue
    for(const row of file.markup){
      if(row.kind==='dialog'&&row.choices<2)continue
      const ids=current.filter(f=>f.line<=row.line&&(f.end??f.line)>=row.line).map(f=>f.id)
      const linked=rules.filter(r=>r.screen&&r.facts.some(id=>ids.includes(id)))
      const targets=new Set(linked.map(r=>r.screen))
      if(!targets.size)targets.add(screens.length===1?screens[0].id:null)
      for(const screen of targets){
        const ref={source:file.source,screen,...row,facts:ids}
        if(row.kind==='announcement'&&screen){
          const target=screens.find(s=>s.id===screen)
          ensure(target,'Unknown announcement screen')
          text(target.detail,screen+'.detail')
          const detail='HTML 靜態宣告 · '+row.tag+' · '+row.tokens.join(' ')+'（實際朗讀未測）'
          if(!target.detail.includes(detail)&&target.detail.length+detail.length+2<=4000)target.detail+='\n\n'+detail
          ref.declaration=detail
        }
        evidence.push(ref)
      }
    }
  }
  return evidence
}

// A native dialog with alternatives needs an opening move and independently
// documented paths out of that state. A single combined test proves neither.
function choices(job,doc,screen,used){
  const {trace}=job
  const current=new Set(job.bound.facts.filter(f=>f.type==='current').map(f=>f.id))
  const rules=new Set(doc.requirements.filter(r=>r.screen===screen).map(r=>r.id))
  const rows=[]
  for(const v of trace.views){
    const linked=trace.links.find(r=>r.check===v.check)
    const step=doc.flows.find(f=>f.id===v.flow)?.steps?.[v.step-1]
    if(!step||!linked?.facts.some(id=>current.has(id))||!rules.has(linked?.rule)||!step.requirements?.includes(linked.rule))continue
    const check=doc.acceptance.find(a=>a.id===v.check)
    if(check)rows.push({step,check})
  }
  for(const incoming of rows){
    const state=incoming.step.to
    if(used.has(state)||!/(?:dialog|modal|prompt|confirm|對話|確認|彈窗|彈出|選擇中)/i.test(state))continue
    const exits=rows.filter(r=>r.step.from===state&&r.step.to!==state&&r.check.id!==incoming.check.id)
    for(const a of exits)for(const b of exits){
      if(a.check.id===b.check.id||a.check.when===b.check.when||a.check.then===b.check.then||
        a.step.event===b.step.event||a.step.effect===b.step.effect)continue
      used.add(state)
      return [incoming.check.id,a.check.id,b.check.id]
    }
  }
  return []
}

export function interactionPaths(job,doc=job.doc){
  const result=[]
  const seen=new Map()
  for(const row of job.trace.markup||[]){
    const screen=doc.screens.find(s=>s.id===row.screen)
    const target=row.source+'#L'+row.line
    const rules=new Set(doc.requirements.filter(r=>r.screen===row.screen).map(r=>r.id))
    const linked=!!screen&&job.trace.links.some(l=>rules.has(l.rule)&&row.facts.some(f=>l.facts.includes(f)))
    let checks=[]
    if(row.kind==='dialog'){
      if(!seen.has(row.screen))seen.set(row.screen,new Set())
      if(linked)checks=choices(job,doc,row.screen,seen.get(row.screen))
    }
    result.push({row,target,screen,linked,checks})
  }
  return result
}

export function interactionChecks(job,doc,check){
  for(const {row,target,screen,linked,checks} of interactionPaths(job,doc)){
    if(row.kind==='announcement'){
      const retained=!!row.declaration&&screen?.detail.includes(row.declaration)
      check('announcements',linked&&retained,'announcement-evidence',target,
        'Link the declared announcement line to a current fact, screen, rule and check. Keep its literal status or live setting.',
        {screen:row.screen,declared:row.tokens,retained:!!retained},row.facts)
    }else{
      check('dialogs',checks.length===3,'dialog-branches',target,
        'Trace the native dialog to its screen. Use a distinct dialog state and checks for opening and two different choices, including cancellation where available.',
        {screen:row.screen,controls:row.choices,checks},row.facts)
    }
  }
}
