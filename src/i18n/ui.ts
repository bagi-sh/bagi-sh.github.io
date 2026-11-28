/**
 * Centralized i18n module supporting pt (default) and en locales.
 * Provides type-safe translation keys across all UI components and pages.
 */
export const defaultLang = 'pt';

export const ui = {
  pt: {
    // Global Navigation & Footer
    'nav.home': 'Início',
    'nav.blog': 'Blog',
    'nav.projects': 'Projetos',
    'nav.docs': 'Docs',
    'footer.rights': 'Todos os direitos reservados.',

    // Blog Home & General
    'blog.metaTitle': 'Blog | Bagi-sh',
    'blog.totalPosts': 'posts',
    'blog.totalCats': 'categorias',
    'blog.latestPost': 'último post',
    'blog.highlightsHeading': '// destaques',
    'blog.recentHeading': '// publicações recentes',
    'blog.emptyPosts': 'nenhuma publicação encontrada ainda.',
    'blog.none': 'n/a',
    'blog.minRead': 'min de leitura',

    // Blog Sidebar
    'blog.categoriesHeading': 'categorias',
    'blog.allPosts': 'todas / início',

    // Blog Category Index
    'blog.introPrefix': 'o que você vai encontrar nessa categoria:',
    'blog.postsInCat': 'posts na categoria',
    'blog.emptyCat': 'nenhuma publicação nesta categoria ainda.',
    'blog.prevPage': '<- anterior',
    'blog.nextPage': 'próxima ->',
    'blog.pageInfo': 'página',

    // Blog Post View
    'blog.published': 'publicado',
    'blog.updated': 'editado',
    'blog.mood': 'humor',
    'blog.listening': 'ouvindo',
    'blog.context': 'contexto',
    'blog.tldr': 'tl;dr',
    'blog.rating': 'nota',
    'blog.prevPost': '<- anterior',
    'blog.nextPost': 'próximo ->',
    'blog.references': '// referências',

    // Projects Index
    'projects.metaTitle': 'Projetos | Bagi-sh',
    'projects.metaDesc': 'Projetos open-source por bagi-sh — ferramentas, software de áudio e experimentos.',
    'projects.heading': ':: projetos',
    'projects.subtitle': 'Software open-source e experimentos. Clique em um projeto para ver o README e visão geral, ou acesse diretamente a documentação.',
    'projects.overviewBtn': 'Visão geral & README',
    'projects.readBookBtn': 'Ler documentação',

    // Weekly Stats Widget
    'weeklyStats.topArtists': ':: top 3 artistas',
    'weeklyStats.topAlbums': ':: top 3 álbuns',
    'weeklyStats.topTracks': ':: top 3 faixas',
  },
  en: {
    // Global Navigation & Footer
    'nav.home': 'Home',
    'nav.blog': 'Blog',
    'nav.projects': 'Projects',
    'nav.docs': 'Docs',
    'footer.rights': 'All rights reserved.',

    // Blog Home & General
    'blog.metaTitle': 'Blog | Bagi-sh',
    'blog.totalPosts': 'posts',
    'blog.totalCats': 'categories',
    'blog.latestPost': 'latest post',
    'blog.highlightsHeading': '// highlights',
    'blog.recentHeading': '// recent posts',
    'blog.emptyPosts': 'no posts published yet.',
    'blog.none': 'n/a',
    'blog.minRead': 'min read',

    // Blog Sidebar
    'blog.categoriesHeading': 'categories',
    'blog.allPosts': 'all / index',

    // Blog Category Index
    'blog.introPrefix': 'what you will find in this category:',
    'blog.postsInCat': 'posts in category',
    'blog.emptyCat': 'no posts in this category yet.',
    'blog.prevPage': '<- prev',
    'blog.nextPage': 'next ->',
    'blog.pageInfo': 'page',

    // Blog Post View
    'blog.published': 'published',
    'blog.updated': 'updated',
    'blog.mood': 'mood',
    'blog.listening': 'listening to',
    'blog.context': 'context',
    'blog.tldr': 'tl;dr',
    'blog.rating': 'rating',
    'blog.prevPost': '<- previous',
    'blog.nextPost': 'next ->',
    'blog.references': '// references',

    // Projects Index
    'projects.metaTitle': 'Projects | Bagi-sh',
    'projects.metaDesc': 'Open-source projects by bagi-sh — tools, audio software, and experiments.',
    'projects.heading': ':: projects',
    'projects.subtitle': 'Open-source software and experiments. Click a project to view its README and overview, or go straight to the documentation book.',
    'projects.overviewBtn': 'Overview & README',
    'projects.readBookBtn': 'Read The Book',

    // Weekly Stats Widget
    'weeklyStats.topArtists': ':: top 3 artists',
    'weeklyStats.topAlbums': ':: top 3 albums',
    'weeklyStats.topTracks': ':: top 3 tracks',
  },
} as const;

export type Lang = keyof typeof ui;
export type UiKey = keyof typeof ui.pt;

/**
 * Extracts language ('pt' or 'en') from pathname.
 */
export function getLangFromUrl(url: URL): Lang {
  const [, lang] = url.pathname.split('/');
  return lang === 'en' ? 'en' : 'pt';
}

/**
 * Returns the standard BCP 47 locale tag for date/number formatting.
 */
export function getLocale(lang: Lang): string {
  return lang === 'pt' ? 'pt-BR' : 'en-US';
}

/**
 * Helper returning translation function.
 */
export function useTranslations(lang: Lang) {
  return (key: UiKey): string => ui[lang][key] || ui.pt[key];
}
