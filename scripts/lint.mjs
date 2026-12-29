// House-rule checks for tech-bites/ and recipes/. The machine-checkable part of AGENTS.md.
//
//   npm run lint                    lint everything
//   npm run lint -- tech-bites/foo     lint one entry
//   SHORTS_DIR=../shorts npm run lint -- --shorts   advisory pass over Dan's shorts (never fails)
//
// Severity: "block" always fails. "error" fails only for status ready/published (drafts get a pass while
// they are being worked on). "warn" never fails.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import {
  ROOT, KINDS, STATUSES, parseFrontMatter, headings, stripFences, images, links, lineOf, wordCount,
  entryFiles, listEntryDirs,
} from './lib.mjs';

const REQUIRED = {
  short: ['title', 'author', 'date', 'kind', 'status', 'summary', 'product', 'reference file'],
  recipe: ['title', 'author', 'date', 'kind', 'status', 'summary', 'tested'],
};

// Datum Compute locations, written as regions in published copy.
const CITIES = { Dallas: 'us-central-1', DFW: 'us-central-1', Ashburn: 'us-east-1', IAD: 'us-east-1', 'San Jose': 'us-west-1', SJC: 'us-west-1' };

const SECRETS = [
  [/AKIA[0-9A-Z]{16}/, 'AWS access key'],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, 'GitHub token'],
  [/xox[abprs]-[A-Za-z0-9-]{10,}/, 'Slack token'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'],
  [/eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/, 'JWT'],
  [/(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*["']?(?!<)[A-Za-z0-9/+_\-]{12,}/i, 'credential-looking assignment'],
];

const PROMISES = /\b(coming soon|soon|stay tuned|in the works|on the roadmap|#?workin['g]? on it)\b/i;
const CTA = /\b(read the full|watch the next|sign up|get started|try it (now|today)|learn more|contact us|start with)\b/i;
const SUMMARY_HEADING = /^(the )?(takeaway|takeaways|summary|conclusion|wrap[- ]?up|tl;?dr|final thoughts)\b/i;

const taxonomy = YAML.parse(fs.readFileSync(path.join(ROOT, 'taxonomy.yaml'), 'utf8'));
const authors = YAML.parse(fs.readFileSync(path.join(ROOT, 'authors.yaml'), 'utf8')) ?? {};
const tkey = (v) => String(v).toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const known = (vocab, v) => Boolean(vocab[tkey(v)]) || Object.values(vocab).some((l) => tkey(l) === tkey(v));
const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

const findings = [];
const add = (severity, file, line, msg) => findings.push({ severity, file: path.relative(ROOT, file), line, msg });

function checkProse(file, text, offset, { isShort }) {
  const prose = stripFences(text);
  prose.split('\n').forEach((raw, i) => {
    const line = i + offset;
    // Inline code quotes CLI output verbatim; a lone dash in a table cell means "empty".
    const l = raw.replace(/`[^`]*`/g, '').replace(/\|\s*[\u2014\u2013-]\s*(?=\|)/g, '| ');
    if (l.includes('\u2014')) add('error', file, line, 'Em dash. Rewrite the sentence (comma, colon, full stop or parentheses).');
    if (/\s\u2013\s/.test(l)) add('error', file, line, 'En dash used as a dash. Rewrite the sentence.');
    const p = l.match(PROMISES);
    if (p) add('error', file, line, `"${p[0]}": no promises about unreleased work. Describe it as an untested direction or cut it.`);
    if (isShort && !/^\s*\|/.test(l) && !/^!\[/.test(l)) {
      for (const [city, region] of Object.entries(CITIES)) {
        if (new RegExp(`\\b${city}\\b`).test(l)) add('error', file, line, `"${city}": say the region (${region}), not the city.`);
      }
    }
  });
  if (/data:image\/[a-z]+;base64,/i.test(text)) add('block', file, 1, 'Inline base64 image. Save it under assets/ and link it.');
}

function checkSecrets(file, text) {
  for (const [re, what] of SECRETS) {
    const m = text.match(re);
    if (m && /example|placeholder|redacted|rotated|changeme|dummy|lab-|xxxx|<|\.invalid/i.test(m[0])) continue;
    if (m) add('block', file, lineOf(text, m.index), `Possible ${what}. Replace with a <placeholder>.`);
  }
}

function checkLinks(file, body, offset, dir, anchorsByFile) {
  for (const img of images(body)) {
    const line = lineOf(body, img.index) + offset - 1;
    if (!img.alt.trim()) add("error", file, line, `Image ${img.src.slice(0, 60)} has no alt text.`);
    if (img.src.startsWith('data:')) continue; // reported as BLOCK by checkProse
    if (!/^[a-z]+:/i.test(img.src) && !fs.existsSync(path.join(dir, img.src.split('#')[0])))
      add('error', file, line, `Image not found: ${img.src}`);
  }
  for (const ln of links(body)) {
    if (/^([a-z]+:|#)/i.test(ln.href) && !ln.href.startsWith('#')) continue;
    const line = lineOf(body, ln.index) + offset - 1;
    const [target, anchor] = ln.href.split('#');
    const targetPath = target ? path.join(dir, target) : file;
    if (target && !fs.existsSync(targetPath)) {
      add('error', file, line, `Link target not found: ${ln.href}`);
      continue;
    }
    if (anchor && targetPath.endsWith('.md')) {
      const anchors = anchorsByFile(targetPath);
      if (!anchors.has(anchor)) add('error', file, line, `Anchor #${anchor} not found in ${path.basename(targetPath)}`);
    }
  }
}

function lintEntry(dir, { advisory = false } = {}) {
  const f = entryFiles(dir);
  if (!f.main) {
    if (!advisory) add('error', dir, 1, 'No short-<slug>.md or recipe-<slug>.md in this folder.');
    return null;
  }
  const anchorCache = new Map();
  const anchorsByFile = (p) => {
    if (!anchorCache.has(p)) anchorCache.set(p, new Set(headings(fs.readFileSync(p, 'utf8')).map((h) => h.anchor)));
    return anchorCache.get(p);
  };

  const text = fs.readFileSync(f.main, 'utf8');
  const { data, body, bodyLine } = parseFrontMatter(text);
  if (!data) {
    add('error', f.main, 1, 'Missing front matter.');
    return null;
  }
  if (data.__error) add('block', f.main, 1, `Front matter is not valid YAML: ${data.__error}`);

  const kind = advisory ? 'short' : data.kind;
  if (!advisory) {
    if (!KINDS.includes(kind)) add('error', f.main, 1, `kind must be one of ${KINDS.join(', ')}`);
    if (!STATUSES.includes(data.status)) add('error', f.main, 1, `status must be one of ${STATUSES.join(', ')}`);
    for (const k of REQUIRED[kind] ?? []) if (data[k] == null || data[k] === '') add('error', f.main, 1, `Front matter is missing "${k}".`);
    const expected = `${kind}-${f.slug}.md`;
    if (path.basename(f.main) !== expected) add('error', f.main, 1, `Name the file ${expected} so the folder and file agree.`);
    if (data.summary && String(data.summary).length > 160) add('warn', f.main, 1, 'summary is long for a card subtitle (over 160 characters).');
    for (const p of [...arr(data.product), ...arr(data.products)])
      if (!known(taxonomy.products, p)) add('error', f.main, 1, `product "${p}" is not in taxonomy.yaml products.`);
    for (const e of arr(data.ecosystem))
      if (!known(taxonomy.ecosystem, e)) add('error', f.main, 1, `ecosystem "${e}" is not in taxonomy.yaml. Add it there if it belongs.`);
    if (data.author && !authors[data.author]) add('warn', f.main, 1, `author "${data.author}" has no entry in authors.yaml (no avatar).`);
  }

  checkProse(f.main, body, bodyLine, { isShort: kind === 'short' });
  checkLinks(f.main, body, bodyLine, dir, anchorsByFile);

  if (kind === 'short') {
    const words = wordCount(body);
    if (words > 1200) add('warn', f.main, 1, `${words} words. A Short stays light; move detail to the reference.`);
    if (!images(body).length) add('error', f.main, bodyLine, 'A Short needs at least one figure.');
    const hs = headings(body).filter((h) => h.depth === 2);
    const last = hs.at(-1);
    if (last && SUMMARY_HEADING.test(last.text.replace(/[*_`]/g, '').trim())) add('error', f.main, 1, `Ends on "${last.text}". Don't end a Short with a summary.`);
    const tail = stripFences(body).replace(/^\[[^\]]+\]:.*$/gm, '').trim().split(/\n\s*\n/).slice(-2).join(' ');
    const cta = tail.match(CTA);
    if (cta) add('error', f.main, 1, `Ends with a call to action ("${cta[0]}"). Cut it.`);
    if (!f.reference) add('error', f.main, 1, 'Every Short has a reference: add <slug>-reference.md.');
  }

  if (f.reference) {
    const rt = fs.readFileSync(f.reference, 'utf8');
    const r = parseFrontMatter(rt);
    if (!advisory && !r.data?.['short file'] && !r.data?.['recipe file'])
      add('error', f.reference, 1, 'Reference front matter needs "short file:" pointing back.');
    const legend = (/\[V\]/.test(rt) && /\[\?\]/.test(rt)) || (/\[tested\]/.test(rt) && /\[untested\]/.test(rt));
    if (!legend) add('error', f.reference, 1, 'Reference needs the tag legend ([V] [D] [S] [C] [N] [?]).');
    checkProse(f.reference, r.body, r.bodyLine, { isShort: false });
    checkLinks(f.reference, r.body, r.bodyLine, dir, anchorsByFile);
  }

  if (!advisory && ['ready', 'published'].includes(data.status)) {
    if (f.gaps) {
      const open = (fs.readFileSync(f.gaps, 'utf8').match(/^\s*- \[ \]/gm) ?? []).length;
      // Reported against the main file so the entry's status decides severity; gaps.md itself lives in inbox/<slug>/.
      if (open) add('error', f.main, 1, `${open} open item(s) in ${path.relative(ROOT, f.gaps)}. Close them or move status back to evidence-needed.`);
    }
    if (f.reference && /\[\?\]/.test(fs.readFileSync(f.reference, 'utf8').replace(/^\|.*\[\?\].*\|.*$/gm, '')))
      add('warn', f.reference, 1, 'Reference still has [?] claims. Fine if they are listed as open questions.');
  }

  // Secrets: every text file in the entry, assets included.
  const walk = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const p of walk(dir)) {
    if (/\.(md|ya?ml|json|txt|sh|py|js|mjs|ts|scene|env|conf|toml)$/i.test(p)) checkSecrets(p, fs.readFileSync(p, 'utf8'));
  }
  return data.status;
}

// ---- run ----
const argv = process.argv.slice(2);
const advisory = argv.includes('--shorts');
const targets = argv.filter((a) => !a.startsWith('--'));
const statusOf = new Map();

let dirs;
if (advisory) {
  const base = path.resolve(process.env.SHORTS_DIR ?? path.join(ROOT, '.cache', 'shorts'), 'shorts');
  dirs = listEntryDirs(base);
} else if (targets.length) {
  dirs = targets.map((t) => path.resolve(t));
} else {
  dirs = [...listEntryDirs(path.join(ROOT, 'tech-bites')), ...listEntryDirs(path.join(ROOT, 'recipes'))];
}
for (const d of dirs) statusOf.set(path.relative(ROOT, d), lintEntry(d, { advisory }));

let failed = false;
for (const x of findings) {
  const entry = [...statusOf.keys()].find((k) => x.file.startsWith(k));
  const status = statusOf.get(entry);
  const strict = ['ready', 'published'].includes(status);
  const level = x.severity === 'block' ? 'BLOCK' : x.severity === 'error' ? (strict ? 'ERROR' : 'todo') : 'warn';
  if (!advisory && (level === 'BLOCK' || level === 'ERROR')) failed = true;
  console.log(`${level.padEnd(5)} ${x.file}:${x.line}  ${x.msg}`);
}
console.log(`\n${dirs.length} folder(s), ${findings.length} finding(s).${advisory ? ' Advisory only.' : ''}`);
process.exit(failed ? 1 : 0);
