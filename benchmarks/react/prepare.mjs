import {build} from 'esbuild'
import {copyFile,writeFile,mkdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

export async function prepare(project) {
  const dir=join(project,'client')
  await mkdir(dir)
  await build({entryPoints:[fileURLToPath(new URL('./reports.jsx',import.meta.url))],
    bundle:true,platform:'browser',minify:true,outfile:join(dir,'app.js'),define:{'process.env.NODE_ENV':'"production"'}})
  await copyFile('examples/ledger/ledger.css',join(dir,'ledger.css'))
  await writeFile(join(dir,'index.html'),'<!doctype html><html lang="zh-Hant"><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>報表預覽</title>'+
    '<link rel="stylesheet" href="ledger.css"><div id="root"></div><script src="app.js"></script></html>')
  const plan={
    files:['client/index.html','client/app.js','client/ledger.css'],
    sizes:[[320,740],[1440,900]],
    cases:['mouse','keyboard'].map(input=>({
      id:'reports-'+input,path:'client/index.html',ready:'main',see:['h1','button','input'],protect:true,
      steps:[['count','button:disabled',1],...(input==='mouse'?[['click','input']]:[['tabTo','input'],['press','input','Space']]),['checked','input',true],
        ['text','#status','已選取一份報表'],['count','button:enabled',1],
        ...(input==='mouse'?[['click','button']]:[['tabTo','button'],['press','button','Enter']]),
        ['text','#status','已準備好 R-06'],['count','button:enabled',1]],
      events:{'report:preview':[['R-06']]}
    }))
  }
  await writeFile(join(dir,'plan.json'),JSON.stringify(plan,null,2)+'\n')
  return JSON.parse(await readFile(new URL('./package.json',import.meta.url),'utf8')).devDependencies
}
