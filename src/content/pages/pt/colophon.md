---
title: "colophon"
description: "Arquitetura técnica deste site."
---

## Como o `bagi-sh.github.io` funciona por baixo dos panos

O projeto começou como um blog estático em Astro, mas acabei transformando ele numa arquitetura híbrida: boa parte do trabalho pesado acontece em **tempo de build** (resolvendo conteúdo local, puxando docs de repositórios externos e gerando snapshots de telemetria), enquanto o navegador assume com **hidratação seletiva**, cache local e uns motores de runtime que deixam o site com cara de ambiente Unix.

---

### 1. Build, Metadados Git & Pipeline de Markdown

Toda a base de compilação, foi pensada pra ser rápida e fortemente tipada:

**Injeção de Git & i18n:** No build, o Vite injeta o hash do commit atual (`__GIT_COMMIT__`) rodando `git rev-parse --short HEAD` via `execSync`. O roteamento já nasce bilíngue (`pt` e `en`) com prefixo explícito (`prefixDefaultLocale: true`).

**Content Collections & Memoização:** Uso Zod pra validar o schema de `blog`, `categories` e `bio` — já incluindo campos nativos de IndieWeb como `kind`, `inReplyTo`, `bookmarkOf`, `likeOf` e `syndication`. Pra não gargalar o build, `fetchBlogCollection()`, `fetchCategoriesCollection()` e `fetchBioCollection()` memoizam as promessas em memória (`blogCache`, `categoriesCache`, `bioCache`), filtram rascunhos quando `import.meta.env.DEV` é falso, ordenam por `pubDate` e calculam o tempo de leitura na base de 200 palavras por minuto.

**Markdown Customizado:** No `markdown.ts`, eu instancio um singleton do Shiki (`getShiki()` com o tema `github-dark`) pra syntax highlighting e estendo o `marked` (GFM) pra converter alertas do GitHub (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`) em `<div class="callout callout-*">`, gerar IDs âncora nos headings e envelopar tabelas em `<div class="table-container">` pra não quebrar o layout no mobile.

---

### 2. Ingestão de Docs Remotos & Cache por SHA/mtime

Em vez de ficar copiando e colando documentação dos meus outros projetos pra dentro do blog, montei um sistema em `src/data/projects.ts` e `src/lib/github-docs.ts` que puxa tudo direto da fonte:

**Cache em Três Camadas:** O `getProjectDocs()` combina um `Map` em memória (`docsCache`), deduplicação de promessas concorrentes (`inFlightDocs`) e persistência em disco em `.cache/github-docs/<slug>.json` (com versionamento de schema via `CACHE_SCHEMA_VERSION = 2`).

**Invalidação Inteligente:** Antes de baixar qualquer coisa, ele verifica a `sourceSignature`. Se existir um clone local do projeto (como `../Syncdap`), ele usa `local:<maxMtime>` baseado na modificação dos arquivos; se não, consulta a API de commits do GitHub pra pegar o `sha:<commit>` da branch (suportando `GITHUB_TOKEN`, bypass manual com `FORCE_REFRESH_DOCS=1` e fallback offline pro cache expirado se eu estiver sem internet).

**Montagem da Árvore & Paginação:** Sem pasta local, ele bate na API de trees (`git/trees/${branch}?recursive=1`) e baixa os `.md`, `.mdx` e `README.md` via `raw.githubusercontent.com`. Depois, funções como `parseNumericPrefix()` e `compareNames()` limpam e ordenam prefixos numéricos (ex: `01-getting-started` vira `getting-started`), constroem a árvore `DocsTreeNode[]` e fazem uma travessia **DFS (busca em profundidade)** pra gerar a paginação linear (`prev`/`next`), reescrevendo links relativos pras rotas `/en/docs/...` e imagens relativas pro `raw.githubusercontent.com` antes de compilar com `renderMarkdown()`.

---

### 3. Telemetria Musical & Comparador de Gosto

Como eu escuto música o dia inteiro, criei toda uma pipeline que mistura dados estáticos no build com atualizações em tempo real no cliente:

**ListenBrainz como Fonte Primária (com Fallback):** O `listenbrainz.ts` consulta a API v1 do ListenBrainz (`/listen-count`, `/playing-now`, `/listens?count=1` e `/stats/user/{user}/releases|artists|recordings` mapeados para `week`, `month` e `all_time`), mandando um `User-Agent` customizado com o hash do build no ambiente Node.js e puxando as capas pelo **Cover Art Archive** (`front-250`). Se o ListenBrainz estiver fora, `core.ts` e `now-playing.ts` caem automaticamente pro **Last.fm** (já filtrando aquele hash genérico de estrela cinza).

**Enriquecimento & Build Cache:** Como nem sempre vem foto de artista, o `build-cache.ts` resolve retratos pela API pública do **Deezer** no build (e no cliente, o `client.ts` usa a **iTunes Search API**, escalando as thumbs de `100x100bb` pra `300x300bb`). Tudo é deduplicado com `inFlightPromise` e salvo em `.cache/lastfm/stats.json` com TTL de 30 minutos, cruzando os álbuns ouvidos com as reviews publicadas no blog via `normalizeAlbumKey(artist, album)` e gerando o endpoint estático `/data/lastfm-stats.json`.

**Hidratação & Taste Compare:** No navegador, o `client.ts` renderiza o snapshot estático instantaneamente, compara o `totalScrobbles` remoto pra ver se ficou defasado e guarda períodos sob demanda (como `overall`) no `localStorage` (`bagi_lastfm_stats_v2`). O `Header.astro` puxa o `getNowPlaying()` ao vivo, e o `taste-compare.ts` calcula uma porcentagem de compatibilidade musical ponderada por ranking comparando o meu `tastePool` (Top 50) com o do visitante (com cache de 6h no `localStorage`).

---

### 4. Sindicação & IndieWeb

Pra manter o site bem integrado à web aberta sem depender de algoritmos externos

O build gera três endpoints estáticos unificando os posts em `pt` e `en`: `/rss.xml` (**RSS 2.0**), `/feed.json` (**JSON Feed v1.1**) e `/blogroll.opml` (**OPML 2.0**).

Todo o markup semântico usa **Microformats2** (`h-card`, `h-feed`, `h-entry`, `u-syndication`, `u-like-of`) junto com links `rel="me"` pra verificação de identidade.

---

### 5. Runtime no Navegador: Route Guard, Shell Virtual & Chaos Engine

Na camada de cliente, eu quis trazer uma estética e interatividade de terminal:

**404 Route Guard:** O `route-guard.ts` intercepta cliques em links internos e dispara uma requisição `HEAD` rápida (com fallback para `GET` se retornar `405`) controlada por um `AbortController` de `1500ms`. Se a página ou a versão traduzida não existir, ele barra a navegação e abre o modal TUI `:: [404_GUARD]`.

AH e não posso esquecer... tem alguns easter eggs super legais por ai, você deveria tentar achar
