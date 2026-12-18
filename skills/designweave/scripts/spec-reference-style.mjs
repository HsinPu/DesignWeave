// Visual rules for diagrams and the offline endpoint reference.
export const referenceCSS=`
.switch{display:flex;border:1px solid var(--line);border-radius:7px;padding:2px;gap:2px}
.switch button{border-color:transparent;padding:4px 11px;min-height:30px}
.switch [aria-pressed=true]{background:var(--tint);color:var(--accent)}
.simulation{display:grid;grid-template-columns:minmax(0,1fr) minmax(222px,24%);border:1px solid var(--line);border-radius:7px;overflow:hidden}
.sim{padding:12px;gap:6px;background:var(--soft)}
.sim .row{gap:4px}.sim .row button{font-size:.84rem;padding:3px 8px;min-height:30px}
.sim>strong{font-size:1.32rem}
.sim p{font-size:.92rem}
.sim .trail{border-top:1px solid var(--line);padding-top:6px;margin-top:4px}
[data-actions]{display:grid;gap:5px}
[data-actions] button{justify-content:start;text-align:left}
[data-actions] button:first-child{background:var(--fill);border-color:var(--fill);color:var(--on)}
.single-sim [data-actions]{display:flex;flex-wrap:wrap}
.state-map{padding:6px;display:grid;grid-template-rows:1fr auto;align-items:center;background:radial-gradient(var(--line) .7px,transparent .8px) center/16px 16px}
.diagram-scroll{overflow:auto;scrollbar-width:thin}
.diagram{display:block;width:100%;max-height:300px;margin:auto;min-width:280px}
.diagram.size-3{min-width:495px}.diagram.size-4{min-width:635px}.diagram.size-5{min-width:800px}
.diagram.portrait,.state-map [data-zoom]{display:none}
.state-map figcaption{display:flex;justify-content:center;flex-wrap:wrap;gap:7px 18px;font-size:.84rem;color:var(--muted);padding:4px}
.state-map figcaption span{display:inline-flex;align-items:center;gap:6px;background:var(--paper)}
.state-map i{width:15px;height:12px;border-radius:3px}.state-map .filled{background:var(--fill)}.state-map .ring{border:3px double currentColor}
.vertex rect{stroke:var(--muted);stroke-width:1.25;fill:var(--paper)}
.vertex text{fill:var(--ink);font:650 15px "Segoe UI","Microsoft JhengHei",sans-serif}
.vertex[data-active=true] rect{stroke:var(--fill);fill:var(--fill)}
.vertex[data-active=true].terminal rect+rect{stroke:var(--on)}
.vertex[data-active=true] text{fill:var(--on)}
.route{color:var(--muted);text-decoration:none}.route path{stroke:currentColor;stroke-width:1.6}
.route polygon,.route text{fill:currentColor}.route text{font:650 12px var(--mono)}
.route circle{fill:var(--paper);stroke:currentColor;stroke-width:1.4}
.route:is([data-active=true],:focus,:hover){color:var(--accent)}
.route:is([data-active=true],:focus,:hover) path{stroke-width:2.6}
.route:is([data-active=true],:focus,:hover) circle{fill:var(--fill)}
.route:is([data-active=true],:focus,:hover) text{fill:var(--on)}
.route:focus-visible circle{stroke:var(--ink);stroke-width:3px}
.transitions{margin-top:14px}
.transitions th:first-child{width:41px}
.transitions.detailed th:is(:nth-child(2),:nth-child(4)){width:9%}
.transitions.detailed th:nth-child(3){width:14%}
.transitions.detailed th:nth-child(5){width:22%}
.transitions.detailed th:nth-child(7){width:17%}
.transitions .num{color:var(--muted);font-size:.86rem}
.transitions td:nth-child(3){font-weight:650}
.transitions .guard strong{display:inline-block;margin-right:4px}
.transitions .trace a{margin:0 4px 2px 0}
.transitions tr .problem-link{font-size:.79rem}
.transitions [data-active=true]{background:var(--tint)}
.transitions [data-active=true] .num{color:var(--accent)}
.timeline{border:1px solid var(--line);border-radius:7px;overflow:hidden}
.timeline figcaption{background:var(--soft);padding:8px 12px;font-weight:650}
.actors,.msg{display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr) 58px;align-items:stretch;font-size:.93rem}
.actors>div{display:flex;align-items:center;text-align:center;color:var(--accent)}
.actors>div>*{flex:1}
.actors>b{padding-left:12px}
.actors{padding:8px 0;align-items:center}
.actors>span,.message-type{text-align:center;color:var(--muted);font-weight:600;font-size:.85rem;align-self:center}
.timeline ol{padding:0;margin:0;list-style:none}
.timeline li+li{margin-top:0}
.msg{border-top:1px solid var(--line)}
.msg-caption{display:flex;align-items:center;gap:10px;padding:6px 10px}
.msg-caption .num{font-size:.83rem;color:var(--muted)}
.msg-caption .num,.msg-caption a:not(.problem-link){flex:none}
.msg-caption a{margin-left:auto}
.msg svg{align-self:stretch;width:100%;height:36px;align-self:center;fill:var(--accent)}
.msg line{stroke:var(--line);stroke-width:1.7}
.msg path{stroke:var(--accent);stroke-width:1.8}
.reply svg{fill:var(--muted)}.reply path{stroke:var(--muted);stroke-dasharray:6 3}
.exception svg{fill:var(--bad)}.exception path{stroke:var(--bad);stroke-dasharray:3 2}
.exception .message-type,.exception .msg-caption{color:var(--bad)}
.from-to{position:absolute;clip-path:inset(100%);height:1px;width:1px;overflow:hidden}

[data-operations]{margin:0 auto 14px}
.op-top,.endpoint{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.op-top{justify-content:space-between;margin-bottom:7px}
.op-top h2{font-size:1rem}
.op-top h2 span{font-size:.9rem;margin-left:4px;color:var(--muted)}
[data-operations] nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:7px}
[data-operations] nav a{border:1px solid var(--line);border-radius:6px;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:1px 9px;padding:8px 10px;background:var(--paper);text-decoration:none}
[data-operations] nav a:hover{border-color:var(--accent)}
[data-operations] nav code{color:var(--ink);font-weight:600}
[data-operations] nav .tag{grid-row:span 2}
[data-operations] nav a span:last-child{font-size:.87rem;color:var(--muted)}
.api .tag,[data-operations] .tag{background:var(--tint);color:var(--accent);padding:3px 7px}
:is(.api,[data-operations]) .tag:is(.POST,.PATCH,.PUT){background:var(--soft);color:var(--ink)}
:is(.api,[data-operations]) .tag.DELETE{background:var(--soft);color:var(--bad)}
.endpoint code{font-weight:600;font-size:1rem}
.op-policy{display:grid;grid-template-columns:max-content 1fr max-content 1.7fr;gap:4px 14px;padding:9px 12px;background:var(--soft);border-radius:5px;font-size:.92rem}
.op-policy strong{color:var(--accent)}
.op-split{display:grid;grid-template-columns:minmax(0,1.27fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:14px}
.fields+.fields{margin-top:16px}
.fields thead th:first-child{width:27%}.fields thead th:nth-child(2){width:19%}
.fields small,.fields .constraints{display:block;color:var(--muted);font-size:.82rem}
.fields .constraints{margin-top:3px}
.fields th code{color:var(--accent)}
.fields th small{font-family:var(--mono);font-weight:500}
.api table code{font-size:.88rem}
.api pre{border-radius:6px}
.sample{background:#0d202b;border:1px solid #374f59;border-radius:7px;color:#daf5ec}
.sample-top{display:flex;align-items:center;justify-content:space-between;padding:6px 12px;gap:8px;background:#193540;border-radius:6px 6px 0 0;color:#f3fbfd;font-size:.88rem}
.sample-top button{border:1px solid #6e929c;color:#f1fafc;background:transparent;flex:none;padding:2px 9px;min-height:28px;font-size:.83rem}
.sample-top button:hover{border-color:currentColor}
.sample pre{font:13.5px/1.55 var(--mono);padding:12px 14px;background:transparent}
.sample code{font-size:inherit}
.code-key{color:#8ee9dc}.code-number{color:#ffd79c}
.example-note{font-size:.91rem;padding:8px 11px;background:var(--soft);margin-top:6px;border-left:3px solid var(--bad)}
.op-notes{margin-top:7px;font-size:.93rem}
.op-notes summary{color:var(--accent);padding-block:4px;width:fit-content}
.op-notes dl{margin:6px 0 3px;padding:12px;background:var(--paper);border:1px solid var(--line);border-radius:6px}
.problem-link{overflow-wrap:anywhere}
.msg-caption .problem-link{flex:0 1 auto;max-width:43%;font-size:.79rem;text-align:right}
[data-variant]:target .sample{outline:2px solid var(--accent);outline-offset:2px}

.response-picker{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:10px 0 6px;font-size:.94rem;font-weight:600}
.response-picker select{font:13px/1.5 var(--mono);flex:1}
.failures{margin-top:16px}
.failures thead th:first-child{width:31%}.failures thead th:nth-child(2){width:29%}
.failures th[scope=row] button{padding:1px 7px;min-height:26px;display:inline-block;font:600 .9rem var(--mono);color:var(--bad);margin-right:7px}
.op-links a:last-child{margin-left:auto;font-size:.92rem}
@media screen and (max-width:1210px){
 .op-split{gap:13px;grid-template-columns:1.2fr 1fr}
 .simulation{grid-template-columns:minmax(0,1fr) 222px}
 th,td{padding-inline:6px}.fields thead th:nth-child(2){width:22%}
}
@media screen and (max-width:1100px){
 .op-split,.simulation{grid-template-columns:1fr}
 .op-policy{grid-template-columns:auto 1fr}
 .sim{grid-template-columns:minmax(124px,22%) 1fr;align-items:start;column-gap:14px}
 .sim .row,.sim>strong{grid-column:1}
 .sim [data-actions]{grid-area:1/2/3/3;display:flex;flex-wrap:wrap}
 .sim .trail{grid-column:1/-1;display:flex;gap:10px}
 .sim .trail span{flex:none}
 .diagram{max-height:244px}
 .actors,.msg{grid-template-columns:minmax(0,41%) minmax(0,1fr) 44px}
 .msg-caption{gap:6px;padding:5px 8px;font-size:.9rem}
}
@media screen and (max-width:750px){
 .diagram.landscape{display:none}
 .diagram.portrait{display:block;min-width:0;max-height:360px}
 .diagram-scroll.zoomed .portrait{min-width:540px;max-height:560px}
 .portrait.size-3 .vertex text{font-size:16px}
 .state-map [data-zoom]{display:inline-flex;min-height:36px}
 .state-map figcaption{align-items:center;gap:4px 9px}
 .state-map figcaption span:nth-child(3){display:none}
}
@media screen and (max-width:750px){
 .transitions.detailed,.transitions.detailed tbody{display:block}
 .transitions.detailed caption{display:block}
 .transitions.detailed thead,.actors,.msg svg{display:none}
 .transitions.detailed tr{display:grid;grid-template-columns:25px 1fr 1.2fr 1fr;gap:5px 8px;padding:9px;border-bottom:1px solid var(--line)}
 .transitions.detailed :is(td,th){padding:0;border:0}
 .transitions td:nth-child(3):after{content:" →";color:var(--accent)}
 .transitions td:nth-child(n+5){grid-column:1/-1}
 .transitions .guard:before,.transitions .effect:before{color:var(--muted);margin-right:10px;font-size:.88rem}
 .transitions .guard:before{content:"前提"}.transitions .effect:before{content:"結果"}
 .msg{grid-template-columns:1fr 44px}.msg-caption{display:grid;grid-template-columns:21px 1fr;gap:4px 8px}
 .msg-caption .id{grid-column:2;max-width:none;margin-left:0;text-align:left;width:fit-content}
 .from-to{position:static;clip-path:none;height:auto;width:auto;display:block;color:var(--muted);font-size:.88rem}
 .simulation .sim,.single-sim .sim{display:grid;grid-template-columns:1fr}
 .sim [data-actions],.sim .trail{grid-area:auto}
 .sim [data-actions] button{min-height:40px}
 .timeline .msg-caption{padding-block:8px}
 .op-links a:last-child{margin-left:0}
 .failures thead th:first-child{width:33%}
 .failures th code{display:block;margin-top:4px}
 .fields thead th:nth-child(2){width:23%}
 .api table{font-size:.92rem}
 .api table code{font-size:.84rem}
 .sample pre{padding:10px}
 .sample-top button,.failures th[scope=row] button{min-height:36px}
}
@media screen and (max-width:500px){
 .api .endpoint{gap:6px}.api .endpoint h2{flex:1 1 65%}
 .fields,.fields tbody,.failures,.failures tbody{display:block}
 .fields caption,.failures caption{display:block}
 .fields thead,.failures thead{position:absolute;clip-path:inset(100%);height:1px;width:1px;overflow:hidden}
 .fields tr,.failures tr{display:grid;grid-template-columns:1fr auto;gap:3px 7px;border-top:1px solid var(--line);padding:8px 1px}
 .fields td,.fields th,.failures td,.failures th{border:0;padding:0}
 .fields tr>:last-child,.failures tr>*{grid-column:1/-1}
 .fields small{display:inline;margin-left:5px}
 .fields .constraints{display:inline;margin-left:4px}
 .fields tr>td:nth-child(2){text-align:right}
 .failures th code{display:inline}
 .failures td:nth-child(2){color:var(--muted)}
 .failures td:nth-child(3):before{content:"處置　";font-weight:600}
 .op-policy{padding:9px;gap:6px 10px}
 .diagram-scroll{padding-bottom:6px}
 .state-map figcaption{justify-content:start;font-size:.81rem}
 .op-split{gap:16px}
 .sim .trail{display:block}
}
@media print{
 [data-mode-panel],.simulation,.op-split,.samples{display:block}
 .state-map,.timeline,.sample{break-inside:avoid}
 .diagram-scroll{overflow:visible}
 .diagram[class]{min-width:0;max-height:213px}
 .timeline{margin-top:8pt}.msg-caption{padding:3px 6px}
 .transitions{font-size:9pt}
 .transitions th,.transitions td{padding:3px 4px}
 .transitions .trace a{font-size:8pt;padding:0 2px}
 .op-policy{grid-template-columns:auto 1fr}
 .op-notes{break-inside:avoid}
 .api .fields th,.api .fields td,.api .failures th,.api .failures td{padding:3px 6px}
 .op-split .samples{columns:2;column-gap:12px;margin-top:8pt}
 [data-variant]{break-inside:avoid}
 .samples pre{font-size:8.5pt}
 .example-note{display:none}
 .route text,.vertex text,.route[data-active=true] text,.vertex[data-active=true] text{fill:black}
 .vertex[data-active=true] rect,.route[data-active=true] circle{fill:white;stroke:black}
 .msg svg{display:block;height:29px}
 .actors,.msg{display:grid;grid-template-columns:44% 1fr 47px}
 .actors{font-size:9pt}
 .msg-caption .from-to,.response-picker,[data-copy-status]{display:none}
 .api .sample{margin:5px 0}
 .sample,.sample-top{background:white;color:black}
 .api .sample pre{font-size:9pt;padding:5px;line-height:1.26}
 .code-key,.code-number{color:black}
 .api .sample-top{padding:3px 6px;border-bottom:1px solid #999}
 .failures th[scope=row] button{display:inline!important;background:none;border:none;color:black;padding:0}
 .api table{margin-bottom:7px}
 .api .op-policy{padding:5px 7px;break-inside:avoid;gap:2px 8px}
 .api .op-split{margin-top:8px}
 .api .endpoint,.api .failures{break-after:avoid}
 .api .op-links{break-inside:avoid;break-after:avoid}
 .api .process-links{padding-top:5px;margin-top:5px;break-inside:avoid}
 .api.panel{padding:8px}
}
`
