// Page layout for the admin panel: login, a sidebar with every section, tables, small charts.
// Same look as the game ("Gece Apronu"): asphalt, signage yellow, Barlow.
// Shared pieces (docs/design/panel-yenileme.md, part 3): toast, confirm window, save bar, tabs,
// badges, setting rows, number + unit, empty state, danger zone, filter bar, tables that turn
// into cards on a phone. Pages call these instead of writing their own HTML for them.
import { NAV_GROUPS, PHONE_TABS } from './terms.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export { NAV_GROUPS };
export const NAV = NAV_GROUPS.flatMap(([, items]) => items);
/** The phone's bottom bar: the pages used most, then "Menü" for the rest. */
const TABS = PHONE_TABS;

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700&family=Barlow+Condensed:wght@600;700&display=swap');
:root{
  --bg:#0E121A;--surface:#161C27;--raised:#1D2431;--hover:#232C3B;--line:#283142;--line2:#34405A;
  --text:#F4F1E8;--soft:#C9D0DC;--muted:#929CAE;
  --yellow:#FFC72C;--yellow-ink:#16130A;--red:#FF7360;--green:#43D693;--blue:#6CB4FF;
  --r:14px;--r-sm:10px;--side:252px;
  --cond:'Barlow Condensed',system-ui,sans-serif;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:Barlow,system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--text);font-size:15px;line-height:1.5;-webkit-font-smoothing:antialiased}
a{color:var(--yellow);text-underline-offset:3px}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.88em}
:focus-visible{outline:2px solid var(--yellow);outline-offset:2px;border-radius:6px}

/* ---- layout ---- */
.shell{display:grid;grid-template-columns:var(--side) minmax(0,1fr);min-height:100vh}
.side{background:#0A0D13;border-right:1px solid var(--line);position:sticky;top:0;height:100vh;display:flex;flex-direction:column;overflow-y:auto}
.brand{display:flex;align-items:center;gap:10px;font-family:var(--cond);font-weight:700;font-size:22px;letter-spacing:.05em;color:var(--text);text-decoration:none;padding:22px 20px 14px}
.brand span{color:var(--yellow)}
.brand .mark{width:30px;height:30px;border-radius:9px;background:var(--yellow);display:grid;place-items:center;flex:none}
.brand .mark svg{width:18px;height:18px;color:var(--yellow-ink)}
.navg{padding:6px 12px}
.navg p{margin:10px 10px 6px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#677186}
.navg a{display:flex;align-items:center;gap:12px;padding:9px 12px;border-radius:var(--r-sm);color:var(--soft);text-decoration:none;font-weight:600;font-size:14.5px;position:relative}
.navg a:hover{background:var(--raised);color:var(--text)}
.navg a.on{background:rgba(255,199,44,.12);color:var(--yellow)}
.navg a.on::before{content:"";position:absolute;left:-12px;top:8px;bottom:8px;width:3px;border-radius:0 3px 3px 0;background:var(--yellow)}
.navg svg,.tabs svg,.iconbtn svg{width:20px;height:20px;flex:none}
.side .foot{margin-top:auto;padding:16px 20px 22px;border-top:1px solid var(--line)}
.side .foot button{width:100%}
main{padding:32px 40px 72px;min-width:0;max-width:1440px}
.mtop,.tabs,.scrim,#nav{display:none}

/* ---- type ---- */
h1{font-family:var(--cond);font-weight:700;font-size:34px;line-height:1.05;letter-spacing:.02em;text-transform:uppercase;margin:0 0 6px}
h2{font-family:var(--cond);font-weight:700;font-size:20px;letter-spacing:.06em;text-transform:uppercase;margin:36px 0 12px;color:var(--soft)}
.panel>h2:first-child{margin-top:0}
.muted{color:var(--muted)}.small{font-size:13px}
p.muted.small{margin:-4px 0 12px;max-width:80ch}
.top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px 24px;flex-wrap:wrap;margin-bottom:22px}
.top>div:first-child{min-width:0;max-width:75ch}
.top p.muted{font-size:14px}

/* ---- surfaces ---- */
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px 15px;display:flex;flex-direction:column;gap:6px;min-width:0}
.card span{color:var(--muted);font-size:12.5px;font-weight:600;line-height:1.3}
.card b{font-family:var(--cond);font-size:32px;line-height:1;font-weight:700;letter-spacing:.01em;overflow-wrap:anywhere}
.cards .card:nth-child(-n+3){border-color:rgba(255,199,44,.28);background:linear-gradient(180deg,rgba(255,199,44,.07),rgba(255,199,44,0) 70%),var(--surface)}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:18px;margin-top:12px}
.flash{display:flex;gap:10px;align-items:flex-start;background:rgba(255,199,44,.1);border:1px solid rgba(255,199,44,.45);color:var(--text);border-radius:var(--r-sm);padding:12px 14px;margin-bottom:20px;font-weight:600}
.flash::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--yellow);margin-top:7px;flex:none}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr));gap:16px}
.kv{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;font-size:14px}.kv span{color:var(--muted)}
details.panel>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px}
details.panel>summary::-webkit-details-marker{display:none}
details.panel>summary::after{content:"";margin-left:auto;width:8px;height:8px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(45deg);transition:transform .15s}
details.panel[open]>summary::after{transform:rotate(-135deg)}
details.panel[open]>summary{margin-bottom:12px}
details.filters>summary .count{background:var(--yellow);color:var(--yellow-ink);border-radius:20px;padding:0 8px;font-size:12px;font-weight:700}

/* ---- tables ---- */
.scroll{max-height:72vh;overflow:auto;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);
  background:linear-gradient(90deg,var(--surface) 30%,rgba(22,28,39,0)) left/40px 100% no-repeat local,
    linear-gradient(270deg,var(--surface) 30%,rgba(22,28,39,0)) right/40px 100% no-repeat local,
    linear-gradient(90deg,rgba(0,0,0,.45),rgba(0,0,0,0)) left/14px 100% no-repeat scroll,
    linear-gradient(270deg,rgba(0,0,0,.45),rgba(0,0,0,0)) right/14px 100% no-repeat scroll,var(--surface)}
table{border-collapse:separate;border-spacing:0;width:100%;font-variant-numeric:tabular-nums;font-size:14px}
th,td{padding:10px 14px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}
tbody tr:last-child td{border-bottom:0}
th{color:var(--muted);font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;position:sticky;top:0;background:var(--raised);z-index:1}
th a{color:inherit;text-decoration:none}
td:first-child,th:first-child{text-align:left;position:sticky;left:0}
td:first-child{background:var(--surface);z-index:0}
th:first-child{z-index:2}
tbody tr:hover td{background:var(--hover)}
.bad{color:var(--red);font-weight:700}.good{color:var(--green);font-weight:700}
.tag{display:inline-block;padding:2px 8px;border-radius:6px;font-size:12px;font-weight:700;background:var(--raised);color:var(--soft);border:1px solid var(--line2);line-height:1.5}
.tag.red{background:rgba(255,115,96,.15);border-color:rgba(255,115,96,.4);color:var(--red)}
.tag.yellow{background:rgba(255,199,44,.14);border-color:rgba(255,199,44,.45);color:var(--yellow)}
.tag.green{background:rgba(67,214,147,.14);border-color:rgba(67,214,147,.4);color:var(--green)}

