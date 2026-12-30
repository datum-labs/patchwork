// Shared helpers for lint.mjs and build-feed.mjs. No network, no side effects.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const KINDS = ['short', 'recipe'];
export const STATUSES = ['draft', 'evidence-needed', 'ready', 'published'];

export function loadConfig() {
  return YAML.parse(fs.readFileSync(path.join(ROOT, 'labs.config.yaml'), 'utf8'));
}

// Split "---\nyaml\n---\nbody". Returns {data, body, bodyLine} where bodyLine is the 1-based line the body starts on.
export function parseFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: null, body: text, bodyLine: 1 };
  let data;
  try {
    data = YAML.parse(m[1]) ?? {};
  } catch (e) {
    data = { __error: e.message };
  }
  return { data, body: text.slice(m[0].length), bodyLine: m[0].split('\n').length };
}

// GitHub-style heading anchor.
export function slugify(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[`*~[\]()]/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

export function headings(markdown) {
  const out = [];
  let inFence = false;
  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const m = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (m) out.push({ depth: m[1].length, text: m[2], anchor: slugify(m[2]) });
  }
  return out;
}

// Markdown with fenced code blocks blanked out (line count preserved) so prose checks skip code.
export function stripFences(markdown) {
  let inFence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return '';
      }
      return inFence ? '' : line;
    })
    .join('\n');
}

// Inline ![alt](src) and reference-style ![alt][ref] images, in document order.
export function images(markdown) {
  const md = stripFences(markdown);
  const defs = Object.fromEntries([...md.matchAll(/^\[([^\]]+)\]:\s*<?([^>\s]+)>?/gm)].map((m) => [m[1].toLowerCase(), m[2]]));
  return [...md.matchAll(/!\[([^\]]*)\](?:\(([^)\s]+)(?:\s+"[^"]*")?\)|\[([^\]]*)\])/g)]
    .map((m) => ({
      alt: m[1],
      src: m[2] ?? defs[(m[3] || m[1]).toLowerCase()] ?? `[${m[3]}]`,
      index: m.index,
    }))
    .sort((a, b) => a.index - b.index);
}

export function links(markdown) {
  return [...stripFences(markdown).matchAll(/(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => ({
    text: m[1],
    href: m[2],
    index: m.index,
  }));
}

export function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

// First paragraph of prose: skips headings, images, italics-only captions, code and tables.
export function firstParagraph(markdown) {
  const blocks = stripFences(markdown)
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  for (const b of blocks) {
    if (/^(#|!\[|\||<|>|-\s|\d+\.\s)/.test(b)) continue;
    if (/^\*[^*].*\*$/s.test(b)) continue; // caption
    return plain(b);
  }
  return '';
}

export function plain(md) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function wordCount(markdown) {
  return plain(stripFences(markdown)).split(' ').filter(Boolean).length;
}

// Find the main file (short-<slug>.md or recipe-<slug>.md) and its reference in an entry folder.
export function entryFiles(dir) {
  const slug = path.basename(dir);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
  const main = files.find((f) => /^(short|recipe)-.+\.md$/.test(f) && !f.endsWith('-reference.md'));
  const reference = files.find((f) => f.endsWith('-reference.md'));
  return {
    slug,
    dir,
    main: main ? path.join(dir, main) : null,
    reference: reference ? path.join(dir, reference) : null,
    // gaps.md lives with the raw draft (inbox/<slug>/), so the published folder holds only what datum-labs/shorts holds.
    gaps: fs.existsSync(path.join(ROOT, 'inbox', slug, 'gaps.md')) ? path.join(ROOT, 'inbox', slug, 'gaps.md') : null,
  };
}

export function listEntryDirs(base) {
  if (!fs.existsSync(base)) return [];
  return fs
    .readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.'))
    .map((d) => path.join(base, d.name));
}
