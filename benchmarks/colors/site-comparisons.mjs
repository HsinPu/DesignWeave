// Static HTML works directly from disk. The small inline filter is optional.
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const labels={original:'原色',light:'亮色',dark:'深色',restored:'還原'}

const style=`
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:#f5f7fa;color:#142238;font:16px/1.65 "Microsoft JhengHei","PingFang TC",system-ui,sans-serif}
main,header>div{width:min(92%,1640px);margin:auto}
header{background:#142238;color:white;padding:32px 0}
header strong{font:600 14px/1.5 system-ui;letter-spacing:.12em;color:#86ebcb}
header strong:before{content:"";display:inline-block;width:16px;height:16px;background:#86ebcb;box-shadow:6px 6px #006b59;vertical-align:-1px;margin-right:18px}
h1,h2,p{margin:0}h1{font-size:clamp(28px,4vw,42px);letter-spacing:.02em;margin:12px 0 4px}
header p{color:#dae5ed}
a{color:#254eb8;text-underline-offset:4px}
a:hover{text-decoration-thickness:2px}
input,select,button{font:inherit;color:inherit;border-radius:6px;padding:8px 12px;border:1px solid #71839b;background:white;min-height:44px}
button{cursor:pointer;background:#142238;color:white;border-color:#142238;padding-inline:20px}
button:hover{background:#254eb8}
:focus-visible{outline:3px solid #254eb8;outline-offset:4px}
#filters{display:flex;align-items:end;flex-wrap:wrap;gap:16px;padding:24px 0}
label{display:grid;gap:4px;font-size:15px;font-weight:bold}
label:first-child{flex:1 1 300px;min-width:0}
label>*{font-size:16px;font-weight:400;min-width:0}
#total{margin-bottom:8px;font-weight:bold}
nav{display:flex;flex-wrap:wrap;gap:6px 20px}
nav a{padding-block:3px}
section{margin:36px 0;padding-top:20px;border-top:1px solid #c7d2df;scroll-margin-top:8px}
section:target h2{color:#006b59}
h2{font-size:22px;overflow-wrap:anywhere}
h2 span{font-weight:500;font-size:16px;white-space:nowrap}
small{font:14px/1.65 Consolas,monospace;color:#47596b;overflow-wrap:anywhere}
.shots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin:16px 0}
figure{margin:0;border-top:3px solid #68788c}
figure:nth-child(2){border-color:#006b59}
figure:nth-child(3){border-color:#69e3c2}
figcaption{font-weight:bold;margin:8px 0}
figure a{display:block}
img{display:block;width:100%;height:auto;box-shadow:0 1px 4px #132b3d25}
section p{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
@media(max-width:850px){.shots{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:680px){
  header{padding:24px 0}#filters{gap:12px}
  label:first-child{flex-basis:100%}label:nth-child(2){flex:1 1 162px}h2 span{display:block}
}
@media(max-width:420px){.shots{grid-template-columns:minmax(0,1fr)}}
@media print{header{background:white;color:#142238}header strong,header p{color:inherit}nav,#filters,section p a{display:none}section{break-before:page}.shots{grid-template-columns:repeat(4,minmax(0,1fr))}}
`

function filterGuide(){
  const box=document.querySelector('#filters')
  const find=document.querySelector('#find'),size=document.querySelector('#size')
  const cases=Array.from(document.querySelectorAll('nav a'),link=>{
    const key=link.dataset.key
    return {link,rows:[document.getElementById(key+'-1440'),document.getElementById(key+'-390')]}
  })
  function filter(){
    const term=find.value.trim().toLowerCase()
    let sites=0,count=0
    for(const {link,rows} of cases){
      const match=link.dataset.query.toLowerCase().includes(term)
      link.hidden=!match
      if(match)sites++
      link.href='#'+link.dataset.key+'-'+(size.value||'1440')
      for(const row of rows){
        row.hidden=!match||Boolean(size.value&&row.dataset.width!==size.value)
        if(!row.hidden)count++
      }
    }
    document.querySelector('#total').textContent=sites?sites+' 個網站 · '+count*4+' 張截圖':'查無符合的網站。請更改關鍵字或清除篩選。'
  }
  find.addEventListener('input',filter)
  size.addEventListener('change',filter)
  document.querySelector('#reset').addEventListener('click',()=>{
    find.value=size.value=''
    filter()
    find.focus()
  })
  box.hidden=false
  filter()
}

export function comparisons(rows){
  const sites=rows.filter(r=>r.width===1440)
  const links=sites.map(({id,title,priority,view})=>
    '<a href="#'+id+'-1440" data-key="'+id+'" data-query="'+escape([id,title,priority,view].join(' '))+'">'+escape(title)+'</a>')
  const sections=rows.map(({id,title,priority,width,view,shots,same,diff},index)=>{
    const device=width===1440?'桌機':'手機'
    const cards=Object.entries(shots).map(([mode,shot])=>{
      const label=labels[mode]
      return '<figure><figcaption>'+label+'</figcaption><a href="'+shot.file+'">'+
        '<img loading="'+(index?'lazy':'eager')+'" width="'+width+'" height="'+shot.height+'" alt="'+escape(title)+' '+device+' '+label+
        '，開啟原尺寸" src="'+shot.file+'"></a></figure>'
    })
    const result=same?'原色與還原截圖相同':(diff.ok?'還原差異在容許範圍':'還原差異需複核')+
      ' · '+diff.different+' px，最大通道差 '+diff.delta
    return '<section id="'+id+'-'+width+'" data-width="'+width+'" tabindex="-1">'+
      '<h2>'+escape(title)+' <span>'+device+' · '+width+' px</span></h2>'+
      '<small>'+escape([id,'#'+view,priority].join(' / '))+'</small>'+
      '<div class="shots">'+cards.join('')+'</div><p>'+result+'<a href="#top">回到目錄 ↑</a></p></section>'
  })
  return '<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>DesignWeave · 整站換色對照</title><style>'+style+'</style>'+
    '<header id="top" tabindex="-1"><div><strong>DESIGNWEAVE</strong>'+
    '<h1>整站換色對照 · 深海薄荷</h1><p>每站選一個操作狀態，比較原色、亮色、深色與還原。點選圖片可查看原尺寸。</p></div></header>'+
    '<main><div id="filters" hidden><label>搜尋案例<input id="find" type="search" placeholder="網站名稱、代號或操作狀態"></label>'+
    '<label>顯示尺寸<select id="size"><option value="">桌機與手機</option><option value="1440">桌機 1440 px</option>'+
    '<option value="390">手機 390 px</option></select></label><button id="reset">清除篩選</button></div>'+
    '<p id="total" role="status">'+sites.length+' 個網站 · '+rows.length*4+' 張截圖</p>'+
    '<nav aria-label="網站目錄">'+links.join('')+'</nav>'+sections.join('\n')+'</main>'+
    '<script>('+filterGuide.toString()+')()</script></html>\n'
}
