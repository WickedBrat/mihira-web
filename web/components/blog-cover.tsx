import Image from 'next/image';
import type { BlogPost } from '@/lib/blog-posts';
import { getBlogCover } from '@/lib/blog-covers';

/** Decorative artwork always sits beside the post's title. */
export function BlogCover({
  post,
  sizes,
  priority = false,
}: {
  post: Pick<BlogPost, 'slug' | 'category'>;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-[#22190E]">
      <Image src={getBlogCover(post)} alt="" fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
