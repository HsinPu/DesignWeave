import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export const catalog=JSON.parse(readFileSync(new URL('../assets/catalog.json',import.meta.url),'utf8'))
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim()
const word=c=>!!c && /[A-Za-z0-9_]/.test(c)
function contains(text,term) {
  let index=text.indexOf(term)
  while(index!==-1) {
    if(!(word(term.at(0))&&word(text[index-1])) && !(word(term.at(-1))&&word(text[index+term.length]))) return true
    index=text.indexOf(term,index+1)
  }
  return false
}

export function terms(entry,aliases=true) {
  return [...new Set([...entry.keywords,...(aliases?entry.aliases:[])].map(normalize))]
}

export function candidates(query,{aliases=true,projectRule=false}={}) {
  if(typeof query!=='string' || !normalize(query) || [...query].length>160)
    throw Error('Provide a query of 1–160 characters')
  if(projectRule) return []
  const text=normalize(query)
  return catalog.map(entry=>{
    const matched=terms(entry,aliases).filter(term=>contains(text,term))
    // Longer expressions such as "查詢失敗" must not score twice for one concept.
    return {entry,hits:matched.filter(t=>!matched.some(o=>o!==t&&o.includes(t)))}
  }).filter(row=>row.hits.length)
}

export function outcome(rows,projectRule=false) {
  const results=rows.slice(0,3).map(({entry,hits})=>{
    const {keywords,aliases,...info}=entry
    return {...info,hits}
  })
  return {status:projectRule?'project-rule':results.length?'matched':'no-match',results}
}

export function search(query,options={}) {
  const rows=candidates(query,options)
  rows.sort((a,b)=>b.hits.length-a.hits.length)
  return outcome(rows,options.projectRule)
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const [query,flag,...rest]=process.argv.slice(2)
    if(rest.length || (flag!==undefined && flag!=='--project-rule')) throw Error('Usage: node search.mjs "query" [--project-rule]')
    const result=search(query,{projectRule:!!flag})
    console.log(JSON.stringify(result,null,2))
  } catch(e) {console.error(e.message);process.exitCode=2}
}
