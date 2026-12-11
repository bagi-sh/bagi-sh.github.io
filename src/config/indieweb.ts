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
  neighbours?: Badge88x31[];
  myBadge?: Badge88x31 | null;
}

export interface GuestbookConfig {
  tag: string;
  ownerPubkeyHex: string;
  relays: readonly string[];
  limits: {
    maxNameLength: number;
    maxSigLength: number;
    maxContentLength: number;
  };
}

export const GUESTBOOK_CONFIG: GuestbookConfig = {
  tag: "bagi-guestbook-v1",
  // Substitua pela sua pubkey hex (64 chars) após gerar o par de chaves local
  ownerPubkeyHex:
    "126146d962eb4687a471ada45f08fa2f0ced6a57dbe07826f2e9ad0d1cee35c1",
  relays: [
    "wss://relay.damus.io",
    "wss://nos.lol",
    "wss://relay.snort.social",
    "wss://relay.primal.net",
  ],
  limits: {
    maxNameLength: 40,
    maxSigLength: 140,
    maxContentLength: 500,
  },
};

export const indieweb: IndieWebConfig = {
  siteUrl: "https://bagi-sh.github.io",
  author: {
    name: "bagi-sh",
    email: "bagi.aq@proton.me",
    pronouns: "any / agender",
    avatar: "/icons/avatar.png",
  },
  relMeLinks: [
    "https://github.com/bagi-sh",
    "https://listenbrainz.org/user/bagi-sh",
    "mailto:bagi.aq@proton.me",
    "https://www.reddit.com/user/nerokkj_user/",
    "https://last.fm/user/nerokkj",
    "https://discord.com/users/1163131680178049054",
  ],
  webmentionEndpoint: null,
  // Exemplo: webmentionEndpoint: 'https://webmention.io/bagi-sh.github.io/webmention',

  badges88x31: [
    {
      src: "/badges/antihentai.gif",
      alt: "antihentai",
      href: "",
      title: "hentai is cool",
    },
    {
      src: "/badges/nonbinary.png",
      alt: "nonbinary",
      href: "",
      title: "bagi is my gender",
    },

    {
      src: "/badges/anythingbut.gif",
      alt: "nochrome",
      href: "",
      title: "just use mozilla bro",
    },
    {
      src: "/badges/gnu-linux.gif",
      alt: "",
      href: "https://bagi-sh.github.io/en/blog/uses",
      title: "i use OpenSuse btw",
    },
    {
      src: "/badges/neovim.png",
      alt: "neovim",
      href: "https://neovim.io",
      title: "i use neovim btw",
    },
    {
      src: "/badges/transnow2.gif",
      alt: "",
      href: "",
      title: "",
    },
    {
      src: "/badges/bufreepalestine.gif",
      alt: "",
      href: "https://hillhouse.neocities.org/journal/notes/palestine",
      title: "free palestine",
    },
    {
      src: "/badges/che.gif",
      alt: "che",
      href: "",
      title: "anticapitalism fr fr",
    },
    {
      src: "/badges/construction.gif",
      alt: "",
      href: "",
      title: "im just one person T-T",
    },
  ],
  webrings: [
    // {
    //   name: 'example-ring',
    //   indexUrl: 'https://ring.example.org/',
    //   prevUrl: 'https://ring.example.org/prev',
    //   nextUrl: 'https://ring.example.org/next',
    //   randomUrl: 'https://ring.example.org/random',
    // },
  ],
  blogroll: [
    // {
    //   title: 'Example Blog',
    //   url: 'https://example.org',
    //   feedUrl: 'https://example.org/rss.xml',
    //   category: 'tech',
    //   note: 'Short note about this blog.',
    // },
  ],
  neighbours: [],
  myBadge: {
    src: "/badge88x31.gif",
    alt: "bagi-sh",
    href: "https://eae.wtf/ctrlvh",
    title: "maded by ctrlvh",
  },
};
