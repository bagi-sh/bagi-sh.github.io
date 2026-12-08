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
    pt: "Um programador 'amador' ou algo assim... Eu gosto de tecnologia e de criar coisas. Esse site é meio que o substituto de todas as minhas redes sociais talvez? eu tinha criado esse site pra ser como um portifolio dos meus projetos de codigo (e ainda é) mas acabei decidindo fazer um blog pra treinar inglês e tals, e depois descobri a indieweb e agora to gostando bastante desse site. Em breve vou entrar em webrings e criar um endpoint de webmentions, apenas preciso de um dominio novo antes disso (o rss.xml e o feed.json ja estão disponiveis de qlqr jeito). quer ser meu vizinho? manda mensagem no discord (respondo mais rapido la)",
    en: "a 'hobbist' dev or something like this... I like tech stuff and create new things. This website is kinda a social media substitute for me maybe? it was only a portifolio for my dev projects (and still is) but i decided to make a blog here to practice english, and after i found this indieweb niche and now im having fun developing this. Soon i will create a webmentions endpoint and enter on webrings, i just need a new domain first (rss.xml and feed.json is already avaible anyways). want to become my neighbour? send me a message on discord. (i answer faster on discord)",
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
