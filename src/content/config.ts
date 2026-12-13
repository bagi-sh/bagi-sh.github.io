import { defineCollection, z } from "astro:content";

/**
 * Blog Post Collection
 * Rich metadata designed for both reader clarity and future personal reference.
 */
const blog = defineCollection({
  type: "content",
  schema: z
    .object({
      // Core required metadata
      title: z.string().optional(),
      pubDate: z.coerce.date(),
      category: z.string(), // Must match a category id (e.g. "musics", "tech", "general")

      // Summary & Revision tracking
      description: z.string().optional(),
      tldr: z.string().optional(), // One-sentence takeaway for quick scanning
      updatedDate: z.coerce.date().optional(),
      draft: z.boolean().default(false),

      // Classification & Organization
      tags: z.array(z.string()).default([]),
      series: z.string().optional(), // Group multi-part logs (e.g. "OSDev Notes")
      seriesOrder: z.number().optional(),

      // Highlights & Showcases
      featured: z.boolean().default(false),
      highlightType: z
        .enum(["album", "project", "essay", "standard"])
        .optional(),

      // Media & Visuals
      coverImage: z.string().optional(),
      readingTime: z.string().optional(), // Optional manual override; auto-computed otherwise

      // Personal / Old-School Blog Context ("reler no futuro")
      mood: z.string().optional(), // e.g. "curious", "focused", "nostalgic"
      listeningTo: z.string().optional(), // Track/album playing while writing
      context: z.string().optional(), // Setup, location, or life phase note

      // Structured Review / Music Metadata (great for musics category & album showcase)
      rating: z.number().min(0).max(10).optional(),
      albumInfo: z
        .object({
          artist: z.string(),
          album: z.string(),
          year: z.number().optional(),
          genre: z.string().optional(),
        })
        .optional(),

      // Reference & External Links
      externalLinks: z
        .array(
          z.object({
            label: z.string(),
            url: z.string(),
          }),
        )
        .default([]),

      // IndieWeb post kinds & syndication
      kind: z
        .enum(["article", "note", "reply", "bookmark", "like"])
        .default("article"),
      inReplyTo: z.string().url().optional(),
      bookmarkOf: z.string().url().optional(),
      likeOf: z.string().url().optional(),
      syndication: z.array(z.string().url()).optional(),
    })
    .refine((data) => data.category === "thoughts" || Boolean(data.title), {
      message: "title is required outside the thoughts category",
    }),
});

/**
 * Categories Collection
 * Stores category metadata and introductory markdown descriptions.
 */
const categories = defineCollection({
  type: "content",
  schema: z.object({
    id: z.string(), // e.g. "musics", "tech", "general"
    title: z.string(),
    description: z.string(), // Shown on category index: "What you'll find here"
    order: z.number().default(0),
    icon: z.string().optional(),
    whatToExpect: z.array(z.string()).default([]),
  }),
});

/**
 * Blog Bio / About Me Collection
 * Stores the presentation / about me prose rendered on the blog homepage.
 */
const bio = defineCollection({
  type: "content",
  schema: z.object({
    heading: z.string().optional(),
    updatedAt: z.coerce.date().optional(),
    currentFocus: z.string().optional(),
    status: z.string().optional(),
  }),
});

/**
 * Editable Markdown Pages Collection (now, uses, colophon, elsewhere)
 */
const pages = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    updatedDate: z.coerce.date().optional(),
  }),
});

export const collections = { blog, categories, bio, pages };
