// A release is assembled from the exact expected keys, never from observed totals.
import assert from 'node:assert/strict'
import {sha} from './replay.mjs'

export const modes=['light','dark']
export function expectedCells(item,ids){
  const targets=[...item.routes.map(k=>['route',k]),...Object.keys(item.states).map(k=>['state',k])]
  return targets.flatMap(([type,key])=>ids.flatMap(id=>modes.map(mode=>[type,key,id,mode])))
}

export function checkRows(rows,item,ids,{complete=true}={}){
  const planned=expectedCells(item,ids)
  assert.ok(ids.length>0&&new Set(ids).size===ids.length)
  assert.equal(rows.length,planned.length,item.id+' missing or extra measurements')
  const pending=new Set(planned.map(row=>row.join('/')))
  for(const row of rows){
    const [type,key,id,mode,actual,status,pairs,minimum,ui,regions]=row
    assert.ok(pending.delete([type,key,id,mode].join('/')),item.id+' duplicate or unexpected cell')
    assert.ok(['pass','blocked','manual','fail'].includes(status))
    if(item.id==='filters'&&type==='state'&&key==='dark'&&mode==='light'){
      assert.ok(status==='blocked'&&actual==='dark'&&pairs===0,'Incorrect native mode exclusion')
    }else if(complete||status==='pass'){
      assert.ok(status==='pass'&&actual===mode&&Number.isInteger(pairs)&&pairs>0&&
        Number.isFinite(minimum)&&minimum>=4.5&&(ui===null||Number.isFinite(ui)&&ui>=3)&&
        Number.isInteger(regions)&&regions>0,item.id+' invalid or unresolved '+row.join('/'))
    }else assert.notEqual(status,'blocked')
  }
  assert.equal(pending.size,0)
}

export function summarize(rows){
  const metrics={total:rows.length,passed:0,blocked:0,manual:0,failed:0,pairs:0,minimum:null,ui:null}
  for(const row of rows){
    const [, , , , ,status,pairs,text,ui]=row
    metrics[{pass:'passed',fail:'failed'}[status]||status]++
    metrics.pairs+=pairs
    if(text!==null)metrics.minimum=Math.min(metrics.minimum??Infinity,text)
    if(ui!==null)metrics.ui=Math.min(metrics.ui??Infinity,ui)
  }
  return metrics
}

export function validateShard(shard,identity,item,ids){
  assert.deepEqual(shard.identity,identity,'Stale environment, binding, palette or runtime')
  assert.equal(sha(JSON.stringify(shard.rows)),shard.digest,'Measurement checksum mismatch')
  assert.deepEqual(shard.issues,[])
  assert.deepEqual(shard.stats,summarize(shard.rows))
  checkRows(shard.rows,item,ids)
}
