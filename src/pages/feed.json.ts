/**
 * Static JSON Feed v1.1 Endpoint: /feed.json
 * Spec: https://jsonfeed.org/version/1.1
 */
import type { APIRoute } from "astro";
import { getBlogPosts } from "../lib/blog";
import { indieweb } from "../config/indieweb";
import { siteConfig } from "../config/site";

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site ?? new URL(indieweb.siteUrl)).href.replace(/\/$/, "");

  const [ptPosts, enPosts] = await Promise.all([
    getBlogPosts("pt", { includeDrafts: false }),
    getBlogPosts("en", { includeDrafts: false }),
  ]);

  const allPosts = [...ptPosts, ...enPosts].sort(
    (a, b) => b.entry.data.pubDate.valueOf() - a.entry.data.pubDate.valueOf(),
  );

  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: siteConfig.name,
    home_page_url: `${baseUrl}/`,
    feed_url: `${baseUrl}/feed.json`,
    description: siteConfig.bios.en,
    authors: [
      {
        name: indieweb.author.name,
        url: indieweb.siteUrl,
        ...(indieweb.author.avatar
          ? { avatar: `${baseUrl}${indieweb.author.avatar}` }
          : {}),
      },
    ],
    items: allPosts.map((post) => {
      const lang = post.entry.slug.startsWith("en/") ? "en" : "pt";
      const data = post.entry.data;
      const isThought = data.category === "thoughts";
      const url = isThought
        ? `${baseUrl}/${lang}/blog/thoughts/#${post.slug}`
        : `${baseUrl}${post.url}`;
      const rawBody = post.entry.body.trim();
      const title =
        data.title ||
        `${rawBody.slice(0, 60)}${rawBody.length > 60 ? "..." : ""}`;

      const item: Record<string, unknown> = {
        id: url,
        url,
        title,
        content_text: post.entry.body,
        date_published: data.pubDate.toISOString(),
        tags: [data.category, ...data.tags],
      };

      if (data.description || data.tldr) {
        item.summary = data.description || data.tldr;
      }

      if (data.updatedDate) {
        item.date_modified = data.updatedDate.toISOString();
      }

      if (data.coverImage) {
        item.image = data.coverImage.startsWith("http")
          ? data.coverImage
          : `${baseUrl}${data.coverImage}`;
      }

      return item;
    }),
  };

  return new Response(JSON.stringify(feed, null, 2), {
    status: 200,
    headers: { "Content-Type": "application/feed+json; charset=utf-8" },
  });
};
