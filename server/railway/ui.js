// Page layout for the admin panel: login, a sidebar with every section, tables, small charts.
// Same look as the game ("Gece Apronu"): asphalt, signage yellow, Barlow.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Sidebar sections: [title, [[href, label, icon path], ...]]. */
export const NAV_GROUPS = [
  ['Analiz', [
    ['/overview', 'Genel bakış', 'M3 12h4l3-8 4 16 3-8h4'],
    ['/players', 'Oyuncular', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
    ['/levels', 'Bölüm sağlığı', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
    ['/funnels', 'Huniler', 'M3 4h18l-7 8v6l-4 2v-8z'],
    ['/sessions', 'Oturumlar', 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'],
    ['/economy', 'Ekonomi', 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],
    ['/revenue', 'Gelir ve kaynak', 'M3 3v18h18M7 15l4-4 3 3 6-6M20 8v4M20 8h-4'],
    ['/errors', 'Hatalar', 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  ]],
  ['İçerik', [
    ['/bots', 'Botlar', 'M12 2v3M8 9h.01M16 9h.01M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM9 14h6'],
    ['/releases', 'Yayınlar', 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7'],
    ['/groups', 'Şehirler', 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6'],
    ['/difficulty', 'Zorluk haritası', 'M3 17l5-6 4 4 4-7 5 9M3 21h18'],
    ['/cards', 'Kartpostallar', 'M3 5h18v14H3zM13 9h5M13 12h5M6 9h4v5H6z'],
    ['/daily', 'Günün bulmacası', 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M8 14h3v3H8z'],
    ['/challenge', 'Meydan okuma', 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z'],
    ['/gifts', 'Hediye gönder', 'M3 9h18v4H3zM5 13h14v8H5zM12 9v12M12 9c-1.5-3.5-5.5-3.5-5-1 .3 1.3 2.5 1 5 1zm0 0c1.5-3.5 5.5-3.5 5-1-.3 1.3-2.5 1-5 1z'],
    ['/shop', 'Mağaza', 'M4 9h16l-1.3 10.2a2 2 0 0 1-2 1.8H7.3a2 2 0 0 1-2-1.8zM8.5 9V7a3.5 3.5 0 0 1 7 0v2'],
  ]],
  ['Ayarlar', [
    ['/ads', 'Reklam ayarları', 'M3 5h18v12H3zM8 21h8M12 17v4M10 9l4 2-4 2z'],
    ['/streak', 'Seri ve bulmaca', 'M20 12l-8 8-9-9V4h7zM7.5 7.5h.01'],
    ['/notices', 'Duyurular', 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14'],
    ['/notify', 'Bildirimler', 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0'],
    ['/version', 'Sürüm kontrolü', 'M12 3v12M7 10l5 5 5-5M5 21h14'],
    ['/privacy', 'Veri silme', 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'],
  ]],
];
export const NAV = NAV_GROUPS.flatMap(([, items]) => items);
/** The phone's bottom bar: the pages used most, then "Menü" for the rest. */
const TABS = [['/overview', 'Genel'], ['/players', 'Oyuncular'], ['/levels', 'Bölümler'], ['/ads', 'Reklam']];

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
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const SUITCASE = 'M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 7h16v12H4zM9 11v4M15 11v4';
const MENU = 'M4 6h16M4 12h16M4 18h16';
const CLOSE = 'M6 6l12 12M18 6L6 18';
const BELL = 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0';
const brand = (tag = 'a') => `<${tag} class="brand" ${tag === 'a' ? 'href="/overview"' : ''}><i class="mark">${icon(SUITCASE)}</i>BAGGAGE <span>BELT</span></${tag}>`;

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

// A save that is refused ("…kaydedilmedi…") redirects back with the stored values, which would lose what was
// typed. Each post form's values are kept in sessionStorage on submit and put back after such a redirect;
// fields named in ?bad= (comma separated input names) are marked. Nothing is kept after a successful save.
const KEEP_SCRIPT = `<script>(function(){var K='bb-form',m=document.querySelector('main>.flash'),fail=m&&/kaydedilmedi/i.test(m.textContent);
var saved;try{saved=JSON.parse(sessionStorage.getItem(K)||'null')}catch(e){}sessionStorage.removeItem(K);
if(fail&&saved){var f=Array.prototype.find.call(document.querySelectorAll('form[method=post]'),function(x){return x.getAttribute('action')===saved.a});
if(f){saved.v.forEach(function(p){var els=f.querySelectorAll('[name="'+p[0].replace(/"/g,'')+'"]');els.forEach(function(el){if(el.type==='radio'||el.type==='checkbox')el.checked=p[1].indexOf(el.value)>=0;else if(el.type!=='file'&&el.type!=='hidden')el.value=p[1][0]})});
var names=saved.v.map(function(p){return p[0]});f.querySelectorAll('input[type=checkbox]').forEach(function(el){if(names.indexOf(el.name)<0)el.checked=false});
f.dispatchEvent(new Event('change',{bubbles:true}));
(new URLSearchParams(location.search).get('bad')||'').split(',').filter(Boolean).forEach(function(n,i){var el=f.querySelector('[name="'+n.replace(/"/g,'')+'"]');if(!el)return;el.setAttribute('aria-invalid','true');el.classList.add('invalid');if(i===0){var d=el.closest('details');if(d)d.open=true;el.focus()}})}}
document.addEventListener('submit',function(e){var f=e.target;if(!f.matches||!f.matches('form[method=post]')||f.getAttribute('action')==='/logout')return;var by={};new FormData(f).forEach(function(v,k){if(typeof v==='string')(by[k]=by[k]||[]).push(v)});
try{sessionStorage.setItem(K,JSON.stringify({a:f.getAttribute('action'),v:Object.keys(by).map(function(k){return[k,by[k]]})}))}catch(x){}})})();</script>`;
const KEEP_CSS = '<style>input.invalid,select.invalid{border-color:#ff6b6b!important;box-shadow:0 0 0 2px rgba(255,107,107,.25)}</style>';

export function page(path, title, body, { flash = '' } = {}) {
  const groups = NAV_GROUPS.map(([g, items]) => `<div class="navg"><p>${esc(g)}</p>${items
    .map(([href, label, d]) => `<a href="${href}" class="${path === href ? 'on' : ''}"${path === href ? ' aria-current="page"' : ''}>${icon(d)}${esc(label)}</a>`).join('')}</div>`).join('');
  const current = NAV.find(([href]) => href === path)?.[1] ?? title;
  const tabs = TABS.map(([href, label]) => {
    const d = NAV.find(([h]) => h === href)[2];
    return `<a href="${href}" class="${path === href ? 'on' : ''}">${icon(d)}${esc(label)}</a>`;
  }).join('');
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0A0D13"><title>${esc(testTitle(title))} · Baggage Belt</title><style>${CSS}</style>${IS_TEST_ENV ? TEST_CSS : ''}</head><body${IS_TEST_ENV ? ' class="testenv"' : ''}>${envStrip()}
<input type="checkbox" id="nav" aria-hidden="true" tabindex="-1">
<div class="shell">
<header class="mtop"><label for="nav" class="iconbtn" aria-label="Menüyü aç">${icon(MENU)}</label>${brand()}<span class="where">${esc(current)}</span></header>
<label for="nav" class="scrim" aria-hidden="true"></label>
<nav class="side" aria-label="Menü">${brand()}${groups}
<div class="foot"><form method="post" action="/logout"><button>Çıkış yap</button></form></div></nav>
<button type="button" id="bell" class="bell" aria-label="Uyarılar" aria-expanded="false" aria-controls="drawer">${icon(BELL)}<span class="badge" hidden></span></button>
<div id="dscrim" class="dscrim"></div>
<aside id="drawer" class="drawer" tabindex="-1" aria-label="Uyarılar"><div class="dhead"><b>Uyarılar</b><button type="button" class="iconbtn" data-close aria-label="Kapat">${icon(CLOSE)}</button></div><div id="dlist" class="dlist"><p class="muted">Yükleniyor…</p></div></aside>
<main>${flash ? `<div class="flash" role="status">${esc(flash)}</div>` : ''}${body}</main>
<nav class="tabs" aria-label="Kısayollar">${tabs}<label for="nav">${icon(MENU)}Menü</label></nav>
</div>${SCRIPT}${KEEP_CSS}${KEEP_SCRIPT}</body></html>`;
}

export function loginPage(error = '') {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0E121A"><title>${esc(testTitle('Giriş'))} · Baggage Belt</title><style>${CSS}</style>${IS_TEST_ENV ? TEST_CSS : ''}</head><body${IS_TEST_ENV ? ' class="testenv"' : ''}>${envStrip()}<div class="login">
<form method="post" action="/login">${brand('div')}<p class="muted" style="margin:-6px 0 4px">Yönetim paneli</p>
${error ? `<p class="bad" style="margin:0">${esc(error)}</p>` : ''}
<label>Şifre<input type="password" name="password" autocomplete="current-password" autofocus required></label>
<button class="primary" type="submit">Giriş yap</button></form></div></body></html>`;
}

/** A table: cols = [[key, label, fmt?]]. */
export function table(rows, cols, { empty = 'Henüz veri yok.' } = {}) {
  if (!rows.length) return `<p class="muted">${esc(empty)}</p>`;
  return `<div class="scroll"><table><thead><tr>${cols.map(([, l]) => `<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${cols.map(([k, , f]) => `<td>${f ? f(r[k], r) : esc(r[k] ?? '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export const cards = (items) => `<div class="cards">${items.map(([label, v]) => `<div class="card"><span>${esc(label)}</span><b>${esc(v ?? '–')}</b></div>`).join('')}</div>`;

/** A simple bar chart: points = [[label, value]]. */
export function bars(points) {
  if (!points.length) return '<p class="muted">Henüz veri yok.</p>';
  const max = Math.max(1, ...points.map(([, v]) => Number(v) || 0));
  return `<div class="bar${points.length > 16 ? ' many' : ''}${points.length > 8 ? ' n8' : ''}">${points.map(([l, v]) => `<div title="${esc(l)}: ${esc(v)}"><small>${esc(v)}</small><i style="--h:${((Number(v) || 0) / max).toFixed(3)}"></i><small>${esc(l)}</small></div>`).join('')}</div>`;
}

export const pct = (v) => (v === null || v === undefined ? '–' : `${v}%`);
