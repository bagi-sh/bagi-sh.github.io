/**
 * Centralized i18n module supporting pt (default) and en locales.
 * Provides type-safe translation keys across all UI components and pages.
 */
export const defaultLang = "pt";

export const ui = {
  pt: {
    // Global Navigation & Footer
    "nav.home": "Início",
    "nav.blog": "Blog",
    "nav.projects": "Projetos",
    "nav.docs": "Docs",
    "footer.rights": "Todos os direitos reservados.",

    // Blog Home & General
    "blog.metaTitle": "Blog | Bagi-sh",
    "blog.totalPosts": "posts",
    "blog.totalCats": "categorias",
    "blog.latestPost": "última atualização",
    "blog.highlightsHeading": "// destaques",
    "blog.recentHeading": "// atualizações recentes",
    "blog.emptyPosts": "nenhum post encontrada ainda.",
    "blog.none": "n/a",
    "blog.minRead": "min de leitura",

    // Blog Sidebar
    "blog.categoriesHeading": "categorias",
    "blog.allPosts": "Todos",

    // Blog Category Index
    "blog.introPrefix": "Nessa categoria tem posts sobre:",
    "blog.postsInCat": "posts:",
    "blog.emptyCat": "nenhuma publicação nesta categoria ainda.",
    "blog.prevPage": "<- anterior",
    "blog.nextPage": "próxima ->",
    "blog.pageInfo": "página",

    // Blog Post View
    "blog.published": "publicado",
    "blog.updated": "editado",
    "blog.mood": "humor",
    "blog.listening": "ouvindo",
    "blog.context": "contexto",
    "blog.tldr": "tl;dr",
    "blog.rating": "nota",
    "blog.prevPost": "<- anterior",
    "blog.nextPost": "próximo ->",
    "blog.references": "// referências",

    // Projects Index
    "projects.metaTitle": "Projetos | Bagi-sh",
    "projects.metaDesc":
      "Projetos open-source por bagi-sh — ferramentas, softwares e experimentos.",
    "projects.heading": ":: projetos",
    "projects.subtitle":
      "Software open-source e experimentos. meio vazio né? em breve trago mais coisas!",
    "projects.overviewBtn": "Visão geral",
    "projects.readBookBtn": "Ler documentação",

    // Weekly Stats Widget
    "weeklyStats.topArtists": ":: top 3 artistas",
    "weeklyStats.topAlbums": ":: top 3 álbuns",
    "weeklyStats.topTracks": ":: top 3 faixas",

    // Last.fm Profile Stats Page (/blog/musics/stats/)
    "lastfm.metaTitle": "Meus scrobbles | Bagi-sh",
    "lastfm.title": "Estatísticas musicais",
    "lastfm.subtitle":
      "Meu histórico de streaming em (quase) tempo real, álbuns favoritos e artistas mais ouvidos. O listenbrainz ta demorando bastante pra calcular todos os meus status então alguns periodos de tempo não estão funcionando",
    "lastfm.totalScrobbles": "playcount",
    "lastfm.totalArtists": "artistas",
    "lastfm.period7d": "última semana",
    "lastfm.period1m": "último mês",
    "lastfm.periodAll": "all time",
    "lastfm.topAlbums": "// álbuns mais ouvidos no período",
    "lastfm.topArtists": "// artistas mais ouvidos no período",
    "lastfm.topTracks": "// músicas mais tocadas no período",
    "lastfm.reviewLink": "resenha",
    "lastfm.scrobbles": "plays",
    "lastfm.syncLive": "sincronizado",
    "lastfm.syncCached": "cache local",
    "lastfm.syncFetching": "atualizando...",
    "lastfm.viewStatsBtn": "ver stats musicais",
    "lastfm.compareBtn": "comparar seu gosto com o meu",
    "lastfm.compareTitle": ":: comparar gosto musical",
    "lastfm.compareHint":
      "Escolha sua plataforma e digite seu nick de um perfil público para cruzar seu Top 50 com o meu.",
    "lastfm.comparePlaceholder": "seu_usuario_listenbrainz",
    "lastfm.comparePlaceholderLb": "seu_usuario_listenbrainz",
    "lastfm.comparePlaceholderLfm": "seu_usuario_lastfm",
    "lastfm.compareDisclaimer": "essa feature não é estavel com o last.fm",
    "lastfm.compareDisclaimerLink": "entenda o porquê",
    "lastfm.compareSubmit": "[comparar]",
    "lastfm.compareReroll": "[sortear outros matchs]",
    "lastfm.compareClose": "[fechar]",
    "lastfm.compareLoading": "consultando perfil músical...",
    "lastfm.compareHeadline": "nossos gostos combinam em",
    "lastfm.compareErrNotFound": "Usuário não encontrado.",
    "lastfm.compareErrPrivate":
      "Este perfil é privado ou não possui estatísticas públicas.",
    "lastfm.compareErrGeneric":
      "Não foi possível comparar no momento. Tente novamente.",

    // nostr shoutwall (guestbook)
    "guestbook.anonymous": "anônimo",
    "guestbook.badgeAlt": "Badge de",
    "guestbook.errEmptyContent": "Escreva uma mensagem antes de enviar.",
    "guestbook.errPublishFailed":
      "Nenhum relay aceitou a mensagem. Tente novamente em instantes.",
    "guestbook.ownerLabel": "bagi",
    "guestbook.syncing": "sincronizando relays...",
    "guestbook.synced": "sincronizado",
    "guestbook.sending": "assinando e enviando...",
    "guestbook.sent": "assinatura publicada!",
    "guestbook.errModerated":
      "Sua mensagem contém termos ou links não permitidos no mural.",
  },

  en: {
    // Global Navigation & Footer
    "nav.home": "Home",
    "nav.blog": "Blog",
    "nav.projects": "Projects",
    "nav.docs": "Docs",
    "footer.rights": "All rights reserved.",

    // Blog Home & General
    "blog.metaTitle": "Blog | Bagi-sh",
    "blog.totalPosts": "updates",
    "blog.totalCats": "categories",
    "blog.latestPost": "latest update",
    "blog.highlightsHeading": "// highlights",
    "blog.recentHeading": "// recent updates",
    "blog.emptyPosts": "no posts published yet.",
    "blog.none": "n/a",
    "blog.minRead": "min read",

    // Blog Sidebar
    "blog.categoriesHeading": "categories",
    "blog.allPosts": "All",

    // Blog Category Index
    "blog.introPrefix": "here theres posts about:",
    "blog.postsInCat": "posts:",
    "blog.emptyCat": "no updates in this category yet.",
    "blog.prevPage": "<- prev",
    "blog.nextPage": "next ->",
    "blog.pageInfo": "page",

    // Blog Post View
    "blog.published": "published",
    "blog.updated": "edited",
    "blog.mood": "mood",
    "blog.listening": "listening to",
    "blog.context": "context",
    "blog.tldr": "tl;dr",
    "blog.rating": "rating",
    "blog.prevPost": "<- previous",
    "blog.nextPost": "next ->",
    "blog.references": "// references",

    // Projects Index
    "projects.metaTitle": "Projects | Bagi-sh",
    "projects.metaDesc":
      "Open-source projects by bagi-sh — tools, and experiments.",
    "projects.heading": ":: projects",
    "projects.subtitle":
      "Open-source software and experiments. look's empty right? i will add more things here soon",
    "projects.overviewBtn": "Overview",
    "projects.readBookBtn": "Read docs",

    // Weekly Stats Widget
    "weeklyStats.topArtists": ":: top 3 artists",
    "weeklyStats.topAlbums": ":: top 3 albums",
    "weeklyStats.topTracks": ":: top 3 tracks",

    // Last.fm Profile Stats Page (/blog/musics/stats/)
    "lastfm.metaTitle": "My scrobbles | Bagi-sh",
    "lastfm.title": "Musical Statistics",
    "lastfm.subtitle":
      "My listening history, top albums, and most played artists. listenbrainz is taking long to calculate all my stats so some filters are without data",
    "lastfm.totalScrobbles": "playcount",
    "lastfm.totalArtists": "artists",
    "lastfm.period7d": "last week",
    "lastfm.period1m": "last month",
    "lastfm.periodAll": "all time",
    "lastfm.topAlbums": "// top albums in period",
    "lastfm.topArtists": "// top artists in period",
    "lastfm.topTracks": "// top tracks in period",
    "lastfm.reviewLink": "review",
    "lastfm.scrobbles": "plays",
    "lastfm.syncLive": "synced",
    "lastfm.syncCached": "cached",
    "lastfm.syncFetching": "fetching...",
    "lastfm.viewStatsBtn": "view scrobble stats",
    "lastfm.compareBtn": "compare your taste with mine",
    "lastfm.compareTitle": ":: compare music taste",
    "lastfm.compareHint":
      "Choose your platform and enter your public username to cross-check your Top 50 with mine.",
    "lastfm.comparePlaceholder": "your_listenbrainz_username",
    "lastfm.comparePlaceholderLb": "your_listenbrainz_username",
    "lastfm.comparePlaceholderLfm": "your_lastfm_username",
    "lastfm.compareDisclaimer": "this feature is not stable with Last.fm",
    "lastfm.compareDisclaimerLink": "understand why",
    "lastfm.compareSubmit": "[compare]",
    "lastfm.compareReroll": "[reroll matches]",
    "lastfm.compareClose": "[close]",
    "lastfm.compareLoading": "fetching public last.fm profile...",
    "lastfm.compareHeadline": "your music tastes match by",
    "lastfm.compareErrNotFound": "user not found.",
    "lastfm.compareErrPrivate":
      "This profile is private or has no public listening data.",
    "lastfm.compareErrGeneric":
      "Could not compare right now. Please try again.",

    // nostr guestbook/shoutwall
    "guestbook.anonymous": "anonymous",
    "guestbook.badgeAlt": "Badge from",
    "guestbook.errEmptyContent": "Write a message before submitting.",
    "guestbook.errPublishFailed":
      "No relay accepted the message. Please try again shortly.",
    "guestbook.ownerLabel": "bagi",
    "guestbook.syncing": "syncing relays...",
    "guestbook.synced": "synced",
    "guestbook.sending": "signing and sending...",
    "guestbook.sent": "entry published!",
    "guestbook.errModerated":
      "Your message contains terms or links not allowed on the wall.",
  },
} as const;

export type Lang = keyof typeof ui;
export type UiKey = keyof typeof ui.pt;

/**
 * Extracts language ('pt' or 'en') from pathname.
 */
export function getLangFromUrl(url: URL): Lang {
  const [, lang] = url.pathname.split("/");
  return lang === "en" ? "en" : "pt";
}

/**
 * Returns the standard BCP 47 locale tag for date/number formatting.
 */
export function getLocale(lang: Lang): string {
  return lang === "pt" ? "pt-BR" : "en-US";
}

/**
 * Helper returning translation function.
 */
export function useTranslations(lang: Lang) {
  return (key: UiKey): string => ui[lang][key] || ui.pt[key];
}
