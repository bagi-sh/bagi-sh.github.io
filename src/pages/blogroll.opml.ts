/**
 * Static OPML 2.0 Blogroll Endpoint: /blogroll.opml
 * Generated dynamically from indieweb.blogroll (entries with feedUrl).
 */
import type { APIRoute } from 'astro';
import { indieweb } from '../config/indieweb';
import { siteConfig } from '../config/site';

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const GET: APIRoute = async () => {
  const feeds = indieweb.blogroll.filter((entry) => Boolean(entry.feedUrl));

  const outlines = feeds
    .map(
      (entry) =>
        `      <outline type="rss" text="${escapeAttr(entry.title)}" title="${escapeAttr(entry.title)}" xmlUrl="${escapeAttr(entry.feedUrl!)}" htmlUrl="${escapeAttr(entry.url)}" />`
    )
    .join('\n');

  const opml = `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>${escapeAttr(siteConfig.name)} Blogroll</title>
    <dateCreated>${new Date().toUTCString()}</dateCreated>
  </head>
  <body>
${outlines}
  </body>
</opml>
`;

  return new Response(opml, {
    status: 200,
    headers: { 'Content-Type': 'text/x-opml; charset=utf-8' },
  });
};
