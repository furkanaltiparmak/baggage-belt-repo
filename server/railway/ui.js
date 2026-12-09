// Page layout for the admin panel: login, a sidebar with every section, tables, small charts.
// Same look as the game ("Gece Apronu"): asphalt, signage yellow, Barlow.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const NAV = [
  ['/overview', 'Genel bakış', 'M3 12h4l3-8 4 16 3-8h4'],
  ['/players', 'Oyuncular', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
  ['/levels', 'Bölüm sağlığı', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  ['/funnels', 'Huniler', 'M3 4h18l-7 8v6l-4 2v-8z'],
  ['/sessions', 'Oturumlar', 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z'],
  ['/economy', 'Ekonomi', 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],
  ['/cards', 'Kartpostallar', 'M3 5h18v14H3zM13 9h5M13 12h5M6 9h4v5H6z'],
  ['/groups', 'Şehirler', 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6'],
  ['/editor', 'Bölüm düzenleyici', 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4'],
  ['/ads', 'Reklam ayarları', 'M3 5h18v12H3zM8 21h8M12 17v4M10 9l4 2-4 2z'],
  ['/releases', 'Yayınlar', 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7'],
  ['/privacy', 'Veri silme', 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'],
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700&family=Barlow+Condensed:wght@600;700&display=swap');
*{box-sizing:border-box}
body{margin:0;font-family:Barlow,system-ui,-apple-system,sans-serif;background:#161B26;color:#F4F1E8;font-size:15px}
a{color:#FFC72C}
.shell{display:grid;grid-template-columns:240px 1fr;min-height:100vh}
nav.side{background:#10141C;border-right:1px solid #283142;padding:20px 12px;display:flex;flex-direction:column;gap:4px;position:sticky;top:0;height:100vh}
.brand{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:24px;letter-spacing:.04em;padding:4px 10px 18px}
.brand span{color:#FFC72C}
nav.side a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:10px;color:#C3CAD6;text-decoration:none;font-weight:600}
nav.side a:hover{background:#1F2633;color:#F4F1E8}
nav.side a.on{background:#FFC72C;color:#111318}
nav.side svg{width:20px;height:20px;flex:none}
nav.side .sp{flex:1}
main{padding:28px 32px 60px;min-width:0}
h1{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:34px;letter-spacing:.03em;text-transform:uppercase;margin:0 0 6px}
h2{font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:22px;letter-spacing:.05em;text-transform:uppercase;margin:32px 0 10px;color:#C3CAD6}
.muted{color:#A9B2C3}.small{font-size:13px}
.top{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
.card{background:#1F2633;border-radius:14px;padding:14px 16px}
.card b{display:block;font-family:'Barlow Condensed',sans-serif;font-size:32px;line-height:1.1}
.card span{color:#A9B2C3;font-size:13px}
.panel{background:#1F2633;border-radius:14px;padding:16px;margin-top:12px}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:14px}
th,td{padding:8px 10px;border-bottom:1px solid #283142;text-align:right;white-space:nowrap}
th{color:#FFC72C;font-family:'Barlow Condensed',sans-serif;font-size:15px;letter-spacing:.05em;text-transform:uppercase;position:sticky;top:0;background:#1F2633}
td:first-child,th:first-child{text-align:left}
tr:hover td{background:#232B39}
.scroll{max-height:70vh;overflow:auto;border-radius:10px}
.bad{color:#FF8A76;font-weight:700}.good{color:#7BD9A6;font-weight:700}
.tag{display:inline-block;padding:1px 7px;border-radius:5px;font-size:12px;font-weight:700;background:#283142;color:#C3CAD6}
.tag.red{background:#E5533C;color:#fff}.tag.yellow{background:#FFC72C;color:#111318}.tag.green{background:#2FB37A;color:#fff}
form.inline{display:inline}
input,select,textarea{font:inherit;color:#F4F1E8;background:#10141C;border:1px solid #39445A;border-radius:8px;padding:8px 10px}
label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#A9B2C3;font-weight:600}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end}
.checks{display:flex;gap:10px;flex-wrap:wrap}
.checks label{flex-direction:row;align-items:center;gap:6px;color:#F4F1E8}
button,.btn{font:inherit;font-weight:700;border:0;border-radius:10px;padding:10px 16px;cursor:pointer;background:#283142;color:#F4F1E8;text-decoration:none;display:inline-block}
button.primary,.btn.primary{background:#FFC72C;color:#111318;box-shadow:0 3px 0 #B88A00}
button.danger{background:#E5533C;color:#fff}
button:disabled{opacity:.5;cursor:default}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:16px}
.lvsvg{width:100%;max-width:420px;display:block;background:#10141C;border-radius:12px}
.queue{display:flex;flex-wrap:wrap;gap:3px;margin-top:8px}.queue i{width:12px;height:12px;border-radius:3px;display:block}
.kv{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:14px}.kv span{color:#A9B2C3}
.flash{background:#1A1E10;border:1px solid #FFC72C;border-radius:10px;padding:10px 14px;margin-bottom:16px}
.bar{display:flex;align-items:flex-end;gap:3px;height:140px;padding-top:8px}
.bar div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;min-width:0}
.bar i{display:block;width:100%;background:#FFC72C;border-radius:4px 4px 0 0;min-height:1px}
.bar small{font-size:10px;color:#A9B2C3;white-space:nowrap}
.login{min-height:100vh;display:grid;place-items:center}
.login form{background:#1F2633;border-radius:18px;padding:28px;width:340px;display:flex;flex-direction:column;gap:14px}
.login .brand{padding:0;font-size:30px}
@media (max-width:800px){.shell{grid-template-columns:1fr}nav.side{position:static;height:auto;flex-direction:row;flex-wrap:wrap}.brand{width:100%}main{padding:18px}}
`;

const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

export function page(path, title, body, { flash = '' } = {}) {
  const nav = NAV.map(([href, label, d]) => `<a href="${href}" class="${path === href ? 'on' : ''}">${icon(d)}${esc(label)}</a>`).join('');
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Baggage Belt</title><style>${CSS}</style></head><body><div class="shell">
<nav class="side" aria-label="Menü"><div class="brand">BAGGAGE <span>BELT</span></div>${nav}<span class="sp"></span>
<form method="post" action="/logout"><button style="width:100%">Çıkış</button></form></nav>
<main>${flash ? `<div class="flash">${esc(flash)}</div>` : ''}${body}</main></div></body></html>`;
}

export function loginPage(error = '') {
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Giriş · Baggage Belt</title><style>${CSS}</style></head><body><div class="login">
<form method="post" action="/login"><div class="brand">BAGGAGE <span>BELT</span></div><p class="muted" style="margin:0">Yönetim paneli</p>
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

export const cards = (items) => `<div class="cards">${items.map(([label, v]) => `<div class="card"><b>${esc(v ?? '–')}</b><span>${esc(label)}</span></div>`).join('')}</div>`;

/** A simple bar chart: points = [[label, value]]. */
export function bars(points) {
  if (!points.length) return '<p class="muted">Henüz veri yok.</p>';
  const max = Math.max(1, ...points.map(([, v]) => Number(v) || 0));
  return `<div class="bar">${points.map(([l, v]) => `<div title="${esc(l)}: ${esc(v)}"><small>${esc(v)}</small><i style="height:${Math.round(((Number(v) || 0) / max) * 110)}px"></i><small>${esc(l)}</small></div>`).join('')}</div>`;
}

export const pct = (v) => (v === null || v === undefined ? '–' : `${v}%`);
