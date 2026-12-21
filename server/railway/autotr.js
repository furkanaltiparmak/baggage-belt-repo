// "Otomatik çeviri" marks: language fields that were filled by machine translation, not by a person.
// The panel shows a small tag next to them until someone saves a different text for that language.
// Stored in app_settings 'autotr': {"challenge:2": ["zh-Hant", "id", ...], "notice:2": [...], "city:7": [...]}.
// The game never sees this.

const KEY = 'autotr';
const now = () => Math.floor(Date.now() / 1000);

async function readAll(db) {
  const v = (await db.query('SELECT value FROM app_settings WHERE key = $1', [KEY])).rows[0]?.value;
  return v && typeof v === 'object' ? v : {};
}
const write = (db, all) => db.query('INSERT INTO app_settings (key, value, updated) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated = EXCLUDED.updated', [KEY, JSON.stringify(all), now()]);

/** Languages of this item still marked as machine-translated. */
export async function autoLangs(db, item) {
  return new Set((await readAll(db))[item] ?? []);
}

/** Marks these languages of this item as machine-translated. */
export async function markAuto(db, item, langs) {
  const all = await readAll(db);
  all[item] = [...new Set([...(all[item] ?? []), ...langs])];
  await write(db, all);
}

/** Same text, whatever order an object's keys come in (Postgres JSONB reorders them). Empty equals missing. */
const norm = (v) => (v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '' && x != null).sort(([a], [b]) => (a < b ? -1 : 1))) : v || null);
const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

/**
 * After a save: a marked language whose text changed is now a person's, so its mark goes.
 * `before` and `after` map a language to its text (any JSON value).
 */
export async function keepAuto(db, item, before, after) {
  const all = await readAll(db);
  const was = all[item];
  if (!was?.length) return;
  const left = was.filter((l) => same(before?.[l], after?.[l]));
  if (left.length === was.length) return;
  if (left.length) all[item] = left;
  else delete all[item];
  await write(db, all);
}

/** Drops an item's marks (the item was deleted). */
export async function dropAuto(db, item) {
  const all = await readAll(db);
  if (!(item in all)) return;
  delete all[item];
  await write(db, all);
}

/** The tag shown next to a machine-translated language. */
export const autoTag = (set, l) => (set?.has(l) ? ' <span class="tag yellow" style="font-size:10px;padding:0 5px" title="Otomatik çeviri: bir kişi kontrol edip kaydedince bu etiket kalkar.">otomatik çeviri</span>' : '');
