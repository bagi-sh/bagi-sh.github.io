/**
 * Blog Engine & Content Query Library
 * Pure TypeScript utilities for querying, filtering, sorting, and resolving
 * blog posts, categories, bio, and highlight blocks from Astro Content Collections.
 */
import { getCollection, type CollectionEntry } from "astro:content";
import { useTranslations, type Lang } from "../i18n/ui";

export type BlogEntry = CollectionEntry<"blog">;
export type CategoryEntry = CollectionEntry<"categories">;
export type BioEntry = CollectionEntry<"bio">;

// Build-time memoization (disabled in DEV for hot-reload)
let blogCache: Promise<BlogEntry[]> | null = null;
let categoriesCache: Promise<CategoryEntry[]> | null = null;
let bioCache: Promise<BioEntry[]> | null = null;

function fetchBlogCollection(): Promise<BlogEntry[]> {
  if (import.meta.env.DEV) return getCollection("blog");
  if (!blogCache) blogCache = getCollection("blog");
  return blogCache;
}

function fetchCategoriesCollection(): Promise<CategoryEntry[]> {
  if (import.meta.env.DEV) return getCollection("categories");
  if (!categoriesCache) categoriesCache = getCollection("categories");
  return categoriesCache;
}

function fetchBioCollection(): Promise<BioEntry[]> {
  if (import.meta.env.DEV) return getCollection("bio");
  if (!bioCache) bioCache = getCollection("bio");
  return bioCache;
}

export interface EnrichedBlogPost {
  entry: BlogEntry;
  slug: string;
  url: string;
  readingTime: string;
}

export interface EnrichedCategory {
  entry: CategoryEntry;
  id: string;
  url: string;
  postCount: number;
}

/**
 * Estimates reading time in minutes from raw markdown body.
 */
export function calculateReadingTime(body: string, lang: Lang): string {
  const t = useTranslations(lang);
  const wordsPerMinute = 200;
  const words = body.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / wordsPerMinute));
  return `${minutes} ${t("blog.minRead")}`;
}

/**
 * Extracts the clean terminal slug from an Astro entry slug.
 * e.g. "pt/musics/my-album" -> "my-album"
 */
export function extractCleanSlug(
  entrySlug: string,
  lang: Lang,
  category: string,
): string {
  const prefix = `${lang}/${category}/`;
  if (entrySlug.startsWith(prefix)) {
    return entrySlug.slice(prefix.length);
  }
  const parts = entrySlug.split("/");
  return parts[parts.length - 1] || entrySlug;
}

/**
 * Constructs canonical URL for a blog post.
 */
export function buildPostUrl(
  lang: Lang,
  category: string,
  slug: string,
): string {
  return `/${lang}/blog/${category}/${slug}/`;
}

/**
 * Constructs canonical URL for a category index.
 */
export function buildCategoryUrl(lang: Lang, categoryId: string): string {
  return `/${lang}/blog/${categoryId}/`;
}

/**
 * Queries, filters, and sorts blog posts for a given language.
 */
export async function getBlogPosts(
  lang: Lang,
  options: {
    category?: string;
    featured?: boolean;
    limit?: number;
    includeDrafts?: boolean;
  } = {},
): Promise<EnrichedBlogPost[]> {
  const {
    category,
    featured,
    limit,
    includeDrafts = import.meta.env.DEV,
  } = options;

  const allEntries = await fetchBlogCollection();

  const filtered = allEntries
    .filter((entry) => entry.slug.startsWith(`${lang}/`))
    .filter((entry) => includeDrafts || !entry.data.draft)
    .filter((entry) => (category ? entry.data.category === category : true))
    .filter((entry) =>
      featured !== undefined ? entry.data.featured === featured : true,
    )
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

  const sliced = limit ? filtered.slice(0, limit) : filtered;

  return sliced.map((entry) => {
    const cleanSlug = extractCleanSlug(entry.slug, lang, entry.data.category);
    return {
      entry,
      slug: cleanSlug,
      url: buildPostUrl(lang, entry.data.category, cleanSlug),
      readingTime:
        entry.data.readingTime || calculateReadingTime(entry.body, lang),
    };
  });
}

/**
 * Queries all categories for a given language, ordered by `order` and enriched with post counts.
 */
export async function getCategories(lang: Lang): Promise<EnrichedCategory[]> {
  const [catEntries, posts] = await Promise.all([
    fetchCategoriesCollection(),
    getBlogPosts(lang),
  ]);

  const countMap = new Map<string, number>();
  for (const post of posts) {
    const cat = post.entry.data.category;
    countMap.set(cat, (countMap.get(cat) || 0) + 1);
  }

  return catEntries
    .filter((entry) => entry.slug.startsWith(`${lang}/`))
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry) => ({
      entry,
      id: entry.data.id,
      url: buildCategoryUrl(lang, entry.data.id),
      postCount: countMap.get(entry.data.id) || 0,
    }));
}

/**
 * Fetches a single category entry by its ID and language.
 */
export async function getCategoryDetails(
  categoryId: string,
  lang: Lang,
): Promise<EnrichedCategory | undefined> {
  const categories = await getCategories(lang);
  return categories.find((c) => c.id === categoryId);
}

/**
 * Fetches the blog homepage bio / about me entry for the given language.
 */
export async function getBlogBio(lang: Lang): Promise<BioEntry | undefined> {
  const entries = await fetchBioCollection();
  return entries.find(
    (entry) => entry.slug === lang || entry.id.startsWith(`${lang}.`),
  );
}

/**
 * Fetches featured highlight posts (e.g., favorite albums, standout articles).
 */
export async function getFeaturedHighlights(
  lang: Lang,
  limit = 4,
): Promise<EnrichedBlogPost[]> {
  return getBlogPosts(lang, { featured: true, limit });
}

/**
 * Computes previous and next posts relative to the current post within the same category.
 */
export async function getAdjacentPosts(
  currentSlug: string,
  lang: Lang,
  category: string,
): Promise<{ prev: EnrichedBlogPost | null; next: EnrichedBlogPost | null }> {
  const posts = await getBlogPosts(lang, { category });
  const index = posts.findIndex((p) => p.slug === currentSlug);

  if (index === -1) {
    return { prev: null, next: null };
  }

  return {
    // Posts are sorted newest -> oldest, so index + 1 is older (prev), index - 1 is newer (next)
    prev: index + 1 < posts.length ? posts[index + 1] : null,
    next: index - 1 >= 0 ? posts[index - 1] : null,
  };
}

export interface BlogStats {
  totalPosts: number;
  totalCategories: number;
  latestPostDate: Date | null;
  featuredCount: number;
}

/**
 * Computes summary statistics for the blog index or a specific category.
 */
export async function getBlogStats(
  lang: Lang,
  category?: string,
): Promise<BlogStats> {
  const [posts, categories] = await Promise.all([
    getBlogPosts(lang, category ? { category } : {}),
    getCategories(lang),
  ]);

  return {
    totalPosts: posts.length,
    totalCategories: categories.length,
    latestPostDate: posts.length > 0 ? posts[0].entry.data.pubDate : null,
    featuredCount: posts.filter((p) => p.entry.data.featured).length,
  };
}

export function formatPostDate(
  date: Date,
  lang: Lang,
  includeTime = false,
): string {
  const locale = lang === "pt" ? "pt-BR" : "en-US";
  const timeZone = "America/Bahia";

  const datePart = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    timeZone,
  }).format(date);

  if (!includeTime) return datePart;

  const timePart = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(date);

  return `${datePart} · ${timePart}`;
}
