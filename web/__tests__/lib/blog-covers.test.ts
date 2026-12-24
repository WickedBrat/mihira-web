import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from '@jest/globals';
import { getBlogCover } from '@/lib/blog-covers';
import type { BlogCategory } from '@/lib/blog-posts';

describe('blog artwork', () => {
  const categories: BlogCategory[] = ['timing', 'scripture', 'jyotish', 'guide', 'story'];

  it.each(categories)('serves generated %s artwork while a new post awaits its own cover', (category) => {
    const url = getBlogCover({ slug: 'a-new-post-without-art', category });
    expect(url).toBe(`/blog/categories/${category}.webp`);
    expect(fs.statSync(path.join('public', url)).size).toBeGreaterThan(0);
  });

  it('prefers the custom cover as soon as it is present', () => {
    expect(getBlogCover({ slug: 'what-is-panchang', category: 'jyotish' })).toBe('/blog/what-is-panchang.webp');
  });
});
