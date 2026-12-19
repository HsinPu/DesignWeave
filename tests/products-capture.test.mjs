import {test} from 'node:test'
import assert from 'node:assert/strict'
import {crc32,deflateSync} from 'node:zlib'
import {assertSameCapture,compactCapture} from '../tools/capture-png.mjs'

function chunk(tag,bytes){
  const body=Buffer.alloc(bytes.length+12)
  body.writeUInt32BE(bytes.length)
  body.write(tag,4)
  bytes.copy(body,8)
  body.writeUInt32BE(crc32(body.subarray(4,-4)),body.length-4)
  return body
}
function capture(color){
  const header=Buffer.alloc(13)
  header.writeUInt32BE(512);header.writeUInt32BE(32,4);header[8]=8;header[9]=2
  const lines=Buffer.alloc(32*(512*3+1))
  lines[1]=color
  const pixels=deflateSync(lines,{level:0})
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('sRGB',Buffer.from([0])),chunk('IDAT',pixels.subarray(0,100)),
    chunk('IDAT',pixels.subarray(100)),chunk('IEND',Buffer.alloc(0))])
}
test('P7 | retain every PNG scanline and non-image chunk under the original pack limit',()=>{
  const raw=capture(211),small=compactCapture(raw)
  assert.ok(small.length<raw.length)
  assertSameCapture(raw,small)
  assert.deepEqual(compactCapture(small),small)
  assert.throws(()=>assertSameCapture(capture(212),small),/scanlines/)
  const damaged=Buffer.from(small)
  damaged[damaged.indexOf('IDAT')+4]^=1
  assert.throws(()=>compactCapture(damaged))
  assert.throws(()=>compactCapture(raw.subarray(0,-1)))
})
