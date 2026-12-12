import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile,mkdtemp} from 'node:fs/promises'
import {join} from 'node:path'
import {update} from '../skills/designweave/scripts/design.mjs'

const rule={id:'toolbar',scope:'共用操作列',source:'使用者確認',rule:'標題可以換行',exceptions:'只在訂單頁顯示批次'}
async function path() {
  await mkdir('.artifacts',{recursive:true})
  return join(await mkdtemp('.artifacts/test-design-'),'DESIGN.md')
}
test('preserve manual bytes, comments and YAML, update one rule idempotently',async()=>{
  const file=await path()
  const before='\uFEFF---\r\nversion: alpha\r\nother: 42 # manual\r\ncolors:\r\n  ink: "#112233"\r\n  label: "{colors.ink}"\r\n---\r\n<!-- human -->\r\n# 品牌規則\r\n'
  await writeFile(file,before)
  const p=await update(file,rule)
  assert.equal(await readFile(file,'utf8'),before)
  assert.equal((await update(file,rule,p.token)).status,'updated')
  assert.equal((await update(file,rule)).status,'unchanged')
  const next={...rule,rule:'允許依內容換行'}
  const preview=await update(file,next)
  await assert.rejects(update(file,next,p.token))
  await update(file,next,preview.token)
  const after=await readFile(file,'utf8')
  assert.ok(after.startsWith(before))
  assert.ok(after.includes(next.rule)&&!after.includes(rule.rule))
  assert.equal(after.match(/<!-- designweave:/g).length,1)
  assert.doesNotMatch(after,/(?<!\r)\n/)
})
test('new document is opt-in, stale previews and hand-edited blocks are never overwritten',async()=>{
  const file=await path()
  const preview=await update(file,rule)
  await assert.rejects(readFile(file),{code:'ENOENT'})
  await writeFile(file,'# 自訂')
  await assert.rejects(update(file,rule,preview.token))
  assert.equal(await readFile(file,'utf8'),'# 自訂')
  await update(file,rule,(await update(file,rule)).token)
  const edited=(await readFile(file,'utf8')).replace(rule.rule,'人工編輯')
  await writeFile(file,edited)
  await assert.rejects(update(file,rule),/人工修改/)
  assert.equal(await readFile(file,'utf8'),edited)
})
test('ambiguous frontmatter, aliases, dangling refs, cycles, duplicate paths and marker injection do not write',async()=>{
  const file=await path()
  for(const data of ['version: beta','version: alpha\ncolors: {a: red, a: green}',
    'version: alpha\ncolors: {a: "{colors.b}", b: "{colors.a}"}',
    'version: alpha\ncolors: {a: "{colors.missing}"}',
    'version: alpha\ncolors: {a: &v red, b: *v}',
    'version: alpha\ncolors: {a.b: red, a: {b: green}}']) {
    const before='---\n'+data+'\n---\n'
    await writeFile(file,before)
    await assert.rejects(update(file,rule))
    assert.equal(await readFile(file,'utf8'),before)
  }
  await writeFile(file,'# Rules')
  await assert.rejects(update(file,{...rule,source:'<!-- test -->'}))
  assert.equal(await readFile(file,'utf8'),'# Rules')
})
