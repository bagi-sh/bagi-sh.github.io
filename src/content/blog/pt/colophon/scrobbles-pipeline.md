---
title: "descrição das features de scrobble"
pubDate: 2026-12-14
category: colophon
description: "explicando como funcionam as features relacionadas a stats de música"
tags: ["scrobbles", "listenbrainz", "features"]
featured: false
mood: "anxious"
context: "refatorando algumas partes do site"
kind: "article"
externalLinks:
  - label: "repositório GitHub"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
---

então, como vc talvez tenha visto no primeiro post dessa categoria, eu disse que tava planejando fazer um post sobre as features do "lastfm" (n é mais lastfm mas vc entendeu oq eu quero dizer).

enfim, tá aqui. o listenbrainz n calculou ainda todos meus stats, mas pelo menos ele ja tem stats semanais e mensais. as features continuam indisponiveis de qlqr jeito pq... slá

## 1. Toggles nas configs (`src/config/site.ts`)

então, quando o lastfm fechou a API dele no começo de dezembro, eu n tava preparado pra isso... me pegou completamente de surpresa, ai na época eu fiz um toggle nas configs pra desligar todas as features, ja que elas n funcionavam, pra eu poder achar uma solução. a config agora tá desse jeito

```ts
features: {
  scrobblesEnabled: true,
  listenbrainzEnabled: true,
  lastfmFallbackEnabled: false,
  clientPollingEnabled: false,
}
```

no começo, eu só desabilitei, ai depois eu criei uma conta nova no listenbrainz e comecei a arrumar. como eu n queria reescrever tudo, eu tentei criar um adaptador que funcionaria com o codigo legado, adaptando ele pras respostas da API do listenbrainz — tipo, o codigo busca do listenbrainz, adapta o json que veio na resposta pra um formato parecido com o formato do lastfm, pro meu codigo antigo conseguir funcionar com ele, tlgd? e ai ele usa o lastfm como fallback, mas n funciona tb, pq minha API é de conta gratuita.

recentemente porém, eu adicionei mais campos no toggle, ai acabou ficando igual esse ai em cima. ele consegue ativar scrobbles (o que ativa todas as paginas, widgets e features relacionadas a scrobble) e consegue desativar client polling, lastfm e listenbrainz separadamente.

essas alterações nas configurações vieram junto com um refactor meio grande, em resumo, agora eu n preciso mais daquela gambiarra toda, e o listenbrainz virou o principal de vdd, com o fallback desligado até o dia que talvez eu queira pagar um coiso mensal

## 2. o cache em tempo de build (`src/lib/scrobbles/build-cache.ts`)

como eu quero minimizar chamadas e scripts em runtime, pra manter o site estático e amigável pra quem n usa js, eu gero todos os stats num cache, com um top 50 pra cada periodo que dá pra filtrar (semanal, mensal, este ano, ano passado e geral)

aliás, o cache do "ano passado" só é atualizado em janeiro, tlgd?

mas talvez vc esteja se perguntando, "pq top 50 se vc só mostra um top6 em cada filtro?"

bom, eu tb fiz o `src/lib/scrobbles/taste-compare.ts`, que consegue buscar um top 50 de um periodo de um usuário público do listenbrainz e comparar com o meu. é bem simples na real, ele só mostra alguns matches entre a gente, vai que eu acho meu gêmeo?

## 3. Fallback de imagens

mesmo agora que eu to adorando o musicbrainz, eu reconheço que ele tb tem alguns problemas, ele é bem limitado nos dados de alguns artistas n tão famosos. o banco de capas e imagens (que eu esqueci o nome agora) geralmente n tem imagem pra alguns dos artistas que eu gosto.

por causa disso, eu tb fiz uma função que pesquisa fotos no deezer, e se n achar nenhuma, eu tb tenho outro fallback pra capa de algum album do artista, que é bem mais facil de achar no banco do musicbrainz
