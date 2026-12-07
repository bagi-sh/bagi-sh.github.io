/**
 * IndieWeb Configuration
 * Centralized author identity, RelMeAuth links, Webmention endpoint,
 * 88x31 badges, webrings, and blogroll entries.
 */

export interface Badge88x31 {
  src: string;
  alt: string;
  href?: string;
  title?: string;
}

export interface WebringConfig {
  name: string;
  indexUrl: string;
  prevUrl: string;
  nextUrl: string;
  randomUrl?: string;
}

export interface BlogrollEntry {
  title: string;
  url: string;
  feedUrl?: string;
  category?: string;
  note?: string;
}

export interface IndieWebConfig {
  siteUrl: string;
  author: {
    name: string;
    email: string;
    pronouns: string;
    avatar: string | null;
  };
  relMeLinks: string[];
  webmentionEndpoint: string | null;
  badges88x31: Badge88x31[];
  webrings: WebringConfig[];
  blogroll: BlogrollEntry[];
}

export const indieweb: IndieWebConfig = {
  siteUrl: 'https://bagi-sh.github.io',
  author: {
    name: 'bagi-sh',
    email: 'bagi.aq@proton.me',
    pronouns: 'any / agender',
    avatar: '/icons/avatar.png',
  },
  relMeLinks: [
    'https://github.com/bagi-sh',
    'https://listenbrainz.org/user/bagi-sh',
    'mailto:bagi.aq@proton.me',
  ],
  webmentionEndpoint: null,
  badges88x31: [],
  webrings: [],
  blogroll: [],
};
