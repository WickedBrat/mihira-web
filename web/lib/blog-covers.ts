import fs from 'node:fs';
import path from 'node:path';

// A post's cover is whichever of these exists: web/public/blog/<slug>.{webp,jpg,jpeg,png}.
// Looked up at build time. Nothing to add to the post's JSON.
const COVER_DIR = path.join(process.cwd(), 'public', 'blog');
const EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'];

export function getBlogCover(slug: string): string | null {
  const ext = EXTENSIONS.find((candidate) => fs.existsSync(path.join(COVER_DIR, `${slug}.${candidate}`)));
  return ext ? `/blog/${slug}.${ext}` : null;
}
