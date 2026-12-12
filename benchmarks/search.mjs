import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {search,candidates,terms,outcome,catalog} from '../skills/designweave/scripts/search.mjs'

export const queries=JSON.parse(readFileSync(new URL('./fixtures/search.json',import.meta.url),'utf8'))
const index=new Map(catalog.map(entry=>[entry.id,terms(entry)]))
const df=new Map()
for(const list of index.values()) for(const term of list) df.set(term,(df.get(term)||0)+1)
const avgLength=[...index.values()].reduce((sum,list)=>sum+list.length,0)/index.size

// Binary keyword postings, k1=1.2, b=0.75. Same postings and candidate set as aliases.
function bm25(query,opts) {
  const rows=candidates(query,opts)
  for(const row of rows) {
    const dl=index.get(row.entry.id).length
    const weight=2.2/(1+1.2*(.25+.75*dl/avgLength))
    row.score=row.hits.reduce((sum,t)=>sum+weight*Math.log(1+(index.size-df.get(t)+.5)/(df.get(t)+.5)),0)
  }
  return outcome(rows.sort((a,b)=>b.score-a.score),opts.projectRule)
}
export const methods={direct:(q,o)=>search(q,{...o,aliases:false}),aliases:search,bm25}
export function measure(fn,group) {
  const examples=queries.filter(t=>t.group===group)
  const counts={positive:0,hit:0,miss:0,irrelevant:0,noResult:0,negative:0,correctAbstention:0,bytes:0}
  const details=[]
  for(const {query,accept,projectRule} of examples) {
    const value=fn(query,{projectRule})
    const ids=value.results.map(r=>r.id)
    const relevant=ids.filter(id=>accept.includes(id))
    if(accept.length && !projectRule) {
      counts.positive++
      counts[relevant.length?'hit':'miss']++
    } else {
      counts.negative++
      if(!ids.length) counts.correctAbstention++
    }
    if(!ids.length) counts.noResult++
    counts.irrelevant+=ids.length-relevant.length
    counts.bytes+=Buffer.byteLength(JSON.stringify(value,null,2),'utf8')
    details.push({query,ids,status:value.status})
  }
  return {counts,details}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const sha=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
  const result={version:'0.5.0',node:process.version,queryHash:sha(queries),catalogHash:sha(catalog),
    scope:'Internal labelled examples, including a separate reserve list. Authors know the prompts. Top 3, 160 characters. Times exclude startup and indexing. Bytes include JSON presentation.',methods:{}}
  for(const [name,fn] of Object.entries(methods)) {
    const timed=[]
    for(let run=0;run<31;run++){
      const t=performance.now()
      for(const {query,projectRule} of queries) fn(query,{projectRule})
      if(run) timed.push((performance.now()-t)/queries.length)
    }
    result.methods[name]={medianMs:Math.round(timed.sort((a,b)=>a-b)[15]*10000)/10000,
      development:measure(fn,'development'),reserve:measure(fn,'reserve')}
  }
  console.log(JSON.stringify(result,null,2))
}
