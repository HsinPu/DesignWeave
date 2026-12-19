// Repack only the contiguous IDAT stream in a fresh, trusted Chromium capture.
// PNG filters, color profile, dimensions, scanlines and all other chunks must be identical.
import {crc32,deflateSync,inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'

function stream(png){
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  let start,end
  const buffers=[]
  for(let off=8;off<png.length;){
    const size=png.readUInt32BE(off),next=off+size+12
    assert.ok(next<=png.length)
    const type=png.toString('ascii',off+4,off+8)
    if(type==='IDAT'){
      assert.ok(!end||end===off)
      assert.equal(crc32(png.subarray(off+4,next-4)),png.readUInt32BE(next-4))
      start??=off;end=next
      buffers.push(png.subarray(off+8,next-4))
    }
    off=next
  }
  assert.ok(buffers.length)
  return {header:png.subarray(0,start),trailer:png.subarray(end),
    scanlines:inflateSync(Buffer.concat(buffers),{maxOutputLength:64*1024*1024})}
}

export function assertSameCapture(a,b){
  const x=stream(a),y=stream(b)
  for(const key of ['header','scanlines','trailer'])assert.ok(x[key].equals(y[key]),'Capture changed '+key)
}

export function compactCapture(original){
  const {header,trailer,scanlines}=stream(original)
  const compressed=deflateSync(scanlines,{level:9})
  const body=Buffer.alloc(compressed.length+12)
  body.writeUInt32BE(compressed.length)
  body.write('IDAT',4)
  compressed.copy(body,8)
  body.writeUInt32BE(crc32(body.subarray(4,-4)),body.length-4)
  const png=Buffer.concat([header,body,trailer])
  assertSameCapture(original,png)
  return png.length<original.length?png:original
}
