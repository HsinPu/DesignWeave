export const writingCSS=`
.written{overflow-wrap:anywhere;scroll-margin-top:15px}
.written>*+*{margin-top:12px}
.written h2{letter-spacing:.005em}
.written h3{margin:0;font-size:1rem}
.written p{line-height:1.55}
.written .wr-box{border:1px solid var(--line);border-radius:7px;padding:11px 14px;background:var(--paper)}
.wr-box p{margin:4px 0}
.written .facts{margin:6px 0;grid-template-columns:minmax(70px,auto) minmax(0,1fr);font-size:.93rem;gap:7px 14px}
.written .facts dt,.written .facts dd{padding-block:3px}
.wr-choice,.wr-drivers,.wr-refs,.wr-end,.wr-bits,.wr-stages{display:flex;align-items:center;flex-wrap:wrap;gap:6px 13px}
.wr-choice{justify-content:space-between;gap:10px;border-block:1px solid var(--line);padding:8px 0}
.wr-choice>*{min-width:0}
.wr-choice output{flex:1 1 230px;font-weight:600;color:var(--accent)}
.wr-choice code{font-weight:600}
.wr-probe,.wr-pair,.wr-wire,.wr-scope,.wr-budget{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:14px}
.wr-options>.wr-box,.wr-pair>section{margin:0}
.wr-pair>section:not(.wr-box){border-left:3px solid var(--line);background:var(--bg);padding:12px 14px}
.wr-pair>section.wr-example,.wr-probe,.written .wr-choice+.wr-pair section:first-child{background:var(--tint);border-color:var(--accent)}
.wr-refs{gap:4px 9px;font-size:.8rem;margin-top:3px}
.wr-refs .id{overflow-wrap:anywhere;font-size:.8rem}
.wr-end{border-top:1px solid var(--line);padding-top:9px;font-size:.88rem}
.wr-end .wr-refs{margin:0}
.wr-end>a{margin-left:auto}
.wr-table{border-block:1px solid var(--line);line-height:1.45}
.wr-table caption{font-size:.93rem;font-weight:650;text-align:left;padding:0 0 8px;color:var(--ink)}
.wr-table thead th{background:var(--soft);color:var(--muted);font-weight:550}
.wr-table th,.wr-table td{border-bottom:1px solid var(--line);padding:8px 10px;vertical-align:top;overflow-wrap:anywhere}
.wr-table td b,.wr-table small{display:block}
.wr-table small{font-size:.86rem;line-height:1.45;margin-top:1px}
.wr-table [data-hit=true]>*{background:var(--tint)}
.wr-table [data-hit=true]>th{box-shadow:inset 3px 0 0 var(--accent)}
.wr-table .id{letter-spacing:0}
.wr-table code{overflow-wrap:anywhere}
.wr-table th:first-child{width:16%}
.wr-table :is(th,td):last-child{width:13%}
.wr-table .wr-refs{margin:0}
.wr-table button,.wr-stages button{border-radius:5px;padding:4px 11px;max-width:100%;min-height:32px;white-space:normal;overflow-wrap:anywhere}
.written button[aria-pressed=true]{background:var(--fill);color:var(--on);border-color:var(--fill)}
.wr-probe{grid-template-columns:minmax(0,1fr) minmax(140px,22%);align-items:center;padding:13px 16px;border-radius:7px}
.wr-probe output{font-size:1.05rem;font-weight:700;color:var(--accent);text-align:right}
.wr-bits{gap:6px 18px;margin-top:5px}
.wr-bits label{display:flex;gap:6px;align-items:center;min-height:34px;font-size:.93rem;cursor:pointer}
.wr-bits input{min-height:0;width:18px;height:18px;padding:0;margin:0;accent-color:var(--accent)}
.wr-conditions th:first-child,.wr-examples th:first-child{width:9%}
.wr-conditions tr>:nth-last-child(2){width:20%}
.wr-conditions tr>:last-child{width:34%}
.wr-conditions .wr-refs{margin-top:5px}
.wr-conditions td:not(:nth-last-child(-n+2)),.wr-conditions th:not(:nth-last-child(-n+2)){text-align:center}
.wr-conditions b,.wr-options h3,.wr-choice strong,.wr-drivers b,.wr-budget [data-target],.wr-bars b{color:var(--accent)}
.wr-drivers ul{display:flex;margin:0;flex-wrap:wrap;align-items:baseline;gap:8px 28px;padding-left:18px}
.wr-drivers li+li{margin:0}
.wr-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px}
.wr-options [data-choice=true]{background:var(--tint);border-color:var(--accent)}
.wr-options section{display:flex;flex-direction:column;gap:8px}
.wr-options .wr-refs{margin-top:auto}
.wr-options p{font-size:.92rem;margin:0}
.wr-wire{grid-template-columns:minmax(0,1.32fr) minmax(0,1fr);gap:15px}
.wr-schema :is(th,td):first-child{width:26%}
.wr-schema :is(th,td):last-child{width:53%}
.wr-dark{border-radius:7px;background:#132e37;color:#e3f5f3;padding:13px 16px;min-width:0}
.wr-dark h3{color:#99efd8;font-size:.9rem}
.wr-dark p,.wr-dark output{display:block;font-size:.88rem;margin:5px 0 0;color:#d4e5eb}
.wr-dark pre,.wr-dark textarea{background:transparent;color:#e3f5f3;font:14px/1.5 var(--mono);padding:5px 0;margin:4px 0 8px}
.wr-dark textarea{border:1px solid #69919d;border-radius:5px;resize:vertical;padding:8px;display:block;width:100%;min-height:140px}
.wr-dark textarea:focus-visible{outline-color:#79e5c9}
.wr-dark button{font-size:.83rem;min-height:34px;background:#132e37;color:#e3f5f3;border-color:#8fc0c6}
.wr-dark [data-check-record]{background:#99efd8;color:#132e37;border-color:#99efd8}
.wr-dark button:is(:hover,:focus-visible){border-color:white;outline-color:#79e5c9}
.wr-paper{display:none}
.top .fast-link{font-weight:600;line-height:1.4;text-decoration:none;display:inline-block;max-width:100%;padding:5px 9px;border-radius:6px;background:var(--tint);color:var(--accent)}
.top .fast-link:hover{text-decoration:underline}
@media screen and (max-width:750px){
 .top .fast-link{font-size:.84rem}
 .top .actions{width:100%;gap:6px}
 .top .actions a+button{margin-left:auto}
 .top .actions .fast-link{padding:7px}
}
.wr-delivery :is(td,th):nth-child(2){width:10%}
.wr-delivery :is(td,th):nth-child(4){width:43%}
.wr-run td:nth-child(4),.wr-plan td:nth-child(4){color:var(--bad)}
.wr-run :is(td,th):nth-child(3){width:27%}
.wr-budget{align-items:stretch;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr)}
.wr-budget>div:first-child{padding:12px 15px;background:var(--soft);border-radius:7px}
.wr-budget .num{color:var(--accent);font-size:1.15rem}
.wr-budget h3,.wr-budget p{margin:4px 0}
.wr-budget label{display:grid;gap:3px;font-size:.87rem}
.wr-budget input{display:block;width:100%;min-width:0;font:600 1.12rem var(--mono);padding:7px}
.wr-budget .wr-pair{margin:7px 0 10px}
.wr-budget .row button{font-size:.84rem}
.wr-budget [data-target]{font-weight:650;font-size:.93rem}
.wr-stages{gap:6px}
.wr-stages button{flex:1 1 90px;padding:8px}
.wr-plan th:first-child{width:12%}
.wr-plan th b,.wr-events code{color:var(--accent)}
.wr-plan tbody th b{font-size:1.25rem;font-family:var(--mono)}
.wr-release .wr-pair .wr-box:nth-child(2) h3{color:var(--bad)}
.wr-scope{grid-template-columns:minmax(0,1.42fr) minmax(0,1fr);align-items:center}
.wr-bars,.panel .wr-bars{padding:0;margin:3px 0 6px}
.wr-bars li,.wr-track-head{list-style:none;display:grid;grid-template-columns:1.05fr 1.5fr .5fr .8fr .8fr;align-items:center;gap:6px;padding:6px 0;text-align:right;font:500 .86rem var(--mono)}
.wr-track-head{font-family:inherit;font-size:.8rem;color:var(--muted);border-bottom:1px solid var(--line)}
.wr-bars b:first-child,.wr-track-head b{text-align:left}
.wr-track{height:15px;background:var(--soft);border-radius:2px;overflow:hidden}
.wr-track svg{display:block;width:100%;height:100%;fill:var(--accent)}
.wr-scope .wr-box .facts{margin:0}
.wr-events th:first-child{width:17%}
.wr-events tr>:nth-child(2){width:25%}
.wr-events tr>:nth-child(3){width:23%}
@media screen and (max-width:1120px){
 .wr-wire,.wr-scope,.wr-budget{grid-template-columns:1fr}
 .wr-options{grid-template-columns:1fr}
}
@media screen and (max-width:750px){
 .wr-probe,.wr-pair,.wr-options{grid-template-columns:1fr}
 .wr-probe output{text-align:left}
 .wr-end>a{margin-left:0}
 .wr-table,.wr-table tbody,.wr-table caption{display:block;width:100%}
 .wr-table thead{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
 .wr-table tr{display:block;padding:8px 0;border-top:1px solid var(--line)}
 .wr-table tr :is(td,th)[data-key],.wr-table tr :is(td,th)[data-key]:last-child{display:block;width:100%;padding:5px 8px 5px 32%;position:relative;min-height:30px;text-align:left;border:0}
 .wr-table tr [data-key]::before{content:attr(data-key);position:absolute;left:8px;width:27%;font-size:.8rem;font-weight:550;color:var(--muted)}
 .wr-table .wr-refs a{min-height:30px;display:inline-flex;align-items:center}
 .wr-table button,.wr-stages button{min-height:38px}
 .wr-budget .wr-pair{grid-template-columns:repeat(2,minmax(0,1fr))}
 .written .facts{display:grid;grid-template-columns:minmax(55px,22%) 1fr;gap:4px 8px}
 .wr-options .wr-box{max-width:100%}
 .wr-bits label{min-height:40px}
 .wr-bars li,.wr-track-head{font-size:.81rem;grid-template-columns:1.2fr .6fr 1fr 1fr;gap:4px}
 .wr-track-head>:nth-child(2){display:none}
 .wr-track{grid-row:2;grid-column:1/-1;height:7px}
 .wr-dark{padding:12px}
}
@media print{
 .wr-pair,.wr-wire,.wr-options,.wr-budget,.wr-scope{display:block}
 .wr-pair>section+section,.wr-wire>div,.written .wr-options .wr-box{margin-top:6px}
 .wr-box,.wr-dark,.wr-budget>div,.wr-pair>section,.wr-bars{break-inside:avoid}
 .wr-dark,.wr-dark pre,.wr-dark h3,.wr-dark p{background:white;color:black}
 .wr-table th,.wr-table td{font-size:9pt;padding:4px 5px}
 .wr-table button,.written button[aria-pressed]{display:inline!important;border:none;color:black;background:white;padding:0;min-height:0}
 .wr-paper{display:block}
 .wr-table [data-hit=true]>*{background:white;box-shadow:none}
 .wr-table caption,.written h3{break-after:avoid}
 .wr-funnel .wr-scope,.wr-funnel .wr-pair{display:grid;gap:9px}
 .wr-funnel .wr-pair>section+section{margin:0}
 .wr-funnel .wr-scope .facts{grid-template-columns:max-content 1fr;gap:4px 8px}
 .wr-examples>*+*{margin-top:6px}
 .wr-examples .wr-pair>section:not(.wr-box){padding:5px 9px}
 .wr-examples .facts{gap:3px 10px;margin:0}
 .wr-examples+.grid .panel{padding:7px}
 .wr-examples+.grid .panel>*+*{margin-top:5px}
 .wr-track svg{fill:#225d51}
 .wr-table thead{display:table-header-group}
}
`
