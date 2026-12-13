/**
 * Static RSS 2.0 Syndication Endpoint: /rss.xml
 * Combines published PT and EN posts sorted by pubDate descending.
 */
import type { APIRoute } from "astro";
import { getBlogPosts } from "../lib/blog";
import { renderMarkdown } from "../lib/markdown";
import { indieweb } from "../config/indieweb";
import { siteConfig } from "../config/site";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site ?? new URL(indieweb.siteUrl)).href.replace(/\/$/, "");

  const [ptPosts, enPosts] = await Promise.all([
    getBlogPosts("pt", { includeDrafts: false }),
    getBlogPosts("en", { includeDrafts: false }),
  ]);

  const allPosts = [...ptPosts, ...enPosts].sort(
    (a, b) => b.entry.data.pubDate.valueOf() - a.entry.data.pubDate.valueOf(),
  );

  const itemsXml = (
    await Promise.all(
      allPosts.map(async (post) => {
        const lang = post.entry.slug.startsWith("en/") ? "en" : "pt";
        const data = post.entry.data;
        const isThought = data.category === "thoughts";
        const link = isThought
          ? `${baseUrl}/${lang}/blog/thoughts/#${post.slug}`
          : `${baseUrl}${post.url}`;
        const rawBody = post.entry.body.trim();
        const title =
          data.title ||
          `${rawBody.slice(0, 60)}${rawBody.length > 60 ? "..." : ""}`;
        const summary = data.description || data.tldr || rawBody;
        const htmlContent = (await renderMarkdown(post.entry.body)).replace(
          /]]>/g,
          "]]]]><![CDATA[>",
        );

        const categories = [data.category, ...data.tags]
          .map((c) => `      <category>${escapeXml(c)}</category>`)
          .join("\n");

        return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${data.pubDate.toUTCString()}</pubDate>
      <description>${escapeXml(summary)}</description>
      <content:encoded><![CDATA[${htmlContent}]]></content:encoded>
${categories}
    </item>`;
      }),
    )
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(siteConfig.name)}</title>
    <link>${escapeXml(baseUrl)}/</link>
    <description>${escapeXml(siteConfig.bios.en)}</description>
    <atom:link href="${escapeXml(baseUrl)}/rss.xml" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    status: 200,
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
