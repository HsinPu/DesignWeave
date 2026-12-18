// Emitted as a local stylesheet. It never depends on a CDN or a web server.
export const baseCSS=`
:root{
 --bg:#f5f7f8;--paper:#fff;--soft:#edf2f4;--ink:#142d39;--muted:#546871;--line:#d8e1e5;
 --accent:#006757;--on:#fff;--tint:#d9f4eb;--bad:#a5352a;--warning:#87540b;
 --mono:ui-monospace,"Cascadia Code",Consolas,monospace;--rail:208px;--fill:var(--accent);--control:var(--line);
 font:15px/1.55 "Segoe UI","Microsoft JhengHei",system-ui,sans-serif;
 color:var(--ink);background:var(--bg);scroll-padding:24px
}
:root[data-theme=dark]{color-scheme:dark;--bg:#0c1d24;--paper:#142932;--soft:#1a343e;--ink:#edfafb;--muted:#afc5cc;--line:#33505a;--accent:#7ae6c9;--on:#09251f;--tint:#153e39;--bad:#ffafa7;--warning:#f5ca85}
*{box-sizing:border-box;min-width:0}
body,p,h1,h2,h3,pre,figure,dl,dd,ol,ul{margin:0}
body{overflow-wrap:anywhere}
a{color:var(--accent);text-underline-offset:4px}
a:hover{text-decoration-thickness:2px}
button,input,select,textarea{font:inherit;color:inherit;max-width:100%}
button,select,summary{cursor:pointer}
button,a.action,select,input,textarea{border:1px solid var(--control);border-radius:6px;background:var(--paper);padding:5px 10px;min-height:34px}
button,a.action{display:inline-flex;align-items:center;justify-content:center;gap:7px;text-decoration:none;font-size:.9rem;font-weight:600}
button:hover,a.action:hover{border-color:var(--accent)}
button:disabled{opacity:.65;cursor:not-allowed}
.primary,a.action.primary{background:var(--accent);border-color:var(--accent);color:var(--on)}
:focus-visible{outline:3px solid #c4590a;outline-offset:3px}
[data-theme=dark] :focus-visible{outline-color:#ffcc88}
:target{scroll-margin-top:16px}
article:target,details:target,li:target,div:target.rline{outline:2px solid var(--accent);outline-offset:2px}
::selection{color:var(--on);background:var(--accent)}
[hidden]{display:none!important}
.skip{position:absolute;left:12px;top:-150px;background:var(--paper);padding:14px;z-index:10}
.skip:focus{top:12px}
.rail{position:fixed;inset:0 auto 0 0;width:var(--rail);background:var(--paper);border-right:1px solid var(--line);padding:20px 13px;display:flex;flex-direction:column;gap:17px;overflow:auto}
.brand{display:flex;align-items:center;gap:10px;color:var(--ink);font:700 20px/1.1 "Segoe UI",sans-serif;letter-spacing:-.7px;text-decoration:none}
.brand svg{color:var(--accent);width:29px;flex:none}
.project{border-top:1px solid var(--line);padding:14px 6px 0;font-size:.97rem;line-height:1.55}
.project strong{display:block;margin-bottom:5px}
.mono,code,.kicker,.id,.num,.tag,.project small{font-family:var(--mono);font-variant-numeric:tabular-nums}
.muted,small,.meta{color:var(--muted)}
.rail nav{display:grid;gap:4px}
.chapters{display:none}
.rail nav a{display:flex;align-items:center;gap:11px;padding:8px 10px;border-radius:7px;font-size:.94rem;text-decoration:none;color:var(--muted);font-weight:600}
.rail nav a:hover{background:var(--soft);color:var(--ink)}
.rail nav a[aria-current]{background:var(--tint);color:var(--accent)}
.rail nav .num{font-size:.78rem}
.rail nav [data-size]:after{content:attr(data-size);margin-left:auto;font:12px var(--mono);font-variant-numeric:tabular-nums}
.rail footer{margin-top:auto;display:grid;gap:12px;padding:8px;font-size:14px}
main{margin-left:var(--rail);padding:0 clamp(18px,2.1vw,38px) 36px}
main>*{max-width:1480px;margin-inline:auto}
.top,.row,.actions,.chips,.metrics,.inline{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.top,.row{justify-content:space-between}
.top{border-bottom:1px solid var(--line);padding:9px 0;color:var(--muted);font-size:14px}
.actions{gap:8px}
.kicker,.tag,.id{font-weight:650;letter-spacing:.055em;color:var(--accent);font-size:.79rem}
.kicker{display:flex;align-items:center;gap:10px}
.kicker:before{content:"";display:inline-block;width:24px;height:3px;background:currentColor}
.hero{padding:14px 0 16px}
.crumb{border-left:1px solid var(--line);padding-left:10px}
.top .mono{font-size:.85rem;color:var(--muted)}
.top button{font-size:.85rem}

h1,h2,h3{line-height:1.35;text-wrap:balance}
h1{font-size:clamp(1.65rem,2vw,2.1rem);letter-spacing:-.025em;margin-bottom:4px}
h2{font-size:1.16rem;letter-spacing:-.02em}
h3{font-size:1.05rem}
.lead{color:var(--muted);max-width:82em;font-size:.98rem}
.meta{font-size:.85rem}
.tag,.pill,.badge{display:inline-flex;align-items:center;gap:7px;border-radius:5px;background:var(--soft);padding:3px 8px;line-height:1.5}
.pill,.badge{font-size:.82rem;font-weight:600}
.pill{color:var(--muted)}
.pill.demo{background:var(--tint);color:var(--accent)}
.chips{gap:6px}
.id{display:inline-block;text-decoration:none;letter-spacing:.01em}
a.id:hover{text-decoration:underline}
section+section,.panel+.panel,.panel+section,.stack>*+*,.layout+section{margin-top:14px}
.panel,.matrix,.sheet{border:1px solid var(--line);border-radius:9px;background:var(--paper)}
.panel{padding:clamp(12px,1.25vw,20px)}
.panel>*+*,.body>*+*{margin-top:10px}
.panel ul,.panel ol,.body ul{padding-inline-start:1.4em}
.panel li+li{margin-top:4px}
.headline{margin:0 0 16px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.grid>.panel{margin:0}
.notice{border-inline-start:3px solid var(--accent);padding:12px 17px;background:var(--tint);color:var(--accent);border-radius:0 8px 8px 0}
.empty{padding:28px 20px;border:1px dashed var(--line);border-radius:9px;color:var(--muted);background:var(--paper)}
.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--line);border-radius:9px;background:var(--paper);margin-bottom:13px}
.stats>div{padding:10px 14px;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;position:relative}
.stats>div+div{border-left:1px solid var(--line)}
.stats b{display:block;font:600 1.58rem/1.3 var(--mono);letter-spacing:-.04em}
.stats span{font-size:.88rem;color:var(--muted)}
.stats .filled b{color:var(--accent)}
.stats .issue b,.failed,.danger{color:var(--bad)}
.toolbar{margin:9px 0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.toolbar input{flex:2 1 215px}
.toolbar select{flex:0 1 154px}
[data-count]{font:14px var(--mono);color:var(--muted)}
.matrix{margin-top:9px}
.record .expect{font-size:.93rem}
.record .links{font-size:.82rem}

.cols,.record summary{display:grid;align-items:center;grid-template-columns:62px minmax(0,1fr) minmax(0,1.75fr) minmax(94px,13%) 78px 14px;gap:12px;padding:8px 14px}
.cols{background:var(--soft);font-size:.82rem;color:var(--muted);padding-block:8px;border-radius:8px 8px 0 0}
.record{border-top:1px solid var(--line)}
.record:last-child{border-radius:0 0 8px 8px}
.record summary{list-style:none}
.record summary::-webkit-details-marker{display:none}
.record summary:after{content:"";height:7px;width:7px;transform:rotate(45deg);border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);justify-self:center}
.record[open] summary:after{transform:rotate(225deg)}
.record[open] summary,.record summary:hover{background:var(--soft)}
.record summary strong{font-size:.95rem;font-weight:600}
.record .body{padding:12px 16px 16px}
.badge{justify-self:start;color:var(--muted)}
.badge:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;flex:none}
.passed{color:var(--accent)}
.badge.failed{color:var(--bad)}
.badge.unverified,.badge.stale{color:var(--warning)}
.facts{display:grid;grid-template-columns:minmax(80px,15%) 1fr;gap:6px 14px}
dt{font-size:.9rem;color:var(--muted)}
dd{white-space:pre-wrap}
.copy{white-space:pre-wrap}
.proof{margin-top:18px;padding-top:16px;border-top:1px solid var(--line);font-size:.91rem}
.proof li{margin-block:12px}.proof ul{padding-left:1.2rem}
.revision{padding:16px 0;border-top:1px solid var(--line)}
.revision summary{cursor:pointer;font-weight:650}
.revision .facts{grid-template-columns:minmax(96px,24%) 1fr}
code,pre{font-size:.9rem;white-space:pre-wrap;overflow-wrap:anywhere}
pre{padding:16px;background:var(--soft);border-radius:7px;line-height:1.6}
.tail{margin-top:20px;border-top:1px solid var(--line);padding-top:18px;font-size:.9rem}
img{max-width:100%;height:auto}
.rule-book{margin-top:0}
.rule-head,.spec-rule{display:grid;grid-template-columns:minmax(130px,18%) 1fr minmax(172px,23%);gap:16px;border:1px solid var(--line);padding:10px 14px}
.rule-head{color:var(--muted);background:var(--soft);font-size:.87rem;border-radius:8px 8px 0 0;padding-block:7px}
.spec-rule{background:var(--paper);border-top:0;font-size:.96rem}
.spec-rule:last-of-type{border-radius:0 0 8px 8px}
.spec-rule h2{font-size:1rem;margin-top:4px}
.spec-rule .pill{font:600 12px var(--mono);margin-left:9px}
.spec-rule[data-priority=P0] .pill{color:var(--accent);background:var(--tint)}
.basis{color:var(--muted);margin-top:3px;font-size:.92rem}
.trace{gap:3px 7px;align-content:center}
.trace a,.op-links a.id{padding:3px 5px;background:var(--soft);border-radius:4px;font-size:.83rem}
.trace a:hover,.op-links a.id:hover{background:var(--tint)}
.policies>div,.quality>div{display:grid;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:.96rem;break-inside:avoid}
.policies>div{grid-template-columns:72px minmax(145px,25%) 1fr}
.quality>div{grid-template-columns:minmax(160px,20%) 1.5fr 1fr}
.quality b{color:var(--accent)}
.responsibilities>div{display:grid;grid-template-columns:minmax(148px,21%) 1fr;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:.96rem}
.responsibilities>div:last-child{padding-bottom:0}
.responsibilities dt{color:var(--ink);font-weight:650;font-size:1rem}
.responsibilities .num{color:var(--accent);font-size:.86rem;margin-right:13px}
table{font-size:.93rem;text-align:left;border-collapse:collapse;table-layout:fixed;width:100%}
th,td{padding:7px 9px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-weight:600}
thead th{padding-block:6px;background:var(--soft);color:var(--muted);font-weight:600;font-size:.87rem}
caption{text-align:left;font-weight:650;font-size:1rem;margin:0 0 7px}
tbody tr:hover{background:color-mix(in srgb,var(--tint) 45%,transparent)}
tbody tr:target{outline:2px solid var(--accent);outline-offset:-2px}
@media screen and (max-width:1100px){
 :root{--rail:190px}.rail{padding:18px 11px}.brand{font-size:18px}
 .cols,.record summary{gap:8px;padding-inline:10px;grid-template-columns:53px 1fr 1.5fr 78px 73px 12px}
 .record summary strong{font-size:.92rem}
 .stats>div{padding:9px 12px;gap:2px 10px}
 .rule-head,.spec-rule{gap:10px;grid-template-columns:125px 1fr 140px;padding-inline:11px}
}
@media screen and (max-width:880px){
 .rail{position:static;width:auto;display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px;border:0;border-bottom:1px solid var(--line);padding:8px 16px;overflow:visible}
 .chapters{display:inline-flex}
 .rail :is(.project,nav,footer){grid-column:1/-1}
 .rail:not(.expanded) :is(.project,nav,footer){display:none}
 .project{border:0;padding:0}.project strong{display:inline;margin:0 9px 0 0}
 .rail nav{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
 .rail nav a{justify-content:center;font-size:.9rem;padding:8px 3px}
 .rail nav .num,.rail nav [data-size]:after{display:none}
 .rail footer{display:flex;padding:0}
 main{margin:0;padding:0 16px 35px}
 button,select,input,.rail nav a{min-height:40px}
 .hero{padding:12px 0}
}
@media screen and (max-width:680px){
 .rail,main{padding-inline:12px}.grid{grid-template-columns:1fr}
 .stats{grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:13px}
 .stats>div{padding:8px 10px;align-items:center;gap:3px 7px}.stats>div:nth-child(3){border-left:0}.stats>div:nth-child(n+3){border-top:1px solid var(--line)}
 .stats b{font-size:1.25rem}.stats span{font-size:.8rem}
 .cols{display:none}.record:first-of-type{border-top:0}
 .record summary{grid-template-columns:1fr auto 14px;gap:5px 10px;padding:10px}
 .record summary strong{grid-area:2/1/3/4;font-size:1rem}
 .record summary .expect{grid-area:3/1/4/4;color:var(--muted)}
 .record summary .links{grid-area:4/1/5/4}
 .record .body{padding:12px}
 .toolbar input{flex-basis:100%}.toolbar select{flex:1}
 .facts{display:block}.facts dt{font-weight:600;margin:8px 0 2px}
 .top{padding:6px 0;gap:5px;font-size:.83rem}.hero h1{font-size:1.52rem}.hero{padding:10px 0 13px}
 .top .inline{gap:6px}.top .actions{gap:5px}.top button{padding:5px 8px;font-size:.84rem}.top .crumb{display:none}
 .top .pill{padding:3px 6px}.hero .lead{font-size:.94rem}
 .rail nav{grid-template-columns:repeat(2,minmax(0,1fr))}
 .rule-head{display:none}.spec-rule{grid-template-columns:1fr;gap:6px;padding:12px}
 .spec-rule:first-of-type{border-top:1px solid var(--line);border-radius:8px 8px 0 0}
 .spec-rule h2{display:inline;margin-left:10px}.trace a{padding:5px 6px}
 .responsibilities>div,.quality>div{grid-template-columns:1fr;gap:3px}
 .policies>div{grid-template-columns:60px 1fr;gap:3px}
 .policies span{grid-column:1/-1}
}
@media print{
 :root,:root[data-theme=dark]{color-scheme:light;--bg:white;--paper:white;--ink:black;--muted:#343434;--line:#999;--accent:#113f45;--bad:#7d2218;--warning:#674005;--on:white;--tint:#f6f6f6;--soft:white;font-size:10pt}
 body .rail,.top,.skip,.toolbar,.tail,.no-print,button,.record summary:after,[data-count]{display:none!important}
 main{margin:0;padding:0}.hero{padding-top:0}.panel,.sheet,.matrix{box-shadow:none}
 .spec-rule,.record,.stats,tr,.responsibilities>div,.grid .panel,.clauses article,.failures,.quality>div{break-inside:avoid}
 .grid{break-inside:avoid}
 .grid{grid-template-columns:1fr 1fr;gap:8px}.cols{display:none}
 .panel{padding:10px}.hero{padding-bottom:10px}.record .body{padding:8px 10px}
 .record summary{padding-block:5px}.trace a{padding:1px 4px}
 .record summary{display:flex;flex-wrap:wrap;gap:7pt}.record summary .expect{display:none}
 a{text-decoration:none;color:black}h1,h2,h3,caption{break-after:avoid}
 table{font-size:9.5pt}
}
`
