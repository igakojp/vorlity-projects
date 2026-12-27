// Gets the name, description and icon of every project in projects-list.js from its own site
// and saves them in projects.json, which Vorlity reads:  node update.js
// GitHub runs this once a day (.github/workflows/daily.yml).
// A site that doesn't answer keeps what was saved before.
const fs = require('fs'), path = require('path');

const OUT = path.join(__dirname, 'projects.json');
const MAX_ICON = 60 * 1024, MAX_TEXT = 220;
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (s) => String(s || '').replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, n) => { try { return hex || dec ? String.fromCodePoint(parseInt(hex || dec, hex ? 16 : 10)) : NAMED[n.toLowerCase()] ?? all; } catch { return all; } }).replace(/\s+/g, ' ').trim();
const shorten = (s) => (s.length <= MAX_TEXT ? s : s.slice(0, MAX_TEXT).replace(/\s+\S*$/, '') + '\u2026');
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map((m) => [m[1].toLowerCase(), plain(m[2] ?? m[3] ?? m[4])]));

const get = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; };

async function iconOf(html, base) {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0])).filter((a) => a.href && /\bicon\b|apple-touch-icon/i.test(a.rel || '') && !/mask-icon/i.test(a.rel));
  // Big ones first: the phone icon, then drawings, then the rest by size.
  const rank = (a) => (/apple-touch-icon/i.test(a.rel) ? 1000 : /svg/i.test((a.type || '') + a.href) ? 900 : parseInt(a.sizes, 10) || 32);
  for (const u of [...links.sort((a, b) => rank(b) - rank(a)).map((a) => a.href), '/favicon.ico']) {
    try {
      const r = await get(new URL(u, base)), type = (r.headers.get('content-type') || '').split(';')[0].trim();
      const data = Buffer.from(await r.arrayBuffer());
      if (/^image\/(png|jpeg|webp|gif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/.test(type) && data.length && data.length <= MAX_ICON) return 'data:' + type + ';base64,' + data.toString('base64');
    } catch { /* the next one */ }
  }
  return '';
}

async function siteInfo(link) {
  const r = await get(link), html = await r.text(), meta = {};
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) { const a = attrs(m[0]), k = (a.property || a.name || '').toLowerCase(); if (k && a.content && !meta[k]) meta[k] = a.content; }
  const title = plain((html.match(/<title[^>]*>([^<]*)/i) || [])[1]);
  const [, owner, repo] = link.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/?$/) || [];
  if (repo) { // the project's own words instead of GitHub's
    const said = (meta['og:description'] || '').replace(new RegExp('\\s+-\\s+' + owner + '/' + repo + '$', 'i'), '');
    return { name: repo, by: owner, about: shorten(said), icon: await iconOf('<link rel="icon" href="https://github.com/' + owner + '.png?size=96">', link) };
  }
  return {
    name: meta['og:site_name'] || (meta['og:title'] || title).split(/\s+[-|\u2013\u2014]\s+|:\s/)[0],
    about: shorten(meta['og:description'] || meta['twitter:description'] || meta.description || ''),
    icon: await iconOf(html, r.url),
  };
}

module.exports = async function update() {
  const list = require('./projects-list.js'); // a typing mistake in it stops here, and nothing changes
  if (!Array.isArray(list)) throw new Error('projects-list.js has no list');
  let old = [];
  try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')).projects; } catch { /* the first time */ }
  const projects = (await Promise.all(list.map(async (p, n) => {
    const link = p && p.link;
    if (!/^https:\/\//.test(link || '')) { console.log('NOT ADDED: project ' + (n + 1) + ' needs a link that starts with https://'); return null; }
    const before = old.find((o) => o.link === link) || {};
    let site = {};
    try { site = await siteInfo(link); } catch (e) { console.log(link + ' did not answer (' + e.message + ')' + (before.name ? ', kept what was saved' : '')); }
    const out = { name: p.name || site.name || before.name, link, about: p.about || site.about || before.about || '', by: p.by || site.by || before.by || '', kind: p.kind || '', icon: site.icon || before.icon || '' };
    if (!out.name) { console.log('NOT ADDED: ' + link + ' has no name, give it one in projects-list.js'); return null; }
    console.log(out.name + ' | ' + (out.about || 'no description') + ' | ' + (out.icon ? 'icon' : 'no icon'));
    return out;
  }))).filter(Boolean);
  // The time also keeps the robot going: GitHub stops it after 60 days without changes.
  const data = { updated: new Date().toISOString(), projects };
  fs.writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n');
  return data;
};
if (require.main === module) module.exports().catch((e) => { console.error(e); process.exit(1); });
