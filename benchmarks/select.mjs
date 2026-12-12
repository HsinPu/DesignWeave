import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { complete, model, object } from './model.mjs'
import { hash } from './ledger.mjs'
const skill = await readFile('skills/designweave/SKILL.md','utf8')
const prompts = JSON.parse(await readFile('benchmarks/prompts.json','utf8'))
const results = []
for (const [expected, prompt] of prompts) {
  const reply = await complete([
    {role:'system',content:'你是 Skill 路由器。只看下列描述，決定是否使用此 Skill。僅回傳 JSON {"mode":"fix|create|audit|system|none"} 選一項，system 指整理設計規則，none 指不適用。\n'+skill.split('---')[1]},
    {role:'user',content:prompt}
  ],{limit:160})
  let mode
  try { mode=object(reply.output).mode } catch {}
  if (!['fix','create','system','audit','none'].includes(mode)) mode='unknown'
  results.push({prompt,expected,mode,tokens:reply.tokens})
  console.log(expected,mode)
}
const result={model,kind:'description-only, not native host activation',skill:hash(skill),results}
await mkdir('.artifacts',{recursive:true})
await writeFile('.artifacts/selection.json',JSON.stringify(result,null,2)+'\n')
