/**
 * Navigation & Routing Utilities
 * Pure functions for resolving routes, active menu states, and language switching.
 */
import type { Lang } from '../i18n/ui';
import { headerNavItems, hubNavItems, homeSections, type SectionMeta } from '../config/navigation';
import { siteConfig, type SocialLink } from '../config/site';

export interface ResolvedNavLink {
  id: string;
  href: string;
  label: string;
  isActive: boolean;
}

export interface ResolvedHubCard {
  id: string;
  href: string;
  label: string;
  icon: string;
}

/**
 * Normalizes a URL pathname to ensure consistent trailing slashes.
 */
export function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

/**
 * Resolves the base path for a navigation item defined in `config/navigation.ts`.
 */
export function getNavBasePath(id: string, lang: Lang): string {
  const item = headerNavItems.find((nav) => nav.id === id);
  return normalizePath(item ? item.getPath(lang) : `/${lang}/${id}/`);
}

/**
 * Resolves a project's documentation URL following `config/navigation.ts`.
 */
export function getProjectDocsUrl(lang: Lang, projectSlug: string, docSlug?: string): string {
  const base = getNavBasePath('docs', lang);
  return docSlug ? `${base}${projectSlug}/${docSlug}/` : `${base}${projectSlug}/`;
}

/**
 * Resolves a project's overview URL following `config/navigation.ts`.
 */
export function getProjectUrl(lang: Lang, projectSlug: string): string {
  return `${getNavBasePath('projects', lang)}${projectSlug}/`;
}

/**
 * Generates header navigation links with active state detection.
 */
export function getResolvedHeaderNav(currentPathname: string, lang: Lang): ResolvedNavLink[] {
  const normalizedCurrent = normalizePath(currentPathname);

  return headerNavItems.map((item) => {
    const href = item.getPath(lang);
    const normalizedHref = normalizePath(href);
    
    // Exact match for home, or prefix match for subpaths
    const isActive =
      normalizedHref === `/${lang}/`
        ? normalizedCurrent === `/${lang}/`
        : normalizedCurrent.startsWith(normalizedHref);

    return {
      id: item.id,
      href,
      label: item.labels[lang] || item.labels.pt,
      isActive,
    };
  });
}

/**
 * Generates navigation hub cards localized for the requested language.
 */
export function getResolvedHubCards(lang: Lang): ResolvedHubCard[] {
  return hubNavItems.map((item) => ({
    id: item.id,
    href: item.getPath(lang),
    label: item.labels[lang] || item.labels.pt,
    icon: item.icon,
  }));
}

/**
 * Returns localized section titles and descriptions for landing pages.
 */
export function getSectionMeta(section: 'hub' | 'socials', lang: Lang): { title: string; description: string } {
  const meta: SectionMeta = homeSections[section];
  return {
    title: meta.title[lang] || meta.title.pt,
    description: meta.description[lang] || meta.description.pt,
  };
}

/**
 * Returns external social and contact links.
 */
export function getExternalLinks(): SocialLink[] {
  return siteConfig.socials;
}

/**
 * Computes the alternate language path dynamically.
 * Automatically mirrors routes: /pt/feed/ -> /en/feed/, /en/docs/ -> /pt/docs/, etc.
 */
export function getSwitchLanguageTarget(pathname: string, currentLang: Lang): string {
  const targetLang: Lang = currentLang === 'pt' ? 'en' : 'pt';
  const normalized = normalizePath(pathname);

  // Matches pattern: /pt/anything or /en/anything
  const langPrefixRegex = /^\/(pt|en)(\/.*)?$/;
  const match = normalized.match(langPrefixRegex);

  if (match) {
    const subpath = match[2] || '/';
    return `/${targetLang}${subpath}`;
  }

  // Fallback to target language root
  return `/${targetLang}/`;
}

/**
 * Formats a terminal command prompt string adhering to DESIGN.md conventions.
 */
export function formatCommandPrompt(executable: string): string {
  return `$ ./${executable.replace(/^\.\//, '')}`;
}
