// Capture only to a new directory. Never overwrite the approved gallery.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {chromium} from 'playwright'

const [to,...only]=process.argv.slice(2)
assert.ok(to,'Pass a new output directory followed by optional IDs')
const root=new URL('../../',import.meta.url)
const records=JSON.parse(await readFile(new URL('library/extended/workflows.json',root)))
const ids=records.map(v=>v.id)
assert.ok(only.every(id=>ids.includes(id))&&new Set(only).size===only.length,'Unknown or duplicate ID')
const folder=resolve(to)
await mkdir(folder)
const browser=await chromium.launch({args:['--mute-audio']})
try{
  const encoder=await browser.newPage()
  const errors=[]
  for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
    const page=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:1})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('requestfailed',r=>errors.push(r.url()))
    for(const id of only.length?only:ids){
      await page.goto(new URL('examples/'+id+'/index.html#workbench',root).href)
      await page.locator('html[data-step=edit] dw-workbench main h1').waitFor({timeout:6000})
      await page.evaluate(async()=>{
        await document.fonts.ready
        const block=document.querySelector('dw-workbench')
        await Promise.all([...document.images,...block.shadowRoot.querySelectorAll('img')].map(image=>image.decode()))
        window.scrollTo({top:0,behavior:'instant'})
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      })
      assert.equal(await page.locator('html').getAttribute('data-site'),id)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,id)
      assert.deepEqual(errors,[])
      const png=await page.screenshot({animations:'disabled',caret:'hide'})
      const b64=await encoder.evaluate(async image=>{
        const i=new Image()
        i.src='data:image/png;base64,'+image
        await i.decode()
        const c=document.createElement('canvas')
        c.width=i.width
        c.height=i.height
        c.getContext('2d',{alpha:false}).drawImage(i,0,0)
        return c.toDataURL('image/webp',.93).split(',')[1]
      },png.toString('base64'))
      const encoded=Buffer.from(b64,'base64')
      let bytes=encoded
      if(encoded.toString('ascii',12,16)==='VP8X'){
        let frame
        for(let off=12;off<encoded.length;){
          const label=encoded.toString('ascii',off,off+4),size=encoded.readUInt32LE(off+4)
          assert.ok(['VP8X','ICCP','VP8 '].includes(label))
          const next=off+8+size+(size%2)
          assert.ok(next<=encoded.length)
          if(label==='VP8 '){assert.ok(!frame);frame=encoded.subarray(off,next)}
          off=next
        }
        bytes=Buffer.concat([encoded.subarray(0,12),frame])
        bytes.writeUInt32LE(bytes.length-8,4)
      }
      assert.ok(bytes.length<2_000_000&&bytes.toString('ascii',8,16)==='WEBPVP8 ')
      await writeFile(join(folder,id+'-'+name+'.webp'),bytes,{flag:'wx'})
    }
    await page.close()
    console.log(name,only.length||ids.length,'captured for review')
  }
}finally{
  await browser.close()
}
