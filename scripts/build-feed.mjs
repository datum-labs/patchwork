// Build dist/labs.json (cards and filters for the Labs page) and dist/llms.txt (the same list for agents and Patch).
//
//   npm run build                       clones datum-labs/shorts into .cache/ (shallow) and builds
//   SHORTS_DIR=../shorts npm run build  uses a local checkout instead
//   npm run build -- --all              includes drafts, for previewing (never deploy this)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import YAML from 'yaml';
import {
  ROOT, loadConfig, parseFrontMatter, images, links, headings, stripFences, firstParagraph, plain, wordCount,
  entryFiles, listEntryDirs,
} from './lib.mjs';

const args = new Set(process.argv.slice(2));
const config = loadConfig();
const taxonomy = YAML.parse(fs.readFileSync(path.join(ROOT, 'taxonomy.yaml'), 'utf8'));
const authors = YAML.parse(fs.readFileSync(path.join(ROOT, 'authors.yaml'), 'utf8')) ?? {};
const publish = new Set(args.has('--all') ? ['draft', 'evidence-needed', 'ready', 'published'] : config.publish);

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

// "Draft, Nov 2026" -> {display: "Nov 2026", iso: "2026-11"}; "2026-12-03" passes through.
function parseDate(raw) {
  const s = String(raw ?? '').trim();
  const iso = s.match(/\d{4}-\d{2}(-\d{2})?/)?.[0];
  if (iso) return { display: iso, iso };
  const m = s.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/);
  if (m && MONTHS[m[1].toLowerCase()]) {
    return { display: `${m[1]} ${m[2]}`, iso: `${m[2]}-${String(MONTHS[m[1].toLowerCase()]).padStart(2, '0')}` };
  }
  return { display: s, iso: '' };
}

const key = (v) => String(v).toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function term(vocab, value) {
  const k = key(value);
  if (vocab[k]) return { slug: k, label: vocab[k] };
  const hit = Object.entries(vocab).find(([, label]) => key(label) === k);
  if (hit) return { slug: hit[0], label: hit[1] };
  console.warn(`  warning: "${value}" is not in taxonomy.yaml`);
  return { slug: k, label: String(value) };
}
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

