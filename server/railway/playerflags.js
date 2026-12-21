// Per-player settings set from the panel (Tug & Tag 1.3.0): for now only "no interstitial ads".
// Tied to the random player ID only, nothing else about the player. Reaches the game with the gift
// check it already makes on every launch and return: GET /gifts.json answers {gifts, noInt}.
// The player is shown nothing and sent nothing; no event is recorded.
import { badge, esc, fmt, setCard, settingRow, toggle } from './ui.js';

export const PLAYER_FLAGS_SCHEMA = `
CREATE TABLE IF NOT EXISTS player_flags (
  pid TEXT PRIMARY KEY,                  -- the player's random ID (save.pid)
  no_int BOOLEAN NOT NULL DEFAULT false, -- true: no interstitial ads for this player
  note TEXT NOT NULL DEFAULT '',         -- for the panel only
  updated BIGINT NOT NULL
);`;

const PID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const NOTE_MAX = 120;
const now = () => Math.floor(Date.now() / 1000);

/** True when interstitial ads are off for this player (unknown or bad ID: false). */
export async function noIntFor(db, pid) {
  if (!PID.test(pid)) return false;
  return !!(await db.query('SELECT no_int FROM player_flags WHERE pid = $1', [pid])).rows[0]?.no_int;
}

/** The "Oyuncu ayarları" card on the player's page. */
export async function flagsCard(db, pid) {
  const r = (await db.query('SELECT no_int, note, updated FROM player_flags WHERE pid = $1', [pid])).rows[0];
  const off = !!r?.no_int;
  const last = r ? `Son değişiklik panelden, ${esc(fmt.dateTime(Number(r.updated), true))}.` : 'Hiç değiştirilmedi.';
  return `<form method="post" action="/players/flags">
    <input type="hidden" name="pid" value="${esc(pid)}">
    ${setCard('Oyuncu ayarları', `${settingRow({ label: 'Geçiş reklamları', help: `Kapalıyken bu oyuncu bölüm aralarındaki geçiş reklamlarını görmez; ödüllü reklamlar (oyuncunun kendi seçtiği) değişmez. Oyuncuya bir şey gösterilmez ya da gönderilmez; oyun bir sonraki açılışta ya da öne gelişte alır (Tug &amp; Tag 1.3.0 ve sonrası). ${last}`,
      def: 'Varsayılan Açık', changed: off, control: toggle('int', !off) })}
      ${settingRow({ label: 'Not', help: 'Yalnızca panelde görünür (örneğin "destek e-postası, 21 Ara").', wide: true, control: `<input name="note" value="${esc(r?.note ?? '')}" maxlength="${NOTE_MAX}" placeholder="İsteğe bağlı" style="width:100%;max-width:420px">` })}
      <div class="setfoot"><span class="muted small">Yalnızca bu oyuncu kimliği için.</span><button class="primary">Kaydet</button></div>`, { badge: off ? badge('yellow', 'geçiş reklamı kapalı') : '' })}
  </form>`;
}

/** POST /players/flags: returns where to go next, or null for other paths. */
export async function flagsAction(db, path, form) {
  if (path !== '/players/flags') return null;
  const pid = String(form.get('pid') ?? '').trim().toLowerCase();
  if (!PID.test(pid)) return '/players';
  const back = (m) => `/players?id=${encodeURIComponent(pid)}&msg=${encodeURIComponent(m)}`;
  const v = form.get('int');
  if (v !== '1' && v !== '0') return back('Kaydedilmedi: geçiş reklamları Açık ya da Kapalı olmalı.');
  const noInt = v === '0';
  const note = String(form.get('note') ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, NOTE_MAX);
  const was = (await db.query('SELECT no_int, note FROM player_flags WHERE pid = $1', [pid])).rows[0];
  if (was ? was.no_int === noInt && was.note === note : !noInt && !note) return back('Değişiklik yok.');
  await db.query(`INSERT INTO player_flags (pid, no_int, note, updated) VALUES ($1, $2, $3, $4)
    ON CONFLICT (pid) DO UPDATE SET no_int = EXCLUDED.no_int, note = EXCLUDED.note, updated = EXCLUDED.updated`, [pid, noInt, note, now()]);
  return back(noInt ? 'Kaydedildi: bu oyuncu geçiş reklamı görmeyecek (bir sonraki açılışta).' : 'Kaydedildi: geçiş reklamları bu oyuncu için açık.');
}
