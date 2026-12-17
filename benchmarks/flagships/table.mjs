import {host} from './transfer.mjs'
import {originals} from '../auto/sites.mjs'
import {prepare} from '../../skills/designweave/scripts/auto-plan.mjs'
import {dispose} from '../../skills/designweave/scripts/auto-build.mjs'
import {proposals} from '../../skills/designweave/scripts/auto-design.mjs'
import assert from 'node:assert/strict'

const markup='<main><h1>旅費明細</h1><table><thead><tr><th>編號</th><th>總額</th><th>狀態</th></tr></thead><tbody>'+
  ['Q-401','Q-882'].map(key=>'<tr><td>'+key+'</td><td>NT$ 782</td><td>待審</td></tr>').join('')+'</tbody></table></main>'
const css='body{font:16px/1.5 sans-serif;margin:18px}main{max-width:970px;margin:auto}table{border-collapse:collapse;width:100%}td,th{text-align:start;padding:8px}'
const page=originals.react['index.html']
export function tables(react){
  return {'help.html':originals.react['help.html'],'panel.css':css,
    ...react?{'index.html':page,'src/main.jsx':`import React from "react"
import {createRoot} from "react-dom/client"
function Trip(){return (${markup})}
createRoot(document.getElementById("app")).render(<Trip/>)`}:
      {'index.html':page.slice(0,page.indexOf('<div id="app"'))+markup+'</html>'}}
}
export async function checkTable(react){
  const {options,before,hash}=await host(tables(react),false)
  const ctx=await prepare(options)
  try{
    assert.equal(ctx.flagship.use[0].flow,'admin-01')
    assert.equal(ctx.flagship.targets.length,4)
    assert.ok(ctx.flagship.targets.every(t=>t.source===(react?'src/main.jsx':'index.html')&&!t.before.aligned))
    const options=await proposals(ctx)
    for(const item of options){
      assert.ok(item.intact&&!item.domain.gaps.length&&!item.domain.result.invalid)
      assert.ok(item.domain.result.list.every(r=>r.improved&&r.after.aligned))
      assert.ok(item.rows.every(r=>r.actions.length===0))
      assert.deepEqual(Object.keys(item.changes),['panel.css'])
    }
    assert.equal(await hash(),before)
  }finally{await dispose(ctx)}
}
