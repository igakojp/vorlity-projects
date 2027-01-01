// Gets every content creator's username and star code from the Vortex wiki and saves them in
// star-codes.json, which Vorlity reads:  node star-codes.js
// Run it on a computer and upload star-codes.json: the wiki doesn't answer GitHub. One request for the normal page.
// When the wiki doesn't answer or its table looks wrong, the old list stays.
// The wiki's text is CC BY-SA 4.0, so wherever the list is shown it has to name the wiki.
const fs = require('fs'), path = require('path');
const PAGE = 'https://main.playvortex.wiki/Content_Creators', OUT = path.join(__dirname, 'star-codes.json');

const text = (html) => html.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&nbsp;/g, ' ')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// The page's table -> [{ id, name, code }]. The code is null when the wiki doesn't know it.
function read(html) {
  for (const [table] of html.matchAll(/<table[\s\S]*?<\/table>/g)) {
    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((r) => [...r[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => c[1]));
    const head = (rows[0] || []).map((c) => text(c).toLowerCase());
    const who = head.indexOf('vortex account'), what = head.indexOf('star code'); // found by name: columns may move
    if (who < 0 || what < 0) continue;
    return rows.slice(1).map((r) => {
      const id = /playvortex\.io\/users\/(\d+)/.exec(r[who] || ''), name = text(r[who] || ''), code = text(r[what] || '');
      return id && name ? { id: +id[1], name, code: /^[\w-]{1,32}$/.test(code) ? code : null } : null; // "[unknown]" is no code
    }).filter(Boolean);
  }
  return [];
}

async function get() {
  const r = await fetch(PAGE, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('The wiki answered ' + r.status);
  const list = read(await r.text());
  if (list.filter((c) => c.code).length < 5) throw new Error('The list on the wiki looks different or empty');
  return list.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

// The list with the time of its last change. `old` is given back when nothing changed.
async function update(old) {
  const creators = await get();
  if (old && JSON.stringify(old.creators) === JSON.stringify(creators)) return old;
  const was = new Map(((old && old.creators) || []).map((c) => [c.id, c.code]));
  if (old) creators.filter((c) => was.get(c.id) !== c.code).forEach((c) => console.log('Changed: ' + c.name + ': ' + (was.get(c.id) || 'none') + ' -> ' + (c.code || 'none')));
  return { updated: new Date().toISOString(), from: PAGE, license: 'CC BY-SA 4.0', creators };
}

module.exports = { read, update };
if (require.main === module) (async () => {
  let old = null;
  try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { /* the first time */ }
  const data = await update(old);
  if (data !== old) fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n');
  console.log(data.creators.filter((c) => c.code).length + ' star codes, ' + (data === old ? 'nothing changed' : 'saved'));
})().catch((e) => { console.error(e.message + '. The old list was kept.'); process.exitCode = 1; });
