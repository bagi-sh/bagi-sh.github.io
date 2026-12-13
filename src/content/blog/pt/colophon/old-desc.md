---
title: "Resumo breve do funcionamento do site"
description: "uma analise rapida da estrutura do site e das principais features"
pubDate: 2026-12-12
category: "colophon"
tags: ["typescript", "astro", "web dev", "coisas técnicas"]
context: "reorganizando alguns posts e categorias."
externalLinks:
  - label: "Repositório do site"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
---

oi pessoa curiosa, espero que esteja bem. esse post se trata de uma migração do antigo colophon. vai ser um resumo rapido de cada feature pq planejo fazer um post para cada feature principal em breve. eu vou tentar ser mais didático do que tecnico aqui, então se quiser mais detalhes ou tiver duvidas, pode olhar o repositório com o código original, ou me mandar uma mensagem no discord sla

## 1: Frameworks

no inicio eu queria apenas fazer um site portifolio com um blog extremamente simples com posts ordenados em linha do tempo em um feed unico, sem categorias nem shoutwall nem nada do que tem hoje. Pra isso minha ideia central era usar o framework astro com scripts de build pra poder escrever posts em markdown e puxar documentação, readme e etc dos meus repositórios do github.

isso ainda acontece hoje em dia. grande parte do meu site é escrito em markdown e juntado no html em tempo de compilação, ai eu só preciso fazer os layouts das paginas nos arquivos astro e ele preenche o conteúdo com meus arquivos markdown.

cara fala a verdade, markdown é perfeito né? como não amar?

enfim o astro usa por padrão o framework do vite e também o shiki para temas de syntax highlight tipo esse:

### `scripts/sync-guestbook.ts`

```typescript
function readJson<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return fallback;
  }
}
```

as depêndencias do projeto são bem simples no geral:

### `package.json`

```json
{
  "name": "bagi-sh",
  "type": "module",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    // script defs
  },
  "dependencies": {
    "@types/marked": "^5.0.2",
    "astro": "^4.16.18",
    "marked": "^18.3.0",
    "nostr-tools": "^2.26.1"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.4",
    "@types/node": "^26.6.10",
    "@types/ws": "^8.18.2",
    "tsx": "^4.23.15",
    "typescript": "^5.7.2",
    "ws": "^8.23.2"
  }
}
```

## 2. Principais Features e Páginas

bem, sobre a organização do site, a maior complicação de tudo é ele ser bilingue. oq eu faço pra organizar isso é utilizar o i18n para todo tipo de tradução de UX e layout e etc, junto com alguns arquivos de configuração. assim, eu defino layout de paginas e etc na pasta `src/components` e faço na pasta `src/pages` apenas a chamada de cada component com `import <componentName> from '../../components/<componentName>';` as configurações em `src/config/navigation.ts` se resumem a definição de rotas e urls e etc de forma centralizada, além do `src/lib/navigation.ts` e dp `src/lib/route-guard.ts` que servem para evitar trocar de linguagem em paginas que ainda não possuem tradução e para outros tipos de logica de navegação e metadados.

### Documentação e portifolio

Então sobre essa parte, ela ainda não ta em seu estado perfeito, tem muita coisa a ser feita mas ela já ta bem legal. o que ela faz é puxar dados e documentação dos meus projetos nos repositorios do github, e puxando os arquivos de markdown, ela organiza na ordem correta, ou na posição correta e o astro faz o trabalho de colocar tudo no layout html em tempo de compilação.

como eu passo bastante por compilações pra testar o codigo que eu faço eu também precisava de uma forma de diminuir as requests de nos servers do github, então ela também tem função de cache pode puxar documentação direto do meu repositório local em disco quando estou desenvolvendo offiline

Como primeiro test eu usei o syncdap apenas por eu ter feito uma pasta de docs/ pra ele usando uma IA (desculpa mas ninguém gosta de escrever documentação) que tem todas as especificações e explicações ordenadas em capitulos nos nomes dos arquivos e pastas. o `src/lib/github-docs` tem funções especificas para buscar os arquivos formando uma lista ordenada perfeita, além de sanitização de nomes (1-getting-started.md vira 1. Getting Started). depois que ele puxa todas as paginas e capitulos e organiza tudo, ele renderiza no arquivo `src/pages/{lang}/docs/[...slug].astro` que ja tem o layout preparado para todos os arquivos markdown. o mesmo vale pro arquivo readme, só que ainda mais simples já que é um arquivo unico e não uma documentação ordenada.

eu acho que a documentação ta bem legal, mas para o a aba de projetos, ter apenas o readme é meio meeh... eu quero pensar em algo especial para cada projeto depois, mas por enquanto eu to me focando em outras partes do site.

## Music stats e Guestbook

no momento as features de music stats estão desativadas né, mas eu tenho varias delas congeladas, esperando só o listenbrainz fazer os calculos dos meus status no banco de dados deles.

essas duas features eu quero fazer posts separados só pra elas então nem sei pq criei esse capitulo aqui KKKKK mas tudo bem, fica aqui anotado que tenho que fazer post sobre elas

não sei sobre oque mais escrever...

como eu tinha dito antes, o rss.xml e o feed.json já estão no site. sabia que ele são gerados dinamicamente na build tabém?

acho que era isso até mais...
