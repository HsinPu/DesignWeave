// Synthetic, anonymized, paired visual identification tasks. No test inputs in the skill.
import {mkdir,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {starter} from '../../skills/designweave/scripts/qa-plan.mjs'
import {measure} from '../../skills/designweave/scripts/qa-run.mjs'
import {packet} from '../../skills/designweave/scripts/qa-review.mjs'
import {json} from '../../skills/designweave/scripts/spec-model.mjs'

const pilot=[
  ['corporate','Regional advisors','Contact','office',['Osaka','Kaohsiung','Hsinchu'],1,'#19644b'],
  ['saas','Design spaces','Resume','team',['Lunar','Harbor','Aspen'],2,'#5843b4'],
  ['admin','Order queue','Inspect','order',['A-317','A-371','A-713'],0,'#3055ac'],
  ['monitoring','Service alerts','Assign','database',['eu-09','eu-90','eu-99'],2,'#a74715'],
  ['editor','Track mixer','Solo','track',['Boom 3','Boom 8','Boom 2'],1,'#603da7'],
  ['broadcast','Program sources','Preview','camera',['North','South','West'],0,'#ad284e'],
  ['login','Your accounts','Continue','account',['Ken R.','Ken M.','Ken J.'],1,'#134d6c'],
  ['commerce','Delivery options','Select','delivery day',['Fri 23','Sat 24','Sun 25'],2,'#284d24']
]
const place=['top','middle','bottom']
const reserve=[
  ['corporate','Workshop registration','Register','venue',['Glen Hall','River House','Pearl Room'],2,'#7f282c'],
  ['saas','Release branches','Compare','branch',['stable-v5','beta-v5','stable-v6'],0,'#0f665d'],
  ['admin','Ticket triage','Review','request',['TK 610','TK 106','TK 160'],1,'#2b5174'],
  ['monitoring','Repair queue','Inspect','node',['edge 501','edge 105','edge 510'],0,'#7d3b17'],
  ['editor','Transcript markers','Jump to','cue',['01:20:15','01:02:15','01:20:51'],2,'#653295'],
  ['broadcast','Audio return','Listen','feed',['Desk C','Desk D','Desk G'],1,'#88244a'],
  ['login','Sign in with a saved profile','Sign in','profile',['Jo Lin','Jo Li','Jo Lu'],0,'#245080'],
  ['commerce','Pickup points','Choose','location',['Hill Pier','Hill Park','Hill Road'],1,'#255940']
]
export function visionSet(cases=reserve){
  const data=[]
  for(const [profile,title,action,noun,labels,index,accent] of cases)for(const broken of [false,true]){
    const n=cases.findIndex(c=>c[0]===profile),dark=(cases===pilot?[3,4,5]:[1,3,4,5]).includes(n)
    const id='task-'+(data.length+1),file=id+'.html'
    const rows=labels.map((label,i)=>{
      const value=broken?(n%2?i===index?noun:label:i===(index+1)%3?labels[index]:label):label
      return `<article><span>${noun}</span><strong>${value}</strong><button>${action}</button></article>`
    }).join('')
    const html=`<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title><style>
      *{box-sizing:border-box}body{margin:0;background:${dark?'#10161e':'#f1f4f7'};color:${dark?'white':'#192234'};font:16px Arial}
      main{margin:30px auto;width:560px}header{display:flex;align-items:center;justify-content:space-between}
      h1{margin:0 0 20px;font-size:28px}small{font:12px monospace;letter-spacing:.12em}
      section{border-top:4px solid ${accent};background:${dark?'#202b37':'white'};border-radius:${[0,12,5][n%3]}px}
      article{display:grid;grid-template-columns:140px 1fr 124px;align-items:center;padding:17px 24px;gap:10px}
      article+article{border-top:1px solid ${dark?'#526072':'#d8dfe8'}}
      strong{font-size:21px}span{font-size:13px;text-transform:uppercase;letter-spacing:.08em}
      button{font:600 16px Arial;height:44px;color:white;background:${accent};border:1px solid ${dark?'white':accent};border-radius:${[22,8,4][n%3]}px}
      ${cases===pilot?'':[
        'article{background:#fff8ee}strong{font-family:Georgia}section{border-top:0;border-left:5px solid #7f282c}',
        'article{grid-template-columns:90px 1fr 120px}strong{font-family:monospace}section{background:#16352f}',
        'section{background:transparent;border:none}article{background:white;margin-bottom:6px;border-radius:8px}',
        'span{color:#ffbe82}article{border-left:4px solid #ffad6b}strong{font-family:monospace}',
        'article{background:#261f3a}strong{font:600 21px monospace}span{color:#d9c4ff}',
        'section{border-top:0}article{background:#38233a}button{border-radius:22px}',
        'h1{font-size:23px}article{border-radius:8px}button{border-radius:5px}section{border-top:0}',
        'section{border:1px solid #79a56b}article{background:#f9fff5}button{border-radius:22px}'
      ][n]}
      </style><main><header><h1>${title}</h1><small>03 ITEMS</small></header><section>${rows}</section></main></html>`
    const c={id,path:file,see:['section'],steps:[['count','button',3]]}
    const goal=action+' the '+noun+' '+labels[index]+'.'
    const t={id,role:'operator',seed:'sample',goal,review:{selector:'section',expected:place[index],
      question:'Which row allows this action? Use top, middle or bottom if uniquely identifiable. Otherwise indicate why you cannot tell.',
      guidance:'Check which visible item belongs to the action. A label must identify the requested item uniquely.'}}
    data.push({c,t,html,profile,broken})
  }
  return data
}
export async function generate(dir,names){
  const data=visionSet(),root=join(dir,'source'),out=join(dir,'observed')
  await mkdir(root,{recursive:true})
  const check={files:data.map(x=>x.c.path),cases:data.map(x=>x.c),sizes:[[640,380]]}
  const plan={...starter(check),profiles:[...new Set(data.map(x=>x.profile))],roles:['operator'],data:'synthetic',tasks:data.map(x=>x.t)}
  for(const v of data)await writeFile(join(root,v.c.path),v.html,{flag:'wx'})
  const run=await measure(plan,{out,root,driverRoot:process.cwd()})
  for(const name of names)await packet(run,join(dir,name,'full'))
  await writeFile(join(dir,'index.json'),json({id:run.receipt.id,browser:run.inputs.browser}),{flag:'wx'})
  console.log(run.receipt.id,run.inputs.screens,run.inputs.coverage.missing,run.records.filter(r=>r.gaps.length).map(r=>r.gaps))
}
export const pilotSet=()=>visionSet(pilot)
if(import.meta.url===pathToFileURL(resolve(process.argv[1]||'.')).href)await generate(resolve(process.argv[2]),process.argv.slice(3))
