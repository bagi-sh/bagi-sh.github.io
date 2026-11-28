---
# ==============================================================================
# REFERÊNCIA COMPLETA DE METADADOS DO BLOG (src/content/config.ts)
# Nota: Com `draft: true`, este arquivo só aparece no `npm run dev` (nunca em produção).
# ==============================================================================

# --- OBRIGATÓRIOS ---
title: "Guia de Sintaxe: Todos os Metadados e Mídia"
pubDate: 2026-11-28
category: "tech" # Deve corresponder ao `id` de um arquivo em src/content/categories/pt/

# --- RESUMO & REVISÃO ---
description: "Arquivo de referência mostrando todos os campos do frontmatter e exemplos de fotos/vídeos."
tldr: "Resumo em uma frase para aparecer na listagem e no topo do post."
updatedDate: 2026-11-28
draft: true # Mude para `false` quando quiser publicar em produção

# --- CLASSIFICAÇÃO & SÉRIES ---
tags: ["referência", "markdown", "astro"]
series: "Guias do Blog"
seriesOrder: 1

# --- DESTAQUES & CAPA ---
featured: false # Se `true`, aparece no Quadro de Destaques do /pt/blog/
highlightType: "essay" # Opções: "album" | "project" | "essay" | "standard"
coverImage: "/icons/avatar.png" # Imagem de capa exibida no topo do artigo
readingTime: "3 min de leitura" # Opcional (se omitido, é calculado automaticamente)

# --- CONTEXTO PESSOAL (para reler no futuro) ---
mood: "focado & metódico"
listeningTo: "Aphex Twin - Selected Ambient Works 85-92"
context: "escrevendo no ThinkPad tarde da noite"

# --- METADADOS DE RESENHA / MÚSICA (opcionais) ---
rating: 9.0 # Nota de 0 a 10
albumInfo:
  artist: "Aphex Twin"
  album: "Selected Ambient Works 85-92"
  year: 1992
  genre: "Ambient Techno / IDM"

# --- LINKS EXTERNOS ---
externalLinks:
  - label: "Repositório do Site"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
  - label: "Last.fm"
    url: "https://www.last.fm/user/nerokkj"
---

Este arquivo serve como gabarito de referência para escrever novos posts em Markdown.

## 1. Como inserir fotos

Coloque suas imagens dentro da pasta `public/` (por exemplo, `public/images/posts/minha-foto.png`) e referencie com caminho absoluto começando por `/`:

![Texto alternativo da imagem](/icons/avatar.png)

Se quiser adicionar uma legenda abaixo da foto, você pode usar HTML direto:

<figure>
  <img src="/icons/avatar.png" alt="Exemplo com legenda" />
  <figcaption>Legenda opcional da imagem.</figcaption>
</figure>

## 2. Como inserir vídeos

Para vídeos locais colocados em `public/videos/demo.mp4`:

```html
<video controls width="100%">
  <source src="/videos/demo.mp4" type="video/mp4" />
  Seu navegador não suporta vídeo HTML5.
</video>
```

## 3. Blocos de código com Syntax Highlighting

```c
#include <stdio.h>

int main(void) {
    printf("Hello, bagi-sh!\n");
    return 0;
}
```
