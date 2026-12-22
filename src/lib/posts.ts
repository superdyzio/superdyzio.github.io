import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '@/lib/i18n';

export async function getPostsForLocale(locale: Locale): Promise<CollectionEntry<'blog'>[]> {
  const all = await getCollection('blog', ({ data }) => {
    if (data.lang !== locale) return false;
    if (import.meta.env.PROD && data.draft) return false;
    return true;
  });
  return all.sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getPostBySlugForLocale(locale: Locale, slug: string): Promise<CollectionEntry<'blog'> | null> {
  const all = await getCollection('blog');
  return all.find((post) => {
    if (post.data.lang !== locale || post.data.postSlug !== slug) return false;
    if (import.meta.env.PROD && post.data.draft) return false;
    return true;
  }) ?? null;
}
