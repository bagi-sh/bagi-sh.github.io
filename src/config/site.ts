/**
 * Site Profile & Core Configuration
 * Centralized source of truth for site identity, profile, and social links.
 */
import type { Lang } from "../i18n/ui";

export interface SocialLink {
  name: string;
  url: string;
  icon: string;
  rel?: string;
  target?: string;
}

export interface SiteConfig {
  name: string;
  username: string;
  handle: string;
  avatar: string;
  email: string;
  features: {
    lastfmEnabled: boolean;
  };
  music: {
    listenbrainzUsername: string;
    lastfmUsername: string;
  };
  titles: Record<Lang, string>;
  bios: Record<Lang, string>;
  socials: SocialLink[];
}

export const siteConfig: SiteConfig = {
  name: "Bagi-sh",
  username: "BAGI",
  handle: "@bagi-sh",
  avatar: "/icons/avatar.png",
  email: "bagi.aq@proton.me",
  features: {
    // Flip to `true` once Last.fm Pro API access is active to unfreeze all Last.fm widgets/pages
    lastfmEnabled: false,
  },
  music: {
    listenbrainzUsername: "bagi-sh",
    lastfmUsername: "nerokkj",
  },
  titles: {
    pt: "Bagi-sh.com | Engenharia & Cibersegurança",
    en: "Bagi-sh | Low-Level Programming, Software Architecture & Security",
  },
  bios: {
    pt: "Programação de baixo nível, Cibersegurança & Arquitetura de Software.",
    en: "Low-level Programming, Cybersecurity & Software Architecture.",
  },
  socials: [
    {
      name: "GitHub",
      url: "https://github.com/bagi-sh",
      icon: "/icons/github.svg",
      rel: "noopener noreferrer",
      target: "_blank",
    },
    {
      name: "Last.fm",
      url: "https://www.last.fm/user/nerokkj",
      icon: "/icons/lastfm.svg",
      rel: "noopener noreferrer",
      target: "_blank",
    },
    {
      name: "E-mail",
      url: "mailto:bagi.aq@proton.me",
      icon: "/icons/email.svg",
    },
  ],
};