function absolute(base, rel) {
  if (!rel || /^[a-z]+:\/\//i.test(rel)) return rel || null;
  return `${base}/${rel.replace(/^\.\//, '')}`;
}

function byline(name, assisted) {
  const a = authors[name] ?? {};
  const display = a.name ?? name ?? null;
  const assistedBy = assisted ? config.site.assistantName : null;
  return {
    name: display,
    github: a.github ?? null,
    avatar: a.avatar ?? (a.github ? `https://github.com/${a.github}.png` : null),
    assistedBy,
    text: display ? (assistedBy ? `${display}, assisted by ${assistedBy}` : display) : null,
  };
}

// Dan opens a Short with an italic line under the hero ("*Datum Compute · Istio 1.31.3 · captured ...*").
// That line is the eyebrow on the post page. Otherwise: product and date.
function eyebrow(body, data, category, date) {
  if (data.eyebrow) return data.eyebrow;
  const blocks = stripFences(body).split(/\n\s*\n/).map((b) => b.trim()).filter((b) => b && !b.startsWith('<!--'));
  const afterHero = blocks[0]?.startsWith('![') ? blocks[1] : null;
  if (afterHero && /^\*[^*].*\*$/.test(afterHero)) return plain(afterHero);
  return [category?.label, date].filter(Boolean).join(' · ');
}

// The list card shows a diagram, not the logo-style hero: first raster figure, unless front matter names one.
function thumbnail(body, data, raw) {
  const all = images(body);
  const pick = data.thumbnail
    ? { src: data.thumbnail, alt: all.find((i) => i.src === data.thumbnail)?.alt ?? '' }
    : all.find((i) => /\.(png|jpe?g|webp)$/i.test(i.src)) ?? all[0];
  return pick ? { src: absolute(raw, pick.src), alt: pick.alt } : null;
}

// "Related docs": datum.net/docs pages the Short and its reference link to, most-linked first.
function relatedDocs(texts) {
  const seen = new Map();
  for (const t of texts) {
    for (const l of links(t)) {
      if (!/^https:\/\/www\.datum\.net\/docs\//.test(l.href)) continue;
      const url = l.href.split('#')[0];
      const cur = seen.get(url) ?? { title: plain(l.text), url, n: 0 };
      cur.n += 1;
      seen.set(url, cur);
    }
  }
  return [...seen.values()].sort((a, b) => b.n - a.n).slice(0, 5).map(({ title, url }) => ({ title, url }));
}

function card({ source, slug, data, body, file, refFile, status }) {
  const date = parseDate(data.date);
  const base = `${source.blobBase}/${slug}`;
  const raw = `${source.rawBase}/${slug}`;
  const products = list(data.products).map((p) => term(taxonomy.products, p));
  const category = data.product ? term(taxonomy.products, data.product) : products[0] ?? null;
  if (category && !products.some((p) => p.slug === category.slug)) products.unshift(category);
  const kind = data.kind ?? 'short';
  const hero = images(body)[0];
  const refText = refFile ? fs.readFileSync(refFile, 'utf8') : '';
  return {
    id: `${source.name}/${slug}`,
    slug,
    kind,
    status,
    featured: Boolean(data.featured),
    title: data.title,
    summary: data.summary ?? firstParagraph(body),
    eyebrow: eyebrow(body, data, category, date.display),
    category: category ?? (kind === 'recipe' ? { slug: 'recipe', label: 'Recipe' } : null),
    products,
    ecosystem: list(data.ecosystem).map((e) => term(taxonomy.ecosystem, e)),
    tags: list(data.tags),
    byline: byline(data.author, data.assisted),
    date: date.display,
    sortDate: date.iso,
    readingMinutes: Math.max(1, Math.round(wordCount(body) / 220)),
    thumbnail: thumbnail(body, data, raw),
    hero: hero ? { src: absolute(raw, hero.src), alt: hero.alt } : null,
    toc: headings(body).filter((h) => h.depth === 2).map(({ text, anchor }) => ({ text: plain(text), anchor })),
    relatedDocs: relatedDocs([body, refText]),
    related: [],
    url: `${config.site.labsPath}/${slug}`,
    markdownUrl: `${raw}/${path.basename(file)}`,
    referenceMarkdownUrl: refFile ? `${raw}/${path.basename(refFile)}` : null,
    assetBase: `${raw}/`,
    editUrl: `${base}/${path.basename(file)}`,
    referenceUrl: refFile ? `${base}/${path.basename(refFile)}` : null,
    source: source.name,
  };
}

function shortsDir(source) {
  if (process.env.SHORTS_DIR) return path.resolve(process.env.SHORTS_DIR, source.path);
  const cache = path.join(ROOT, '.cache', source.name);
  if (!fs.existsSync(path.join(cache, '.git'))) {
    fs.mkdirSync(path.dirname(cache), { recursive: true });
    execFileSync('git', ['clone', '--depth', '1', '--branch', source.ref, source.repo, cache], { stdio: 'inherit' });
  } else {
    execFileSync('git', ['-C', cache, 'fetch', '--depth', '1', 'origin', source.ref], { stdio: 'inherit' });
    execFileSync('git', ['-C', cache, 'reset', '--hard', 'FETCH_HEAD'], { stdio: 'inherit' });
  }
  return path.join(cache, source.path);
}

// Dan's shorts: his front matter as-is, Labs-only fields from labs.config.yaml overrides.
function fromShorts(source) {
  const dir = shortsDir(source);
  const include = new Set(source.include ?? []);
  const out = [];
  for (const entryDir of listEntryDirs(dir)) {
    const f = entryFiles(entryDir);
    if (!f.main) continue; // reference-only folders (e.g. alb-as-httpd) are not cards
    const status = include.has(f.slug) ? 'published' : 'draft';
    if (!publish.has(status)) continue;
    const { data, body } = parseFrontMatter(fs.readFileSync(f.main, 'utf8'));
    const merged = { ...data, kind: 'short', ...(source.overrides?.[f.slug] ?? {}) };
    out.push(card({ source, slug: f.slug, data: merged, body, file: f.main, refFile: f.reference, status }));
  }
  return out;
}

function fromLocal(source) {
  const out = [];
  for (const entryDir of listEntryDirs(path.join(ROOT, source.path))) {
    const f = entryFiles(entryDir);
    if (!f.main) continue;
    const { data, body } = parseFrontMatter(fs.readFileSync(f.main, 'utf8'));
    if (!data || !publish.has(data.status)) continue;
    out.push(card({ source, slug: f.slug, data, body, file: f.main, refFile: f.reference, status: data.status }));
  }
  return out;
}

// A local source's URLs must point at its own folder, or every feed link for it 404s.
for (const s of config.sources.filter((x) => x.adapter === 'local')) {
  for (const k of ['blobBase', 'rawBase']) {
    if (!s[k]?.endsWith(`/${s.path}`)) {
      console.error(`labs.config.yaml: source "${s.name}" ${k} must end with /${s.path} (got ${s[k]})`);
      process.exit(1);
    }
  }
  if (!fs.existsSync(path.join(ROOT, s.path))) {
    console.error(`labs.config.yaml: source "${s.name}" path ${s.path}/ does not exist`);
    process.exit(1);
  }
}

const adapters = { shorts: fromShorts, local: fromLocal };
const items = config.sources.flatMap((s) => adapters[s.adapter](s));

const seen = new Map();
for (const it of items) {
  if (seen.has(it.slug)) {
    console.error(`Duplicate slug "${it.slug}" in ${seen.get(it.slug)} and ${it.source}. Rename one.`);
    process.exit(1);
  }
  seen.set(it.slug, it.source);
}

// "Related shorts": most shared category, products, ecosystem and tags; newest breaks ties.
for (const it of items) {
  const set = (x) => new Set([...x.products.map((p) => `p:${p.slug}`), ...x.ecosystem.map((e) => `e:${e.slug}`), ...x.tags.map((t) => `t:${t}`)]);
  const mine = set(it);
  it.related = items
    .filter((o) => o !== it)
    .map((o) => ({ o, score: [...set(o)].filter((k) => mine.has(k)).length + (o.category?.slug === it.category?.slug ? 2 : 0) }))
    .sort((a, b) => b.score - a.score || (b.o.sortDate || '').localeCompare(a.o.sortDate || ''))
    .slice(0, 3)
    .map(({ o }) => o.slug);
}

// Featured first, then newest.
items.sort((a, b) => Number(b.featured) - Number(a.featured) || (b.sortDate || '').localeCompare(a.sortDate || '') || a.title.localeCompare(b.title));

// Sidebar filters: every product in the taxonomy (the design lists them all), ecosystem entries that have posts.
const count = (pick, slug) => items.filter((i) => pick(i).some((t) => t.slug === slug)).length;
const facets = {
  products: Object.entries(taxonomy.products).map(([slug, label]) => ({ slug, label, count: count((i) => i.products, slug) })),
  ecosystem: Object.entries(taxonomy.ecosystem)
    .map(([slug, label]) => ({ slug, label, count: count((i) => i.ecosystem, slug) }))
    .filter((f) => f.count > 0),
};

const feed = { version: 2, generated: new Date().toISOString(), count: items.length, assistant: config.site.assistantName, facets, items };
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'dist', 'labs.json'), JSON.stringify(feed, null, 2) + '\n');

// llms.txt: what "Read as Markdown", agents and Patch need, without HTML.
const llms = [
  '# Datum Labs',
  '',
  '> Short, tested stories about using Datum Cloud. Each Short links a reference with measured facts, commands and caveats; give an agent the reference.',
  '',
  '## Posts',
  '',
  ...items.map((i) => `- [${i.title}](${i.markdownUrl}): ${i.summary}${i.referenceMarkdownUrl ? ` Reference: ${i.referenceMarkdownUrl}` : ''}`),
  '',
].join('\n');
fs.writeFileSync(path.join(ROOT, 'dist', 'llms.txt'), llms);

console.log(`dist/labs.json, dist/llms.txt: ${items.length} item(s)`);
for (const it of items) console.log(`  ${it.kind.padEnd(6)} ${it.status.padEnd(15)} ${(it.category?.label ?? '-').padEnd(12)} ${it.id}`);
