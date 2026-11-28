/**
 * Navigation Configuration
 * Centralized definition of header menus, navigation hub cards, and section metadata.
 */
import type { Lang } from '../i18n/ui';

export interface NavItem {
  id: string;
  getPath: (lang: Lang) => string;
  labels: Record<Lang, string>;
}

export interface HubCardItem {
  id: string;
  icon: string;
  getPath: (lang: Lang) => string;
  labels: Record<Lang, string>;
}

export interface SectionMeta {
  title: Record<Lang, string>;
  description: Record<Lang, string>;
}

export const headerNavItems: NavItem[] = [
  {
    id: 'home',
    getPath: (lang) => `/${lang}/`,
    labels: { pt: 'Início', en: 'Home' },
  },
  {
    id: 'blog',
    getPath: (lang) => `/${lang}/blog/`,
    labels: { pt: 'Blog', en: 'Blog' },
  },
  {
    id: 'projects',
    getPath: (lang) => `/${lang}/projects/syncdap/`,
    labels: { pt: 'Projetos', en: 'Projects' },
  },
  {
    id: 'docs',
    getPath: (lang) => `/${lang}/docs/`,
    labels: { pt: 'Docs', en: 'Docs' },
  },
];

export const hubNavItems: HubCardItem[] = [
  {
    id: 'blog',
    icon: '/icons/feed.svg',
    getPath: (lang) => `/${lang}/blog/`,
    labels: {
      pt: 'Blog & Artigos',
      en: 'Blog & Articles',
    },
  },
  {
    id: 'projects',
    icon: '/icons/folder.svg',
    getPath: (lang) => `/${lang}/projects/syncdap/`,
    labels: {
      pt: 'Portfólio de Projetos',
      en: 'Projects Portfolio',
    },
  },
  {
    id: 'docs',
    icon: '/icons/book.svg',
    getPath: (lang) => `/${lang}/docs/`,
    labels: {
      pt: 'Documentação Técnica',
      en: 'Technical Documentation',
    },
  },
];

export const homeSections: Record<'hub' | 'socials', SectionMeta> = {
  hub: {
    title: {
      pt: 'Hub de Navegação',
      en: 'Navigation Hub',
    },
    description: {
      pt: 'Documentação interna de projetos, portfolio, notas tecnicas e evolução acompanhada.',
      en: 'Internal documentation, project logs, low-level technical notes, and microblog posts.',
    },
  },
  socials: {
    title: {
      pt: 'Connect & Socials',
      en: 'Connect & Socials',
    },
    description: {
      pt: 'Perfis públicos, GitHub, status musicais e contato direto.',
      en: 'Public profiles, GitHub repositories, Last.fm scrobbles, and direct communication channels.',
    },
  },
};
