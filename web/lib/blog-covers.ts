import fs from 'node:fs';
import path from 'node:path';
import type { BlogPost } from './blog-posts';

// A post's cover is whichever of these exists: web/public/blog/<slug>.{webp,jpg,jpeg,png}.
// Looked up at build time. Nothing to add to the post's JSON.
const COVER_DIR = path.join(process.cwd(), 'public', 'blog');
const EXTENSIONS = ['webp', 'jpg', 'jpeg', 'png'];

// Publishing and illustration run separately. Use the same art on every
// surface, including social previews, while a custom cover is pending.
export function getBlogCover({ slug, category }: Pick<BlogPost, 'slug' | 'category'>): string {
  const ext = EXTENSIONS.find((candidate) => {
    const file = fs.statSync(path.join(COVER_DIR, `${slug}.${candidate}`), { throwIfNoEntry: false });
    return file?.isFile() && file.size > 0;
  });
  return ext ? `/blog/${slug}.${ext}` : `/blog/categories/${category}.webp`;
}
