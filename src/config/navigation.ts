/**
 * Navigation Configuration
 * Centralized definition of header menus, navigation hub cards, and section metadata.
 */
import type { Lang } from "../i18n/ui";

export interface NavItem {
  id: string;
  getPath: (lang: Lang) => string;
  labels: Record<Lang, string>;
}

export const headerNavItems: NavItem[] = [
  {
    id: "home",
    getPath: (lang) => `/${lang}/`,
    labels: { pt: "Início", en: "Home" },
  },
  {
    id: "blog",
    getPath: (lang) => `/${lang}/blog/`,
    labels: { pt: "Blog", en: "Blog" },
  },
  {
    id: "projects",
    getPath: (lang) => `/${lang}/projects/`,
    labels: { pt: "Projetos", en: "Projects" },
  },
  {
    id: "docs",
    getPath: (lang) => `/${lang}/docs/`,
    labels: { pt: "Docs", en: "Docs" },
  },
];