/* ---- forms ---- */
form.inline{display:inline}
input,select,textarea{font:inherit;color:var(--text);background:#0B0F16;border:1px solid var(--line2);border-radius:var(--r-sm);padding:9px 12px;min-height:42px;max-width:100%}
input:focus,select:focus,textarea:focus{border-color:var(--yellow);outline:none;box-shadow:0 0 0 3px rgba(255,199,44,.18)}
input[type=checkbox]{min-height:0;width:18px;height:18px;accent-color:var(--yellow)}
select{appearance:none;-webkit-appearance:none;padding-right:34px;background-image:linear-gradient(45deg,transparent 50%,var(--muted) 50%),linear-gradient(135deg,var(--muted) 50%,transparent 50%);background-position:calc(100% - 17px) 52%,calc(100% - 12px) 52%;background-size:5px 5px;background-repeat:no-repeat}
label{display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:var(--muted);font-weight:600}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end}
.checks{display:flex;gap:8px 16px;flex-wrap:wrap}
.checks label{flex-direction:row;align-items:center;gap:8px;color:var(--text);font-size:14px}
button,.btn{font:inherit;font-weight:700;border:1px solid var(--line2);border-radius:var(--r-sm);padding:9px 16px;min-height:42px;cursor:pointer;background:var(--raised);color:var(--text);text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:background .12s,transform .06s}
button:hover,.btn:hover{background:var(--hover)}
button:active,.btn:active{transform:translateY(1px)}
button.primary,.btn.primary{background:var(--yellow);border-color:var(--yellow);color:var(--yellow-ink)}
button.primary:hover,.btn.primary:hover{background:#FFD45C}
button.danger{background:rgba(255,115,96,.14);border-color:rgba(255,115,96,.5);color:var(--red)}
button.danger:hover{background:rgba(255,115,96,.24)}
button:disabled{opacity:.5;cursor:default}

/* ---- charts and level pictures ---- */
.bar{display:flex;align-items:flex-end;gap:4px;height:170px;padding-top:6px;overflow-x:auto}
.bar div{flex:1 0 18px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;min-width:18px;height:100%}
.bar i{display:block;width:100%;max-width:44px;height:calc(var(--h) * (100% - 36px));background:linear-gradient(180deg,#FFD45C,#E8A800);border-radius:5px 5px 2px 2px;min-height:2px}
.bar div:hover i{background:#FFE08A}
.bar small{font-size:10.5px;color:var(--muted);white-space:nowrap;line-height:1}
.bar small:first-child{color:var(--soft);font-weight:700}
.bar.many div:nth-child(even) small:last-child{visibility:hidden}
.tick{flex-direction:row;align-items:center;gap:10px;color:var(--text);font-size:14px;align-self:center;padding:8px 0}
.preview{margin:14px 0 8px;max-width:480px;border:1px solid var(--line);border-radius:var(--r-sm);overflow:hidden}
.preview td,.preview th{padding:7px 12px}
.lvsvg{width:100%;max-width:440px;display:block;background:#0B0F16;border-radius:12px}
.queue{display:flex;flex-wrap:wrap;gap:3px;margin-top:8px}.queue i{width:12px;height:12px;border-radius:3px;display:block}


/* ---- settings pages ---- */
.settings-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px;align-items:start}
.settings-grid>.panel,.side-stack>.panel{margin-top:0}
.side-stack{display:grid;gap:16px}
.card-h{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.card-h h2{margin:0;font-size:18px;color:var(--text)}
.setcard{padding:0!important;overflow:hidden}
.setcard .card-h{padding:18px 20px 0}
.setrow{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:16px 20px;border-top:1px solid var(--line)}
.setrow>div:first-child{display:flex;flex-direction:column;gap:3px;min-width:0}
.setrow b{font-size:15px}
.setrow span{color:var(--muted);font-size:13px}
.unit{display:flex;align-items:stretch;flex:none}
.unit input{width:96px;text-align:right;border-radius:var(--r-sm) 0 0 var(--r-sm);font-variant-numeric:tabular-nums;font-weight:700}
.unit em{font-style:normal;display:flex;align-items:center;padding:0 12px;background:var(--raised);border:1px solid var(--line2);border-left:0;border-radius:0 var(--r-sm) var(--r-sm) 0;color:var(--muted);font-size:13px;font-weight:600;min-width:86px}
.unit input:disabled{opacity:.45}
.ossw{display:inline-flex;background:#0B0F16;border:1px solid var(--line2);border-radius:var(--r-sm);padding:3px;flex:none}
.ossw a{display:block;padding:7px 16px;border-radius:7px;color:var(--soft);font-weight:700;font-size:14px;text-decoration:none}
.ossw a.on{background:var(--yellow);color:var(--yellow-ink)}
.tag.os-ios{background:rgba(108,180,255,.14);color:var(--blue)}
.tag.os-android{background:rgba(67,214,147,.14);color:var(--green)}
.card small{display:block;margin-top:4px;font-size:12px}
.seg{display:inline-flex;background:#0B0F16;border:1px solid var(--line2);border-radius:var(--r-sm);padding:3px;flex:none}
.seg label{flex-direction:row;cursor:pointer}
.seg input{position:absolute;opacity:0;pointer-events:none}
.seg span{display:block;padding:7px 18px;border-radius:7px;color:var(--soft);font-weight:700;font-size:14px}
.seg input:checked+span{background:var(--yellow);color:var(--yellow-ink)}
.seg input:focus-visible+span{outline:2px solid var(--yellow);outline-offset:2px}
.setfoot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:16px 20px;border-top:1px solid var(--line);background:rgba(255,255,255,.015)}
form.panel.danger-zone .setfoot,.panel .setfoot{margin:16px -18px -18px}
button.link{background:none;border:0;color:var(--muted);padding:0;min-height:0;font-weight:600;text-decoration:underline;text-underline-offset:3px}
button.link:hover{background:none;color:var(--text)}
p.big{font-size:17px;line-height:1.5;margin:0 0 10px}
p.big b{color:var(--yellow)}
.adstrip{display:grid;grid-template-columns:repeat(12,1fr);gap:5px}
.adstrip i{font-style:normal;display:grid;place-items:center;aspect-ratio:1;border-radius:7px;background:var(--raised);color:var(--soft);font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.adstrip i.ad{background:var(--yellow);color:var(--yellow-ink)}
.adstrip i.free{background:transparent;border:1px dashed var(--line2);color:var(--muted)}
.legend{display:flex;gap:16px;flex-wrap:wrap;margin:12px 0 8px;font-size:12.5px;color:var(--muted)}
.legend span{display:flex;align-items:center;gap:6px}
.legend i{width:12px;height:12px;border-radius:4px;background:var(--yellow);display:inline-block}
.legend i.free{background:transparent;border:1px dashed var(--line2)}
ul.notes{margin:0;padding-left:18px;color:var(--soft);font-size:14px;display:grid;gap:8px}
ol.steps{margin:0 0 16px;padding-left:20px;color:var(--soft);font-size:14px;display:grid;gap:6px}
.danger-zone{border-color:rgba(255,115,96,.35);background:linear-gradient(180deg,rgba(255,115,96,.05),rgba(255,115,96,0) 120px),var(--surface)}
.pidform{display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap}
.pidform label{flex:1 1 320px}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.02em}
.cards.mini{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.cards.mini .card{background:var(--raised);border-color:var(--line)}
.cards.mini .card:nth-child(-n+3){background:var(--raised);border-color:var(--line)}
.cards.mini .card b{font-size:24px}
.scroll.flat{border:0;border-radius:10px;background:transparent;max-height:none}
th.chk,td.chk{width:44px;text-align:center!important;padding-right:0}
.vertable td:nth-child(2),.vertable th:nth-child(2){text-align:left}
.inline-label{flex-direction:row;align-items:center;gap:10px;color:var(--soft);font-size:14px}
.inline-label input{width:90px;text-transform:uppercase}
@media (max-width:1100px){.settings-grid{grid-template-columns:1fr}}
.setcard .setfoot{margin:0!important}

/* ---- bots ---- */
.bots-grid{display:grid;gap:16px}
.bots-grid .panel{margin-top:0}
.bot{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:24px;align-items:start}
.bot .about{margin:0 0 14px;color:var(--soft);font-size:14px}
@media (max-width:1100px){.bot{grid-template-columns:1fr;gap:14px}}
table.ref td.hit{color:var(--green);font-weight:700}
table.ref tr.off td{opacity:.45}
table.ref tr.home td:first-child{font-weight:700}

/* ---- city groups ---- */
.groups{display:grid;gap:10px;margin:16px 0}
.grow{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--raised)}
.grow.locked{opacity:.65}
.ghead{display:flex;gap:10px;align-items:center;margin-bottom:10px}
.gctl{display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap}
.gctl label{min-width:170px}
.gctl .gen{margin-left:auto}
.grow details summary{cursor:pointer;color:var(--muted);margin-top:10px;font-size:12.5px}
.gprev{margin:10px 0 0;font-size:12.5px;display:flex;gap:4px 14px;flex-wrap:wrap}
.gprev b{color:var(--yellow)}
.bots3{font-variant-numeric:tabular-nums;color:var(--soft)}
@media (max-width:900px){.gctl label{flex:1 1 140px;min-width:0}.gctl .gen{margin-left:0;flex:1 1 100%}}
.cityform details[data-split]{padding:14px 20px;border-top:1px solid var(--line)}
.cityform details[data-split]>summary{cursor:pointer;color:var(--soft);font-weight:600}
.cityform details[data-split] .groups{margin:12px 0 4px}
.setrow.off{opacity:.4;pointer-events:none}
.dchart{position:relative;overflow-x:auto;padding-bottom:4px}
.dchart svg{display:block}
.dgrid{stroke:var(--line);stroke-width:1}
.dax{fill:var(--muted);font-size:11px;text-anchor:end}
.dhit{fill:transparent}
.dbar .dfill{fill:var(--blue)}
.dbar.est .dfill{fill:rgba(108,180,255,.12);stroke:var(--blue);stroke-width:1.5;stroke-dasharray:3 2}
.dbar:hover .dfill{filter:brightness(1.2)}
.dbar.warn .dfill{stroke:var(--red);stroke-width:2;stroke-dasharray:none}
.dnone{fill:transparent;stroke:var(--line2);stroke-dasharray:2 3}
.dwarn{fill:var(--red);color:var(--red);font-weight:800;font-size:14px;text-anchor:middle}
.dcity{stroke:var(--line2);stroke-width:2}
.dcname{fill:var(--text);font-size:12px;font-weight:700;text-anchor:middle}
.dcnum{fill:var(--muted);font-size:11px;text-anchor:middle}
.dtip{position:absolute;max-width:260px;background:var(--bg);border:1px solid var(--line2);border-radius:8px;padding:8px 10px;font-size:12.5px;color:var(--text);pointer-events:none;z-index:5}
.dlegend{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;color:var(--soft);margin:10px 0 0}
.dlegend .lg{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.dlegend .lg.m{background:var(--blue)}
.dlegend .lg.e{background:rgba(108,180,255,.12);border:1.5px dashed var(--blue)}
.dwarns{margin:0;padding-left:18px;display:grid;gap:6px}
.dchips{display:flex;flex-wrap:wrap;gap:6px}
.dchip{font-size:12px;border:1px solid var(--line2);border-radius:6px;padding:2px 8px;white-space:nowrap;color:var(--soft);background:rgba(108,180,255,calc(var(--s,0)*.045))}
.dchip b{color:var(--text)}
.dchip.est{border-style:dashed}
.dchip.warn{border-color:var(--red)}
${Array.from({length:10},(_,i)=>`.dchip.s${i+1}{--s:${i+1}}`).join('')}
.dscale td,.dscale th{text-align:center}
.dscale td.off{opacity:.35}
.autoopen{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 12px}
.autoopen p{max-width:820px}
.cfilter{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin:0 0 12px}
.cfilter label{flex:1 1 150px;min-width:0}
.cfilter [data-fcount]{flex:0 0 auto;padding-bottom:12px}
.lvjump{margin-left:6px;text-decoration:none}
.lvjump[hidden],table.clist tr[hidden]{display:none}
.stepno{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--yellow);color:var(--yellow-ink);font-size:14px;margin-right:10px;vertical-align:2px}
.nextbox{display:flex;flex-direction:column;gap:2px;border:1px solid rgba(255,199,44,.45);background:rgba(255,199,44,.08);border-radius:var(--r-sm);padding:12px 14px;margin:6px 0 4px}
.nextbox b{font-size:15px}
.csteps{display:inline-flex;gap:10px;flex-wrap:wrap;vertical-align:middle}
.cstep{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--muted);white-space:nowrap}
.cstep i{width:10px;height:10px;border-radius:50%;border:2px solid var(--line2);display:inline-block}
.cstep.half i{border-color:var(--yellow);background:linear-gradient(90deg,var(--yellow) 50%,transparent 50%)}
.cstep.half{color:var(--soft)}
.cstep.on i{border-color:var(--green);background:var(--green)}
.cstep.on{color:var(--text)}
.nextcell{display:flex;align-items:center;gap:10px}
.nexttext{white-space:normal;display:inline-block;min-width:150px;max-width:220px}
.nextcell .btn,.nextcell button{min-height:34px;padding:6px 12px;white-space:nowrap}
.lvtable th:nth-child(5),.lvtable td:nth-child(5),.lvtable th:nth-child(6),.lvtable td:nth-child(6){display:none}
.lvtable.showbots th:nth-child(5),.lvtable.showbots td:nth-child(5),.lvtable.showbots th:nth-child(6),.lvtable.showbots td:nth-child(6){display:table-cell}

.botline{display:flex;gap:6px 14px;flex-wrap:wrap;margin:10px 0 0;font-size:13px;color:var(--muted)}
.botline b{color:var(--text)}
.botline .judge{color:var(--yellow)}
.botline .judge b{color:var(--yellow)}

.gprog{margin-top:12px;border:1px solid rgba(255,199,44,.45);background:rgba(255,199,44,.08);border-radius:10px;padding:10px 12px}
.gprog.done{border-color:rgba(67,214,147,.45);background:rgba(67,214,147,.08)}
.gbar{height:6px;border-radius:4px;background:var(--line);overflow:hidden;margin-bottom:8px}
.gbar i{display:block;height:100%;background:var(--yellow);transition:width .4s}
.gprog.done .gbar i{background:var(--green)}
.gtext{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px}
.gtext span{flex:1;min-width:200px}
.flash a{margin-left:auto}

/* ---- notices ---- */
.nf-body{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:20px;padding:16px 20px}
.langrow{display:grid;gap:6px;margin-bottom:14px}
.langrow b{font-size:13px;color:var(--soft)}
.langrow textarea{resize:vertical;min-height:70px}
.nf-side{display:grid;gap:12px;align-content:start}
.nf-side input:not([type]),.nf-side input[type=datetime-local]{width:100%}
.phone{border:1px solid var(--line2);border-radius:28px;padding:10px;background:#07090D;max-width:240px;display:grid;gap:10px;justify-items:center}
.phone-in{width:100%;aspect-ratio:9/15;border-radius:20px;background:linear-gradient(180deg,#1A2030,#0E121A);display:grid;place-items:center;padding:14px}
.pv-card{background:#1F2633;border-radius:16px;padding:16px;text-align:center;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.pv-card b{display:block;font-family:var(--cond);font-size:20px;letter-spacing:.03em;text-transform:uppercase;margin-bottom:6px;overflow-wrap:anywhere}
.pv-card p{margin:0 0 14px;color:var(--soft);font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.pv-btn{display:block;background:var(--yellow);color:var(--yellow-ink);border-radius:10px;padding:10px;font-weight:700;font-family:var(--cond);text-transform:uppercase}
@media (max-width:1100px){.nf-body{grid-template-columns:1fr}}

.notifrow{align-items:flex-start}
.nctl{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;flex:none}
.langgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:10px}
.langgrid input{width:100%}
.setrow details summary{cursor:pointer;color:var(--muted);margin-top:8px}
.notif-preview{display:grid;gap:8px}
.np{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.07);border-radius:14px;padding:10px 12px;backdrop-filter:blur(8px)}
.np i{width:30px;height:30px;border-radius:8px;background:var(--yellow);flex:none}
.np div{flex:1;min-width:0;display:flex;flex-direction:column}
.np b{font-size:13px}.np span{font-size:13px;color:var(--soft);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.np small{color:var(--muted);font-size:11px;align-self:flex-start}
@media (max-width:900px){.nctl{width:100%}}

/* ---- login ---- */
.login{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(60% 50% at 50% 0,rgba(255,199,44,.12),transparent 70%),var(--bg)}
.login form{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:30px 28px;width:min(380px,100%);display:flex;flex-direction:column;gap:16px;box-shadow:0 24px 60px rgba(0,0,0,.4)}
.login .brand{padding:0;font-size:26px}
.login button{min-height:48px}

/* ---- tablet and phone ---- */
@media (max-width:1100px){main{padding:28px 28px 64px}}
@media (max-width:900px){
  .shell{display:block}
  .mtop{display:flex;align-items:center;gap:10px;position:sticky;top:0;z-index:30;padding:10px 12px;padding-top:max(10px,env(safe-area-inset-top));background:rgba(10,13,19,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
  .mtop .brand{padding:0 4px;font-size:19px}
  .mtop .brand .mark{width:28px;height:28px}
  .mtop .where{margin-left:auto;color:var(--muted);font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .iconbtn{display:inline-grid;place-items:center;width:42px;height:42px;border-radius:var(--r-sm);color:var(--text);cursor:pointer;flex:none}
  .iconbtn:active{background:var(--raised)}
  .side{position:fixed;z-index:50;top:0;left:0;bottom:0;width:min(300px,86vw);height:auto;transform:translateX(-102%);transition:transform .22s ease;box-shadow:24px 0 60px rgba(0,0,0,.5);padding-bottom:env(safe-area-inset-bottom)}
  .side .brand{padding-top:max(22px,calc(env(safe-area-inset-top) + 12px))}
  .navg a{padding:12px;font-size:15.5px}
  .scrim{display:block;position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .2s}
  #nav:checked~.shell .side{transform:none}
  #nav:checked~.shell .scrim{opacity:1;pointer-events:auto}
  main{padding:18px 16px calc(92px + env(safe-area-inset-bottom))}
  .tabs{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;z-index:30;left:0;right:0;bottom:0;background:rgba(10,13,19,.94);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-top:1px solid var(--line);padding:6px 4px max(6px,env(safe-area-inset-bottom))}
  .tabs a,.tabs label{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 2px;color:var(--muted);text-decoration:none;font-size:11px;font-weight:700;letter-spacing:.01em;cursor:pointer;border-radius:10px}
  .tabs a.on{color:var(--yellow)}
  .tabs svg{width:22px;height:22px}
  h1{font-size:27px}
  h2{font-size:18px;margin:30px 0 10px}
  .top{margin-bottom:16px;align-items:stretch}
  .top>form,.top>form label,.top select{width:100%}
  .cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .card{padding:12px 14px}
  .card b{font-size:26px}
  .panel{padding:14px;border-radius:12px}
  .scroll{max-height:none;border-radius:12px;margin:0 -2px}
  th,td{padding:9px 12px;font-size:13.5px}
  input,select,textarea{font-size:16px;min-height:44px}
  button,.btn{min-height:44px}
  .row>label{flex:1 1 140px}
  .row>button,.row>.btn{flex:1 1 auto}
  .panel>form.row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end}
  .panel>form.row>label>input,.panel>form.row>label>select{width:100%}
  .panel>form.row>button,.panel>form.row>.btn,.panel>form.row>span,.panel>form.row>input[type=hidden]+button{grid-column:1/-1}
  .panel>form.row.stack{grid-template-columns:1fr}
  .bar{height:150px;gap:3px}
  .bar div{flex-basis:12px;min-width:12px}
  .bar.n8 div:nth-child(even) small:last-child{visibility:hidden}
  .bar.n8 small:first-child{font-size:9.5px}
  .lvsvg{max-width:none}
  .setrow{flex-direction:column;align-items:stretch;gap:10px;padding:14px 16px}
  .setcard .card-h{padding:16px 16px 0}
  .unit input{flex:1;width:auto}
  .seg{align-self:flex-start}
  .setfoot{padding:14px 16px}
  .panel .setfoot{margin:14px -14px -14px}
  .cards.mini{grid-template-columns:repeat(3,minmax(0,1fr))}
  .cards.mini .card b{font-size:20px}
  .adstrip{grid-template-columns:repeat(8,1fr)}
  .inline-label{flex-wrap:wrap}
}
.bell{position:fixed;top:18px;right:22px;z-index:40;width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;background:var(--raised);border:1px solid var(--line2);color:var(--text)}
.bell svg{width:20px;height:20px}
.bell .badge{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--line2);color:var(--text);font-size:12px;font-weight:700;line-height:20px;text-align:center}
.bell .badge.yellow{background:var(--yellow);color:var(--yellow-ink)}
.bell .badge.red{background:var(--red);color:#1A0B08}
.bell .badge[hidden]{display:none}
.dscrim{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60;opacity:0;pointer-events:none;transition:opacity .2s}
.dscrim.on{opacity:1;pointer-events:auto}
.drawer{position:fixed;top:0;right:0;bottom:0;width:min(420px,92vw);z-index:61;background:var(--surface);border-left:1px solid var(--line);transform:translateX(100%);transition:transform .22s ease;display:flex;flex-direction:column;outline:none}
.drawer.on{transform:none}
.dhead{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid var(--line)}
.dhead b{font-size:18px}
.dlist{overflow:auto;padding:14px 16px;display:grid;gap:10px;align-content:start}
.ditem{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--raised);display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.ditem.red{border-color:rgba(255,115,96,.5)}
.ditem.yellow{border-color:rgba(255,199,44,.45)}
.ditem.done{border-color:rgba(67,214,147,.45)}
.ditem p{margin:0;color:var(--soft);font-size:14px;line-height:1.45}
.ditem .btn{min-height:36px;padding:6px 12px;margin-top:4px}
main .top{padding-right:56px}
@media (max-width:900px){.bell{top:max(8px,env(safe-area-inset-top));right:10px;width:40px;height:40px;min-height:40px}.mtop{padding-right:58px}main .top{padding-right:0}}
@media (max-width:380px){.cards{gap:8px}.card b{font-size:23px}}
/* ---- shared components (panel-yenileme part 3) ---- */
:root{--faint:#677186}
.b{display:inline-flex;align-items:center;gap:4px;padding:1px 8px;border-radius:6px;font-size:12px;font-weight:700;background:var(--raised);color:var(--soft);border:1px solid var(--line2);line-height:1.6;white-space:nowrap;vertical-align:middle}
.b.green{background:rgba(67,214,147,.14);border-color:rgba(67,214,147,.4);color:var(--green)}
.b.yellow{background:rgba(255,199,44,.14);border-color:rgba(255,199,44,.45);color:var(--yellow)}
.b.red{background:rgba(255,115,96,.15);border-color:rgba(255,115,96,.4);color:var(--red)}
.b.info{background:transparent;border-color:rgba(108,180,255,.5);color:var(--blue)}
.b svg{width:12px;height:12px}
.ph{display:flex;justify-content:space-between;align-items:flex-start;gap:12px 20px;flex-wrap:wrap;margin-bottom:18px;padding-right:56px}
.ph>div:first-child{min-width:0;max-width:78ch}
.ph h1{margin:0 0 4px}
.ph p{margin:0;color:var(--muted);font-size:14px}
.ph .act{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.tabsbar{display:flex;gap:2px;border-bottom:1px solid var(--line);margin:-4px 0 20px;overflow-x:auto;scrollbar-width:none}
.tabsbar a{padding:10px 14px;color:var(--muted);font-weight:700;font-size:14px;border-bottom:2px solid transparent;margin-bottom:-1px;text-decoration:none;white-space:nowrap}
.tabsbar a:hover{color:var(--text)}
.tabsbar a.on{color:var(--text);border-bottom-color:var(--yellow)}
.tabsbar a small{color:var(--faint);font-weight:600;margin-left:5px}
.srow{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;padding:14px 20px;border-top:1px solid var(--line)}
.srow>.sl{flex:1 1 55%;min-width:0;display:flex;flex-direction:column;gap:2px}
.srow>.sl b{font-size:15px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.srow>.sl .help{color:var(--muted);font-size:13px}
.srow>.sl .def{color:var(--faint);font-size:12px}
.srow>.sl .chg{width:7px;height:7px;border-radius:50%;background:var(--yellow);display:inline-block}
.srow>.ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end;flex:0 1 auto}
.srow.dim>.sl{opacity:.5}
.srow.dim>.ctl{opacity:.6}
.srow .dimnote{display:none;color:var(--faint);font-size:12px}
.srow.dim .dimnote{display:block}
.srow.wide{flex-direction:column;align-items:stretch}
.srow.wide>.ctl{justify-content:flex-start}
.setcard>.card-h .b{margin-left:auto}
.setcard+.setcard,.setcard+form,.stack>*+*{margin-top:16px}
.stack{display:flex;flex-direction:column}
.unit.sm input{width:76px;min-height:34px;padding:4px 10px}.unit.sm em{min-width:0;font-size:12px;padding:0 8px}
.seg.sm span{padding:3px 10px;font-size:12.5px}
button.sm,.btn.sm{min-height:32px;padding:4px 12px;font-size:12.5px}
.seg.danger input:checked+span{background:var(--red);color:#1A0B08}
.savebar{display:flex;align-items:center;gap:10px 12px;flex-wrap:wrap;padding:12px 16px;background:#11161F;border:1px solid var(--line2);border-radius:var(--r);margin-top:16px;position:sticky;bottom:12px;z-index:20;box-shadow:0 -8px 24px rgba(0,0,0,.35)}
.savebar .msg{flex:1 1 240px;color:var(--muted);font-size:13.5px}
.savebar .btns{display:flex;gap:8px;flex-wrap:wrap;margin-left:auto}
.savebar .msg b{color:var(--yellow)}
.savebar .msg .n{display:none}
.savebar.dirty .msg .n{display:inline}
.savebar.dirty .msg .z{display:none}
.savebar:not(.dirty) button.save{opacity:.5}
.savebar button.ghost,.btn.ghost{background:transparent}
.toasts{position:fixed;top:16px;right:76px;z-index:80;display:flex;flex-direction:column;gap:10px;width:min(420px,calc(100vw - 32px))}
.toast{display:flex;gap:12px;align-items:flex-start;border-radius:12px;padding:12px 14px;background:#141A24;border:1px solid var(--line2);box-shadow:0 10px 30px rgba(0,0,0,.45);font-size:14px;font-weight:600;transition:opacity .3s,transform .3s}
.toast.hide{opacity:0;transform:translateY(-8px)}
.toast i{width:22px;height:22px;border-radius:50%;flex:none;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:13px}
.toast.ok{border-left:4px solid var(--green)}.toast.ok i{background:var(--green);color:#06140d}
.toast.err{border-left:4px solid var(--red)}.toast.err i{background:var(--red);color:#1a0b08}
.toast.info{border-left:4px solid var(--blue)}.toast.info i{background:var(--blue);color:#06111f}
.toast p{margin:0;flex:1;overflow-wrap:anywhere}
.toast button{min-height:0;padding:0 4px;background:none;border:0;color:var(--muted);font-size:18px;line-height:1}
.toast a{margin-left:auto}
.modal-scrim{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:16px}
.modal-scrim[hidden]{display:none}
.modal{width:460px;max-width:100%;background:#141A24;border:1px solid var(--line2);border-top:3px solid var(--red);border-radius:16px;padding:20px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.modal.calm{border-top-color:var(--yellow)}
.modal h3{margin:0 0 8px;font-family:var(--cond);font-size:22px;letter-spacing:.04em;text-transform:uppercase}
.modal p{margin:0 0 14px;color:var(--soft);font-size:14px;white-space:pre-line}
.modal label{margin-bottom:14px}
.modal input{width:100%}
.modal .acts{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}
.empty{border:1px dashed var(--line2);border-radius:var(--r);padding:22px 20px;text-align:center;color:var(--soft);display:flex;flex-direction:column;align-items:center;gap:6px}
.empty b{font-size:15px;color:var(--text)}
.empty span{color:var(--muted);font-size:13.5px;max-width:60ch}
.empty .btn,.empty button{margin-top:6px}
.dz{margin-top:24px}
.dz>.card-h h2{color:var(--red)}
.dz .srow:first-of-type{border-top:0}
.fbar{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:10px 12px;margin:-4px 0 18px}
.fbar .grp{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fbar .lbl{font-size:12px;color:var(--muted);font-weight:700}
.fbar .grp.na{opacity:.45}
.fbar .grp.na .lbl::after{content:" · bu sayfada kullanılmaz";font-weight:600}
.fbar select,.fbar input{min-height:36px;padding:5px 10px}
.fbar select{padding-right:30px}
.fbar .ossw a{padding:5px 12px}
.fbar form{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.legend .b{margin-right:2px}
.help-box h2{font-size:17px;margin:0 0 10px}
details.more{margin-top:16px}
details.more>summary{cursor:pointer;color:var(--soft);font-weight:700;list-style:none;display:flex;align-items:center;gap:8px}
details.more>summary::-webkit-details-marker{display:none}
details.more>summary::before{content:"";width:7px;height:7px;border-right:2px solid var(--muted);border-bottom:2px solid var(--muted);transform:rotate(-45deg);transition:transform .15s}
details.more[open]>summary::before{transform:rotate(45deg)}
details.more[open]>summary{margin-bottom:12px}
.idc{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;letter-spacing:.02em}
.copy{min-height:0;padding:2px 6px;font-size:12px;margin-left:4px;background:none;border:1px solid var(--line2);color:var(--muted)}
td .nm{font-weight:700;color:var(--text);text-decoration:none}
td a.nm::after{content:" ›";color:var(--yellow)}
tr.grp td{background:#121823!important;color:var(--soft);font-family:var(--cond);font-size:15px;letter-spacing:.06em;text-transform:uppercase;font-weight:700;padding:8px 14px}
tr.grp td small{color:var(--faint);font-family:Barlow,system-ui,sans-serif;letter-spacing:0;text-transform:none;font-weight:600;margin-left:6px}
.rowact{display:inline-flex;gap:6px;justify-content:flex-end}
.iconb{min-height:32px;width:32px;padding:0;border-radius:8px;background:transparent;color:var(--muted)}
.iconb.red{color:var(--red);border-color:rgba(255,115,96,.4)}
.iconb svg{width:16px;height:16px}
.attn{border:1px solid rgba(255,199,44,.45);background:linear-gradient(180deg,rgba(255,199,44,.08),rgba(255,199,44,.02));border-radius:var(--r);padding:6px 10px 6px 16px;margin-bottom:16px}
.attn.red{border-color:rgba(255,115,96,.5);background:linear-gradient(180deg,rgba(255,115,96,.08),rgba(255,115,96,.02))}
.attn .it{display:flex;align-items:center;gap:12px;padding:8px 0;flex-wrap:wrap}
.attn .it+.it{border-top:1px solid rgba(255,199,44,.18)}
.attn .it p{margin:0;flex:1 1 260px;font-size:14px}
.attn .it p b{display:block}
.attn .it p span{color:var(--muted);font-size:13px}
[hidden]{display:none!important}
.fbar3{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin:0 0 18px;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r)}
.fbar3 .fb{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fbar3 .fl{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.fbar3 .fb.off{opacity:.45}.fbar3 .fb.off .fv{font-size:13px;color:var(--soft)}.fbar3 .fb.off small{font-size:11px;color:var(--muted)}
.fbar3 select{min-height:34px;padding:4px 28px 4px 10px;font-size:13px}.fbar3 .fdates{gap:6px;align-items:center}.fbar3 .fdates input{min-height:34px;padding:4px 8px;font-size:13px;width:auto}
.ossw.sm a{padding:5px 11px;font-size:12.5px}
.steps3{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;margin-bottom:16px}
.steps3>*{padding:14px 18px;background:var(--surface);text-decoration:none;color:var(--text);display:flex;flex-direction:column;gap:2px}
.steps3>*+*{border-left:1px solid var(--line)}
.steps3 button{border:0;border-radius:0;text-align:left;cursor:pointer;min-height:0;font:inherit;box-shadow:none}.steps3 button:hover{background:var(--hover)}.steps3 button.has b{color:var(--yellow)}.steps3 button span{font-size:12.5px;color:var(--muted)}
.steps3>a:hover{background:var(--hover)}
.steps3>.on{box-shadow:inset 0 -3px 0 var(--yellow)}
.steps3 b{display:flex;align-items:center;gap:8px;font-family:var(--cond);font-size:17px;letter-spacing:.05em;text-transform:uppercase}
.steps3 b i{width:22px;height:22px;border-radius:50%;background:var(--yellow);color:var(--yellow-ink);font-style:normal;display:grid;place-items:center;font-size:13px}
.steps3 span{color:var(--muted);font-size:13px}
@media (max-width:900px){
  .ph{padding-right:0}
  .mtop .where{display:none}
  .srow{flex-direction:column;align-items:stretch;gap:10px;padding:14px 16px}
  .srow>.ctl{justify-content:flex-start}
  .toasts{top:auto;bottom:calc(84px + env(safe-area-inset-bottom));right:16px}
  .savebar{bottom:calc(76px + env(safe-area-inset-bottom));padding:10px 12px}
  .steps3{grid-template-columns:1fr}
  .steps3>*+*{border-left:0;border-top:1px solid var(--line)}
}
/* Tables become a list of cards on a phone (3.8): every cell shows its column name. */
@media (max-width:720px){
  .savebar:not(.dirty) .msg,.savebar:not(.dirty) [data-revert]{display:none}
  .savebar:not(.dirty){padding-top:8px;padding-bottom:8px}
  .scroll.cardable{max-height:none;border:0;background:none;overflow:visible}
  .cardable table,.cardable tbody,.cardable tr,.cardable td{display:block;width:100%}
  .cardable thead{display:none}
  .cardable tr{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:8px 12px;margin-bottom:10px}
  .cardable tr.grp{background:none;border:0;padding:6px 0 0;margin:6px 0 4px}
  .cardable tr.grp td{background:none!important;padding:0}
  .cardable td{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:5px 0;border:0;white-space:normal;text-align:right;position:static;background:none!important}
  .cardable td:first-child{font-size:15px;font-weight:700;padding-bottom:7px;margin-bottom:3px;border-bottom:1px solid var(--line);justify-content:flex-start;text-align:left}
  .cardable td[data-label]:not(:first-child)::before{content:attr(data-label);color:var(--muted);font-size:12.5px;font-weight:600;text-align:left;flex:none;max-width:55%}
  .cardable td:empty,.cardable td.hidem{display:none}
  .cardable tbody tr:hover td{background:none}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const SUITCASE = 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 7h16v12H4zM9 11v4M15 11v4';
const MENU = 'M4 6h16M4 12h16M4 18h16';
const CLOSE = 'M6 6l12 12M18 6L6 18';
const BELL = 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0';
const brand = (tag = 'a') => `<${tag} class="brand" ${tag === 'a' ? 'href="/overview"' : ''}><i class="mark">${icon(SUITCASE)}</i>TUG <span>&amp; TAG</span></${tag}>`;

// Small helpers: Escape closes the phone menu; the players' filters start open on wide screens.
const SCRIPT = `<script>
addEventListener('keydown',function(e){if(e.key==='Escape'){var n=document.getElementById('nav');if(n)n.checked=false}});
if(matchMedia('(min-width:901px)').matches)document.querySelectorAll('details[data-wide-open]').forEach(function(d){d.open=true});
(function(){var b=document.getElementById('bell'),d=document.getElementById('drawer'),s=document.getElementById('dscrim'),list=document.getElementById('dlist'),badge=b&&b.querySelector('.badge');if(!b)return;
  var L={red:'Acil',yellow:'Yakında',done:'Yapıldı',info:'Bilgi'};
  function esc(x){return String(x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function open(v){d.classList.toggle('on',v);s.classList.toggle('on',v);b.setAttribute('aria-expanded',v?'true':'false');if(v)d.focus()}
  b.addEventListener('click',function(){open(!d.classList.contains('on'))});s.addEventListener('click',function(){open(false)});
  d.querySelector('[data-close]').addEventListener('click',function(){open(false)});
  addEventListener('keydown',function(e){if(e.key==='Escape')open(false)});
  fetch('/alerts',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(j){var it=j.items||[];
    var n=it.filter(function(x){return x.level==='red'||x.level==='yellow'}).length;badge.textContent=n||it.length;badge.hidden=!it.length;badge.className='badge'+(it.some(function(x){return x.level==='red'})?' red':n?' yellow':'');
    list.innerHTML=it.length?it.map(function(x){return '<div class="ditem '+x.level+'"><span class="tag '+(x.level==='info'?'':x.level==='done'?'green':x.level)+'">'+L[x.level]+'</span><b>'+esc(x.title)+'</b><p>'+esc(x.text)+'</p>'+(x.href?'<a class="btn" href="'+esc(x.href)+'">'+esc(x.link||'Git')+' →</a>':'')+'</div>'}).join(''):'<p class="muted">Şu an dikkat edilecek bir şey yok.</p>';
  }).catch(function(){list.innerHTML='<p class="muted">Uyarılar yüklenemedi.</p>'});
})();
</script>`;

/**
 * Not the live panel (Railway sets RAILWAY_ENVIRONMENT_NAME; PANEL_ENV overrides it): every page,
 * the login too, carries a loud "TEST ORTAMI" strip and a [TEST] tab title, so the two panels are
 * never mixed up. Nothing shows on production or on a computer without either variable.
 */
const ENV_NAME = process.env.PANEL_ENV ?? process.env.RAILWAY_ENVIRONMENT_NAME ?? '';
export const IS_TEST_ENV = ENV_NAME !== '' && !/^prod(uction)?$/i.test(ENV_NAME);
const TEST_CSS = `<style>.envstrip{position:sticky;top:0;z-index:70;height:30px;display:flex;align-items:center;justify-content:center;gap:10px;
background:repeating-linear-gradient(135deg,#FF7A1A 0 18px,#F25C05 18px 36px);color:#160A00;font:800 13px/1 var(--cond,system-ui);letter-spacing:.14em;text-transform:uppercase}
.envstrip small{font-weight:700;letter-spacing:.04em;text-transform:none;opacity:.85}
body.testenv .side{top:30px;height:calc(100vh - 30px)}body.testenv .mtop{top:30px}body.testenv .bell{top:48px}</style>`;
const envStrip = () => (IS_TEST_ENV ? `<div class="envstrip" role="note">TEST ORTAMI · ${esc(ENV_NAME)} <small>Oyunculara gitmez. Canlı panel ayrı.</small></div>` : '');
const testTitle = (t) => (IS_TEST_ENV ? `[TEST] ${t}` : t);

// A refused save (an error toast: ?kind=err) redirects back with the stored values, which would lose what was
// typed. Each post form's values are kept in sessionStorage on submit and put back after such a redirect;
// fields named in ?bad= (comma separated input names) are marked. Nothing is kept after a successful save.
// Runs after UX_SCRIPT: the save bar has already taken the server's values as its start, so what is put back
// here counts as unsaved and leaving the page warns.
const KEEP_SCRIPT = `<script>(function(){var K='bb-form',fail=!!document.querySelector('#toasts .toast.err');
var saved;try{saved=JSON.parse(sessionStorage.getItem(K)||'null')}catch(e){}sessionStorage.removeItem(K);
if(fail&&saved){var f=Array.prototype.find.call(document.querySelectorAll('form[method=post]'),function(x){return x.getAttribute('action')===saved.a});
if(f){saved.v.forEach(function(p){var els=f.querySelectorAll('[name="'+p[0].replace(/"/g,'')+'"]');els.forEach(function(el){if(el.type==='radio'||el.type==='checkbox')el.checked=p[1].indexOf(el.value)>=0;else if(el.type!=='file'&&el.type!=='hidden')el.value=p[1][0]})});
var names=saved.v.map(function(p){return p[0]});f.querySelectorAll('input[type=checkbox]').forEach(function(el){if(names.indexOf(el.name)<0)el.checked=false});
f.dispatchEvent(new Event('change',{bubbles:true}));
(new URLSearchParams(location.search).get('bad')||'').split(',').filter(Boolean).forEach(function(n,i){var el=f.querySelector('[name="'+n.replace(/"/g,'')+'"]');if(!el)return;el.setAttribute('aria-invalid','true');el.classList.add('invalid');var d=el.closest('details');if(d)d.open=true;if(i===0)el.focus()})}}
document.addEventListener('submit',function(e){var f=e.target;if(!f.matches||!f.matches('form[method=post]')||f.getAttribute('action')==='/logout')return;var by={};new FormData(f).forEach(function(v,k){if(typeof v==='string')(by[k]=by[k]||[]).push(v)});
try{sessionStorage.setItem(K,JSON.stringify({a:f.getAttribute('action'),v:Object.keys(by).map(function(k){return[k,by[k]]})}))}catch(x){}})})();</script>`;
const KEEP_CSS = '<style>input.invalid,select.invalid{border-color:#ff6b6b!important;box-shadow:0 0 0 2px rgba(255,107,107,.25)}</style>';

// Toasts, the confirm window, save bars, "fill with defaults", dependent rows, copy buttons.
const UX_SCRIPT = `<script>(function(){
var D=document;
function q(s,r){return (r||D).querySelector(s)}function qa(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))}
// Toasts: success and info leave after 5 s; an error stays until closed.
qa('#toasts .toast').forEach(function(t){var x=q('button',t);if(x)x.addEventListener('click',function(){t.remove()});
  if(!t.classList.contains('err'))setTimeout(function(){t.classList.add('hide');setTimeout(function(){t.remove()},350)},5000)});
// Confirm window: data-confirm on a button, link or form. data-confirm-word asks to type a word first;
// data-confirm-ok names the button; data-confirm-tone="calm" for a yellow (not red) window; data-confirm-if="field"
// asks only when that field is filled and changed, and puts its value in place of {v}.
var scrim=q('#modal'),box=scrim&&q('.modal',scrim),pending=null;
function ask(el,go){var t=(el.getAttribute('data-confirm')||'Emin misin?').replace('{v}',el._v||''),w=el.getAttribute('data-confirm-word'),ok=el.getAttribute('data-confirm-ok')||'Evet, devam et',title=el.getAttribute('data-confirm-title')||'Onay';
  if(w==='{v}')w=el._v||'';else if(w==='{v4}')w=(el._v||'').slice(0,4).toLocaleUpperCase('tr-TR');
  box.className='modal'+(el.getAttribute('data-confirm-tone')==='calm'?' calm':'');
  q('h3',box).textContent=title;q('p',box).textContent=t;var lab=q('label',box),inp=q('input',box),btn=q('[data-ok]',box);
  btn.textContent=ok;btn.className=el.getAttribute('data-confirm-tone')==='calm'?'primary':'danger';
  lab.hidden=!w;inp.value='';q('span',lab).textContent=w?('Onaylamak için '+w+' yaz'):'';btn.disabled=!!w;
  inp.oninput=function(){btn.disabled=inp.value.trim().toLocaleUpperCase('tr-TR')!==String(w).toLocaleUpperCase('tr-TR')};
  pending=go;scrim.hidden=false;(w?inp:btn).focus()}
function close(){scrim.hidden=true;pending=null}
if(scrim){q('[data-cancel]',box).addEventListener('click',close);scrim.addEventListener('click',function(e){if(e.target===scrim)close()});
  q('[data-ok]',box).addEventListener('click',function(){var g=pending;close();if(g)g()});
  q('input',box).addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var b=q('[data-ok]',box);if(!b.disabled)b.click()}});
  addEventListener('keydown',function(e){if(e.key==='Escape'&&!scrim.hidden)close()})}
D.addEventListener('submit',function(e){var f=e.target,b=e.submitter,el=b&&b.hasAttribute('data-confirm')?b:f.hasAttribute('data-confirm')?f:null;
  if(el&&el.hasAttribute('data-confirm-if')){var fi=f.elements[el.getAttribute('data-confirm-if')];if(!fi||fi.value.trim()===''||fi.value===fi.defaultValue)el=null;else el._v=fi.value.trim()}
  if(!el||!scrim||f.dataset.ok==='1'){f.dataset.ok='';return}
  e.preventDefault();e.stopImmediatePropagation();ask(el,function(){f.dataset.ok='1';if(f.requestSubmit)f.requestSubmit(b||undefined);else f.submit()})},true);
D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-confirm]');if(!a||!scrim)return;e.preventDefault();ask(a,function(){location.href=a.href})});
// Hand-written tables in a .cardable wrapper: label each cell from its column head, for the phone card view.
qa('.cardable table').forEach(function(t){var h=qa('thead th',t).map(function(th){return th.textContent.trim()});if(!h.length)return;
  qa('tbody tr',t).forEach(function(tr){var i=0;qa('td',tr).forEach(function(td){if(!td.hasAttribute('data-label')&&h[i])td.setAttribute('data-label',h[i]);i+=td.colSpan||1})})});
// Save bar: counts the fields that differ from the page as it opened; warns before leaving unsaved.
qa('form[data-savebar]').forEach(function(f){var bar=q('.savebar',f)||q('.savebar[data-for="'+f.id+'"]');if(!bar)return;
  function snap(){var o={};qa('input,select,textarea',f).concat(f.id?qa('[form="'+f.id+'"]'):[]).forEach(function(el){if(!el.name||el.type==='hidden'||el.type==='submit')return;var k=el.name+(el.type==='radio'?'':'#'+(o[el.name+'#n']=(o[el.name+'#n']||0)+1));
    if(el.type==='radio'){if(el.checked)o[k]=el.value;else if(!(k in o))o[k]=''}else if(el.type==='checkbox')o[k]=el.checked?'1':'';else o[k]=el.value});return o}
  var first=snap(),sent=false;f._first=first;
  function count(){var now=snap(),n=0;Object.keys(now).forEach(function(k){if(k.slice(-2)!=='#n'&&now[k]!==first[k])n++});
    bar.classList.toggle('dirty',n>0);var c=q('[data-count]',bar);if(c)c.textContent=n+' değişiklik';return n}
  f.addEventListener('input',count);f.addEventListener('change',count);
  var r=q('[data-revert]',bar);if(r)r.addEventListener('click',function(){f.reset();f.dispatchEvent(new Event('change',{bubbles:true}));count()});
  f.addEventListener('submit',function(){sent=true});
  addEventListener('beforeunload',function(e){if(!sent&&count()>0){e.preventDefault();e.returnValue=''}});
  count()});
// "Varsayılana dön": data-fill='{"name":"value",…}' fills the form (after a confirm); saving is still a Kaydet press.
qa('[data-fill]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();var f=b.form||b.closest('form');
  ask(b,function(){var m=JSON.parse(b.getAttribute('data-fill'));Object.keys(m).forEach(function(n){qa('[name="'+n+'"]',f).forEach(function(el){if(el.type==='radio')el.checked=String(el.value)===String(m[n]);else if(el.type==='checkbox')el.checked=!!m[n]&&m[n]!=='0';else el.value=m[n]})});
    f.dispatchEvent(new Event('change',{bubbles:true}))})})});
// Rows that depend on another field: data-dim-when="name=value" dims the row while it holds.
function dims(){qa('[data-dim-when]').forEach(function(r){var p=r.getAttribute('data-dim-when').split('='),f=r.closest('form')||D;
  var el=qa('[name="'+p[0]+'"]',f).filter(function(x){return x.type!=='radio'||x.checked})[0];r.classList.toggle('dim',!!el&&el.value===p[1])})}
D.addEventListener('change',dims);dims();
// Copy buttons.
D.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-copy]');if(!b)return;e.preventDefault();
  if(navigator.clipboard)navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function(){var t=b.textContent;b.textContent='Kopyalandı';setTimeout(function(){b.textContent=t},1200)})});
})();</script>`;
const MODAL = `<div id="modal" class="modal-scrim" hidden><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mtitle"><h3 id="mtitle">Onay</h3><p></p><label hidden><span></span><input autocomplete="off" autocapitalize="characters"></label><div class="acts"><button type="button" data-cancel>Vazgeç</button><button type="button" data-ok class="danger">Evet, devam et</button></div></div></div>`;

/** A refused save, a warning or plain news: from ?kind= when the action set it, else read from the message. */
export function flashKind(msg, kind = '') {
  if (['ok', 'err', 'info'].includes(kind)) return kind;
  if (!msg) return '';
  if (/kaydedilmedi|gönderilmedi|yüklenmedi|yayınlanmadı|eklenmedi|silinmedi|üretilmedi|açılmadı|başlatılmadı|değiştirilmedi|olmalı|geçersiz|gerekli|okunamadı|bulunamadı|yazılmadı|seçilmedi|yalnızca artabilir|zaten|olamaz|izin yok|hata/i.test(msg)) return 'err';
  if (/sürüyor|sıraya|başladı|bekliyor|durduruldu/i.test(msg)) return 'info';
  return 'ok';
}
/** The flash options a page passes to page(): its message and kind from the address. */
export const flashOf = (url) => ({ flash: url.searchParams.get('msg') ?? '', kind: url.searchParams.get('kind') ?? '' });
const TOAST_ICON = { ok: '✓', err: '!', info: 'i' };

export function page(path, title, body, { flash = '', kind = '' } = {}) {
  const groups = NAV_GROUPS.map(([g, items]) => `<div class="navg"><p>${esc(g)}</p>${items
    .map(([href, label, d]) => `<a href="${href}" class="${path === href ? 'on' : ''}"${path === href ? ' aria-current="page"' : ''}>${icon(d)}${esc(label)}</a>`).join('')}</div>`).join('');
  const current = NAV.find(([href]) => href === path)?.[1] ?? title;
  const tabs = TABS.map(([href, label]) => {
    const d = NAV.find(([h]) => h === href)[2];
    return `<a href="${href}" class="${path === href ? 'on' : ''}">${icon(d)}${esc(label)}</a>`;
  }).join('');
  const k = flashKind(flash, kind);
  const toast = flash ? `<div class="toast ${k}" role="${k === 'err' ? 'alert' : 'status'}"><i aria-hidden="true">${TOAST_ICON[k]}</i><p>${esc(flash)}</p><button type="button" aria-label="Kapat">×</button></div>` : '';
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0A0D13"><title>${esc(testTitle(title))} · Tug &amp; Tag</title><style>${CSS}</style>${IS_TEST_ENV ? TEST_CSS : ''}</head><body${IS_TEST_ENV ? ' class="testenv"' : ''}>${envStrip()}
<input type="checkbox" id="nav" aria-hidden="true" tabindex="-1">
<div class="shell">
<header class="mtop"><label for="nav" class="iconbtn" aria-label="Menüyü aç">${icon(MENU)}</label>${brand()}<span class="where">${esc(current)}</span></header>
<label for="nav" class="scrim" aria-hidden="true"></label>
<nav class="side" aria-label="Menü">${brand()}${groups}
<div class="foot"><form method="post" action="/logout"><button>Çıkış yap</button></form></div></nav>
<button type="button" id="bell" class="bell" aria-label="Uyarılar" aria-expanded="false" aria-controls="drawer">${icon(BELL)}<span class="badge" hidden></span></button>
<div id="dscrim" class="dscrim"></div>
<aside id="drawer" class="drawer" tabindex="-1" aria-label="Uyarılar"><div class="dhead"><b>Uyarılar</b><button type="button" class="iconbtn" data-close aria-label="Kapat">${icon(CLOSE)}</button></div><div id="dlist" class="dlist"><p class="muted">Yükleniyor…</p></div></aside>
<div id="toasts" class="toasts">${toast}</div>
<main>${body}</main>
<nav class="tabs" aria-label="Kısayollar">${tabs}<label for="nav">${icon(MENU)}Menü</label></nav>
</div>${MODAL}${SCRIPT}${KEEP_CSS}${UX_SCRIPT}${KEEP_SCRIPT}</body></html>`;
}

export function loginPage(error = '') {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0E121A"><title>${esc(testTitle('Giriş'))} · Tug &amp; Tag</title><style>${CSS}</style>${IS_TEST_ENV ? TEST_CSS : ''}</head><body${IS_TEST_ENV ? ' class="testenv"' : ''}>${envStrip()}<div class="login">
<form method="post" action="/login">${brand('div')}<p class="muted" style="margin:-6px 0 4px">Yönetim paneli</p>
${error ? `<p class="bad" style="margin:0">${esc(error)}</p>` : ''}
<label>Şifre<input type="password" name="password" autocomplete="current-password" autofocus required></label>
<button class="primary" type="submit">Giriş yap</button></form></div></body></html>`;
}

/**
 * A table: cols = [[key, label, fmt?, opts?]]. On a phone it becomes a list of cards (3.8): the first
 * column is the card's title, the others carry their column name. opts.cls sets a cell class
 * ("hidem" hides it on a phone, "l" aligns left).
 */
export function table(rows, cols, { empty: none = 'Henüz veri yok.', cardable = true, cls = '' } = {}) {
  if (!rows.length) return typeof none === 'string' && !none.startsWith('<') ? `<p class="muted">${esc(none)}</p>` : none;
  return `<div class="scroll${cardable ? ' cardable' : ''}"><table${cls ? ` class="${cls}"` : ''}><thead><tr>${cols.map(([, l, , o]) => `<th${o?.cls ? ` class="${o.cls}"` : ''}>${esc(l)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${cols.map(([k, l, f, o]) => `<td data-label="${esc(l)}"${o?.cls ? ` class="${o.cls}"` : ''}>${f ? f(r[k], r) : esc(r[k] ?? '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export const cards = (items) => `<div class="cards">${items.map(([label, v, sub]) => `<div class="card"><span>${esc(label)}</span><b>${esc(v ?? '–')}</b>${sub ? `<small class="muted">${esc(sub)}</small>` : ''}</div>`).join('')}</div>`;

/** A simple bar chart: points = [[label, value]]. */
export function bars(points) {
  if (!points.length) return '<p class="muted">Henüz veri yok.</p>';
  const max = Math.max(1, ...points.map(([, v]) => Number(v) || 0));
  return `<div class="bar${points.length > 16 ? ' many' : ''}${points.length > 8 ? ' n8' : ''}">${points.map(([l, v]) => `<div title="${esc(l)}: ${esc(v)}"><small>${esc(v)}</small><i style="--h:${((Number(v) || 0) / max).toFixed(3)}"></i><small>${esc(l)}</small></div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- numbers, dates (3.14)
const TZ = 'Europe/Istanbul';
const nf0 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const parts = (d) => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((p) => [p.type, p.value]));
const asDate = (v) => (v instanceof Date ? v : typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(v));
export const fmt = {
  /** 12.500 */
  num: (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? '–' : nf0.format(Number(v))),
  /** %45, %4,5 (a decimal only under 10) */
  pct: (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? '–' : `%${(Math.abs(Number(v)) < 10 ? nf1 : nf0).format(Number(v))}`),
  /** $15,96 */
  usd: (v) => (v === null || v === undefined || Number.isNaN(Number(v)) ? '–' : `${Number(v) < 0 ? '−' : ''}$${nf2.format(Math.abs(Number(v)))}`),
  /** 17 Ara 2026 (the year left out when it is this year, unless full) */
  date: (v, full = false) => { if (v === null || v === undefined || v === '') return '–'; const d = asDate(v); if (Number.isNaN(+d)) return String(v); const p = parts(d), y = parts(new Date()).year; return `${Number(p.day)} ${MONTHS[p.month - 1]}${full || p.year !== y ? ` ${p.year}` : ''}`; },
  /** 17 Ara, 14:05 (Istanbul time) */
  dateTime: (v, full = false) => { if (v === null || v === undefined || v === '') return '–'; const d = asDate(v); if (Number.isNaN(+d)) return String(v); const p = parts(d); return `${fmt.date(d, full)}, ${p.hour}:${p.minute}`; },
  /** A calendar day kept as YYYY-MM-DD (no time zone): 17 Ara 2026 */
  day: (s, full = false) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s ?? '')); if (!m) return String(s ?? '–'); return `${Number(m[3])} ${MONTHS[m[2] - 1]}${full || m[1] !== parts(new Date()).year ? ` ${m[1]}` : ''}`; },
  /** 3 sa önce / dün 14:05 / 17 Ara, 14:05 */
  rel: (v) => { if (!v) return '–'; const d = asDate(v), s = (Date.now() - d) / 1000; if (s < 60) return 'az önce'; if (s < 3600) return `${Math.floor(s / 60)} dk önce`; if (s < 86400) return `${Math.floor(s / 3600)} sa önce`; if (s < 172800) { const p = parts(d); return `dün ${p.hour}:${p.minute}`; } return fmt.dateTime(d); },
};
export const pct = fmt.pct;

// ---------------------------------------------------------------- components (part 3)
const attrs = (o = {}) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');

/** A badge (3.9): green = players see it, yellow = waiting, red = problem, grey = neutral, info = a label. */
export const badge = (kind, text, title) => `<span class="b${kind ? ` ${kind}` : ''}"${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</span>`;
/** "1.2+": only the game's 1.2 and later use it. */
export const since = (v) => badge('info', `${v}+`, `Yalnızca oyunun ${v} ve sonraki sürümleri kullanır.`);

/** Page head (3.1): title, one line on what the page is for, one main action on the right, tabs under it. */
export function header(title, desc = '', { actions = '', tabs = '' } = {}) {
  return `<div class="ph"><div><h1>${esc(title)}</h1>${desc ? `<p>${desc}</p>` : ''}</div>${actions ? `<div class="act">${actions}</div>` : ''}</div>${tabs}`;
}

/** In-page tabs (2.4): items = [[key, label, count?]]; the first is the default (no ?tab=). */
export function tabs(base, items, active, keep = {}) {
  const href = (key) => { const q = new URLSearchParams(keep); if (key) q.set('tab', key); const t = q.toString(); return `${base}${t ? `?${t}` : ''}`; };
  return `<nav class="tabsbar" aria-label="Sekmeler">${items.map(([key, label, n], i) => {
    const on = (active || items[0][0]) === key || (!active && i === 0);
    return `<a href="${href(i === 0 ? '' : key)}" class="${on ? 'on' : ''}"${on ? ' aria-current="page"' : ''}>${esc(label)}${n !== undefined && n !== null ? `<small>${esc(n)}</small>` : ''}</a>`;
  }).join('')}</nav>`;
}
/** The tab a page was opened on, if it is one of its own. */
export const tabOf = (url, keys) => { const t = url.searchParams.get('tab') ?? ''; return keys.includes(t) ? t : keys[0]; };

/** Two or more choices in one control (3.5): options = [[value, label]]. Sends exactly the value given. */
export function seg(name, value, options, { sm = false, form, disabled = false, id, cls = '' } = {}) {
  return `<span class="seg${sm ? ' sm' : ''}${cls ? ` ${cls}` : ''}" role="radiogroup">${options.map(([v, label], i) => `<label><input type="radio" name="${esc(name)}" value="${esc(v)}"${String(v) === String(value) ? ' checked' : ''}${attrs({ form, disabled, id: i === 0 ? id : undefined })}><span>${esc(label)}</span></label>`).join('')}</span>`;
}
/** Açık | Kapalı (3.5), sending onValue / offValue as the form did before. */
export const toggle = (name, on, { onValue = '1', offValue = '0', labels = ['Açık', 'Kapalı'], ...o } = {}) => seg(name, on ? onValue : offValue, [[onValue, labels[0]], [offValue, labels[1]]], o);

/** A number with its unit (3.4). */
export function numField({ name, value, unit = '', min, max, step, form, disabled, required, sm = false, id, extra = {} }) {
  return `<span class="unit${sm ? ' sm' : ''}"><input type="number" inputmode="${step && String(step).includes('.') ? 'decimal' : 'numeric'}" name="${esc(name)}" value="${esc(value ?? '')}"${attrs({ min, max, step: step ?? 1, form, disabled, required, id, ...extra })}>${unit ? `<em>${esc(unit)}</em>` : ''}</span>`;
}

/** A setting row (3.3): name, one line on what it does, default and limits, the control on the right. */
export function settingRow({ label, help = '', def = '', control = '', changed = false, dimWhen, dimNote = '', wide = false, id, cls = '' }) {
  return `<div class="srow${wide ? ' wide' : ''}${cls ? ` ${cls}` : ''}"${attrs({ 'data-dim-when': dimWhen, id })}><div class="sl"><b>${label}${changed ? `<i class="chg" title="Varsayılandan farklı"></i>` : ''}</b>${help ? `<span class="help">${help}</span>` : ''}${def ? `<span class="def">${def}</span>` : ''}${dimNote ? `<span class="dimnote">${esc(dimNote)}</span>` : ''}</div><div class="ctl">${control}</div></div>`;
}
/** "Varsayılan 8 · 1–500 arası" */
export const defLine = (def, min, max, unit = '') => [def !== undefined && def !== null && def !== '' ? `Varsayılan ${esc(def)}${unit ? ` ${esc(unit)}` : ''}` : '', min !== undefined && max !== undefined ? `${fmt.num(min)}–${fmt.num(max)} arası` : ''].filter(Boolean).join(' · ');

/** A settings card (3.2): one subject, one title, at most one badge. */
export const setCard = (title, rows, { badge: b = '', id, cls = '' } = {}) => `<section class="panel setcard${cls ? ` ${cls}` : ''}"${id ? ` id="${esc(id)}"` : ''}><div class="card-h"><h2>${esc(title)}</h2>${b}</div>${rows}</section>`;

/** The save bar (3.6): one per form, sticks to the bottom, counts changes. */
export function saveBar({ note, button = 'Kaydet', name, value, extra = '', revert = true } = {}) {
  const n = note ?? 'Oyuncular bir sonraki açılışta alır.';
  return `<div class="savebar"><span class="msg"><span class="z">Değişiklik yok. ${esc(n)}</span><span class="n"><b data-count>0 değişiklik</b> kaydedilmedi. ${esc(n)}</span></span><span class="btns">${extra}${revert ? '<button type="button" class="ghost" data-revert>Vazgeç</button>' : ''}<button class="primary save"${attrs({ name, value })}>${esc(button)}</button></span></div>`;
}
/** "Varsayılana dön" for a save bar: fills the form with defaults after a confirm; saving is still Kaydet. */
export const resetButton = (defaults, text = 'Varsayılana dön') => `<button type="button" class="ghost" data-fill="${esc(JSON.stringify(defaults))}" data-confirm="Formdaki bütün değerler varsayılana dönsün mü? Kaydet'e basmadan hiçbir şey değişmez." data-confirm-tone="calm" data-confirm-ok="Varsayılanları doldur" data-confirm-title="Varsayılana dön">${esc(text)}</button>`;

/** Empty state (3.12): what is missing, why, what to do. */
export const empty = ({ title, why = '', action = '' }) => `<div class="empty"><b>${esc(title)}</b>${why ? `<span>${why}</span>` : ''}${action}</div>`;

/** Danger zone (3.11): the red-edged box at the end of a page. */
export const dangerZone = (inner, title = 'Tehlikeli alan') => `<section class="panel setcard danger-zone dz"><div class="card-h"><h2>${esc(title)}</h2></div>${inner}</section>`;

/** The "Bilmen gerekenler" box (3.10). items: list of HTML strings, or one HTML block. */
export const helpBox = (items, title = 'Bilmen gerekenler') => `<section class="panel help-box"><h2>${esc(title)}</h2>${Array.isArray(items) ? `<ul class="notes">${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : items}</section>`;

/** A short id with a copy button (3.8). */
export const shortId = (id, n = 8) => (id ? `<span class="idc" title="${esc(id)}">${esc(String(id).slice(0, n))}…</span><button type="button" class="copy" data-copy="${esc(id)}" aria-label="Kimliği kopyala">kopyala</button>` : '–');

/** A collapsed "Gelişmiş" block. */
export const more = (summary, inner, open = false) => `<details class="more"${open ? ' open' : ''}><summary>${esc(summary)}</summary>${inner}</details>`;

/**
 * The filter bar of the analysis pages (3.13): date · platform · version, always in this order. A filter
 * the page does not use stays visible but faded. date: {from, to} or null; os: '' | 'ios' | 'android' or
 * null; versions: [{v, n}] or null.
 */
export function filterBar(url, { date = null, os = null, versions = null } = {}) {
  const keep = (drop) => { const q = new URLSearchParams(url.searchParams); drop.forEach((k) => q.delete(k)); return q; };
  const off = (label, what) => `<span class="fb off" title="Bu sayfada kullanılmaz"><span class="fl">${esc(label)}</span><span class="fv">${esc(what)}</span><small>bu sayfada kullanılmaz</small></span>`;
  const iso = (d) => d.toISOString().slice(0, 10);
  let dateHtml = off('Tarih', 'Son 24 saat ve 14 gün');
  if (date) {
    const t = iso(new Date());
    const quick = [7, 14, 30, 90].map((n) => { const f = iso(new Date(Date.now() - (n - 1) * 86400000)); const q = keep(['from', 'to']); q.set('from', f); q.set('to', t); return `<a class="${f === date.from && t === date.to ? 'on' : ''}" href="${url.pathname}?${q}">${n} gün</a>`; }).join('');
    const hidden = [...keep(['from', 'to']).entries()].map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('');
    dateHtml = `<span class="fb"><span class="fl">Tarih</span><span class="ossw sm">${quick}</span><form method="get" class="row fdates">${hidden}<input type="date" name="from" value="${esc(date.from)}" aria-label="Başlangıç"><span>–</span><input type="date" name="to" value="${esc(date.to)}" aria-label="Bitiş"><button class="sm">Göster</button></form></span>`;
  }
  let osHtml = off('Platform', 'Tümü');
  if (os !== null) {
    const link = (k) => { const q = keep(['p']); q.set('os', k); return `${url.pathname}?${q}`; };
    osHtml = `<span class="fb"><span class="fl">Platform</span><nav class="ossw sm" aria-label="Platform">${[['', 'Tümü'], ['ios', 'iOS'], ['android', 'Android']].map(([k, l]) => `<a href="${esc(link(k))}" class="${k === os ? 'on' : ''}"${k === os ? ' aria-current="true"' : ''}>${esc(l)}</a>`).join('')}</nav></span>`;
  }
  let vHtml = off('Sürüm', 'Tümü');
  if (versions) {
    const cur = url.searchParams.get('v') ?? '';
    const hidden = [...keep(['v']).entries()].map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('');
    vHtml = `<span class="fb"><span class="fl">Sürüm</span><form method="get">${hidden}<select name="v" onchange="this.form.submit()" aria-label="Sürüm"><option value="">Tümü</option>${versions.map((r) => `<option value="${esc(r.v)}"${r.v === cur ? ' selected' : ''}>${esc(r.v)} (${fmt.num(r.n)} kayıt)</option>`).join('')}</select></form></span>`;
  }
  return `<div class="fbar fbar3" role="group" aria-label="Süzgeç">${dateHtml}${osHtml}${vHtml}</div>`;
}

/** The attention box at the top of a page: items = [{title, text, href, link, level}]. */
export const attention = (items, title = 'Dikkat') => (items.length ? `<div class="attn${items.some((i) => i.level === 'red') ? ' red' : ''}"><h2 class="small" style="margin:6px 0 0;font-size:12px;color:var(--yellow)">${esc(title)}</h2>${items.map((i) => `<div class="it"><p><b>${esc(i.title)}</b>${i.text ? `<span>${esc(i.text)}</span>` : ''}</p>${i.href ? `<a class="btn" href="${esc(i.href)}">${esc(i.link || 'Git')} →</a>` : ''}</div>`).join('')}</div>` : '');
