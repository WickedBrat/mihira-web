// Validates every post in web/content/blog. Run: npm run validate:blog
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const webDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(webDir, 'content', 'blog');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
const errors = [];
const slugs = new Set(files.map((f) => f.replace(/\.json$/, '')));
const categories = ['timing', 'scripture', 'jyotish', 'guide', 'story'];
const covers = path.join(webDir, 'public', 'blog');
const pending = [];
const requireCovers = process.argv.includes('--require-covers');
function hasImage(name) {
  const file = fs.statSync(path.join(covers, name), { throwIfNoEntry: false });
  return file?.isFile() && file.size > 0;
}

// Claude can publish immediately. The follow-up artwork task checks the
// entire archive in strict mode, including posts missed on previous days.
for (const category of categories) {
  if (!hasImage(`categories/${category}.webp`)) errors.push(`Missing category artwork for ${category}`);
}
for (const slug of slugs) {
  if (!['webp', 'jpg', 'jpeg', 'png'].some((ext) => hasImage(`${slug}.${ext}`))) pending.push(slug);
}
if (pending.length) {
  const message = `Awaiting custom covers (${pending.length})\n${pending.join('\n')}`;
  if (requireCovers) errors.push(message);
  else console.warn(message);
}

const str = (v) => typeof v === 'string' && v.trim().length > 0;
const today = new Date(Date.now() + 14 * 3600 * 1000).toISOString().slice(0, 10); // latest date anywhere on Earth

for (const file of files) {
  const err = (m) => errors.push(`${file}: ${m}`);
  let post;
  try {
    post = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  } catch (e) {
    err(`invalid JSON (${e.message})`);
    continue;
  }
  const keys = ['slug', 'title', 'seoTitle', 'description', 'kicker', 'publishedAt', 'readTime', 'excerpt', 'relatedFeatures', 'content', 'category', 'updatedAt'];
  if (!categories.includes(post.category)) err('category must be timing, scripture, jyotish, guide or story');
  for (const k of Object.keys(post)) if (!keys.includes(k)) err(`unknown field "${k}"`);
  for (const k of keys.slice(0, 8)) if (!str(post[k])) err(`"${k}" must be a non-empty string`);
  if (`${post.slug}.json` !== file) err('slug must match file name');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug ?? '')) err('slug must be lowercase-kebab-case');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.publishedAt ?? '') || Number.isNaN(Date.parse(post.publishedAt))) err('publishedAt must be YYYY-MM-DD');
  else if (post.publishedAt > today) err('publishedAt is in the future');
  if (post.updatedAt !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(post.updatedAt) || Number.isNaN(Date.parse(post.updatedAt))) err('updatedAt must be YYYY-MM-DD');
    else if (post.updatedAt < post.publishedAt) err('updatedAt is before publishedAt');
    else if (post.updatedAt > today) err('updatedAt is in the future');
  }
  if (!/^\d+ min read$/.test(post.readTime ?? '')) err('readTime must look like "6 min read"');
  if (str(post.seoTitle) && post.seoTitle.length > 70) err(`seoTitle is ${post.seoTitle.length} chars (max 70)`);
  if (str(post.description) && post.description.length > 200) err(`description is ${post.description.length} chars (max 200)`);

  if (!Array.isArray(post.relatedFeatures) || post.relatedFeatures.length < 1 || post.relatedFeatures.length > 4) err('relatedFeatures needs 1-4 entries');
  else
    for (const f of post.relatedFeatures) {
      if (!str(f?.label) || !str(f?.href)) { err('relatedFeatures entries need href and label'); continue; }
      if (!f.href.startsWith('/')) { err(`relatedFeatures href must be an internal path: ${f.href}`); continue; }
      const m = f.href.match(/^\/blog\/([^/?#]+)/);
      if (m) { if (!slugs.has(m[1])) err(`relatedFeatures links to missing post: ${f.href}`); }
      else {
        const seg = f.href.replace(/[?#].*$/, '').replace(/^\//, '');
        if (seg && !fs.existsSync(path.join(webDir, 'app', seg))) err(`relatedFeatures links to missing page: ${f.href}`);
      }
    }

  if (!Array.isArray(post.content) || post.content.length < 4) { err('content needs at least 4 blocks'); continue; }
  post.content.forEach((b, i) => {
    const at = `content[${i}]`;
    switch (b?.type) {
      case 'p': case 'h2': if (!str(b.text)) err(`${at} needs text`); break;
      case 'quote': if (!str(b.text)) err(`${at} needs text`); if (b.attribution !== undefined && !str(b.attribution)) err(`${at} bad attribution`); break;
      case 'callout': if (!str(b.title) || !str(b.text)) err(`${at} needs title and text`); break;
      case 'list':
        if (!Array.isArray(b.items) || !b.items.length || !b.items.every(str)) err(`${at} needs string items`);
        else if (new Set(b.items).size !== b.items.length) err(`${at} has duplicate items`);
        break;
      case 'table':
        if (!Array.isArray(b.columns) || !b.columns.every(str)) err(`${at} needs string columns`);
        else if (!Array.isArray(b.rows) || !b.rows.every((r) => Array.isArray(r) && r.length === b.columns.length && r.every((c) => typeof c === 'string'))) err(`${at} rows must match the column count`);
        else if (new Set(b.rows.map((r) => r.join('|'))).size !== b.rows.length) err(`${at} has duplicate rows`);
        break;
      default: err(`${at} has unknown type "${b?.type}"`);
    }
  });
}

const titles = new Map();
for (const file of files) {
  try {
    const t = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).title?.toLowerCase();
    if (titles.has(t)) errors.push(`${file}: duplicate title with ${titles.get(t)}`);
    titles.set(t, file);
  } catch {}
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`${files.length} blog posts OK`);
