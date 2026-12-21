// Fills city_plan.card (the postcard each stop shows, Tug & Tag 1.3.0) for stops that have none:
// the card drawn for the stop's name, else the stop number (the game's old rule). Names stay as they are.
//
//   DATABASE_URL=… node card-migrate.js            dry run: prints, writes nothing
//   DATABASE_URL=… node card-migrate.js --write    writes the cards (only where empty)
//
// On Railway: railway ssh … -- node card-migrate.js (the server folder is the app's root). Run it with the 1.3.0 server deployed (it adds the column on start). The cards reach the game only
// with the next release: publish from Yayınlar afterwards. Stops whose card was chosen by hand are left alone.
import pg from 'pg';
import { CARD_TOTAL, cardForName, cardName, isCard } from './postcards.js';

const write = process.argv.includes('--write');
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL gerekli.');
  process.exit(1);
}
const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, ...(write ? {} : { options: '-c default_transaction_read_only=on' }) });
try {
  const col = (await db.query("SELECT 1 FROM information_schema.columns WHERE table_name = 'city_plan' AND column_name = 'card'")).rows.length;
  if (!col) throw new Error('city_plan.card sütunu yok: önce 1.3.0 sunucusu dağıtılmalı (sütunu açılışta ekler).');
  const rows = (await db.query('SELECT idx, names, card FROM city_plan ORDER BY idx')).rows;
  const plan = rows.map((r) => {
    const tr = r.names ? String(r.names).split('|')[0] : null;
    const byName = tr ? cardForName(tr) : null;
    const card = isCard(r.card) ? r.card : byName ?? r.idx % CARD_TOTAL;
    return { ...r, tr, card, why: isCard(r.card) ? 'zaten var' : byName !== null ? 'addan' : tr ? 'ad için çizim yok: durak numarası' : 'oyunun adı: durak numarası', change: !isCard(r.card) };
  });
  console.log(`${write ? 'YAZILIYOR' : 'DENEME (hiçbir şey yazılmıyor)'}: ${rows.length} durak\n`);
  for (const p of plan) {
    const diff = p.card !== p.idx % CARD_TOTAL ? '  ← eski kural farklı gösteriyordu: ' + `${(p.idx % CARD_TOTAL) + 1}. ${cardName(p.idx % CARD_TOTAL)}` : '';
    console.log(`${String(p.idx + 1).padStart(3)}. ${(p.tr ?? '(oyunun adı)').padEnd(16)} → kartpostal ${String(p.card + 1).padStart(3)}. ${cardName(p.card).padEnd(16)} [${p.why}]${diff}`);
  }
  const todo = plan.filter((p) => p.change);
  if (write) {
    for (const p of todo) await db.query('UPDATE city_plan SET card = $1 WHERE idx = $2 AND card IS NULL', [p.card, p.idx]);
    console.log(`\n${todo.length} durağa kartpostal yazıldı. Oyuna gitmesi için Yayınlar'dan yayınlayın.`);
  } else {
    console.log(`\n${todo.length} durağa yazılacak. Yazmak için --write ile çalıştırın.`);
  }
} catch (e) {
  console.error(String(e?.message ?? e));
  process.exitCode = 1;
} finally {
  await db.end();
}
