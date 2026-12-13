---
title: "descrição da feature de guestbook"
description: "como eu consegui fazer um guestbook serverless"
pubDate: 2026-12-12
category: "colophon"
tags: ["typescript", "nostr", "guestbook", "coisas tecnicas"]
context: "to tentando ter um colophon melhor"
listeningTo: "HELLBOY album - lil peep"
externalLinks:
  - label: "repositório"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
---

então, minha feature principal mais recente: o shoutwall, ou guestbook (to usando os dois nomes, pq pq n?) é algo que eu queria fazer ja faz um bom tempo, pq eu vi um em outro site enquanto navegava por uns webrings.

eu passei por ideias demais sem saber exatamente como colocar isso pra funcionar. no inicio, eu tava pensando em usar pull requests ou issues num repo do github, talvez com algum cloudflare worker. a ideia do google forms tb tava na mesa, e depois de um tempo eu até cogitei usar o AT protocol do bluesky (acho que é esse o nome, slá), mas se eu fizesse isso puxando os comentarios de um post, n ia ser exatamente pra "visitantes" — tipo, vc ja ia precisar ter uma conta no bluesky e todo mundo ia ver seu @, tlgd? ai eu continuei pesquisando, e achei o protocolo nostr.

## note and other stuff transmitted by relays

bem, o nostr é um protocolo de comunicação descentralizado feito em cima de websockets, e a filosofia dele é ser totalmente aberto e resistente a "censura" na internet. ele funciona te dando um par de chaves criptograficas que vira a sua identidade — basicamente, vc pode mandar mensagens pra varios relays e assinar elas com a sua chave privada. um relay é só um servidor websocket que recebe mensagens e guarda elas.

ai a coisa toda fica super simples com esse protocolo. usando a lib `nostr-tools`, o client consegue gerar chaves efemeras pra cada visitante. eu criei uma tag chamada `bagi-guestbook-v1` (é tipo uma # em outras redes sociais) pro client poder buscar e publicar posts com ela. tb fiz um cache que salva todas as mensagens num arquivo json, ja que a maioria dos relays acaba apagando mensagens de quem posta uma vez só e nunca mais (e como o client gera uma chave nova pra cada post, isso é praticamente obrigatorio).

pra testar tudo isso, eu mandei o link do shoutwall pra uns amigos (é por isso que tem um monte de post em pt) e funcionou mto bem — o client deixa vc colocar nome e assinatura nos metadados e manda pra 4 relays ao mesmo tempo. mas depois de ver umas piadas que meus amigos tavam postando, eu decidi fazer uma moderação pra ele.

## moderação e respostas

ehh, então, eu sempre planejei que esse site n ia ser exatamente family friendly, então palavrão e etc ta de boa, mas as coisas podem sair do controle mto rapido com mensagens anonimas, né? ai eu fiz uma blacklist de palavras junto com um script que sanitiza o que é digitado (`MoDeRN` e `modern` viram a mesma palavra, a mesma coisa pra `"b1tch"` ou `"b.i.t.c.h"`, que tudo vira só `"bitch"`). no geral eu n tava tentando banir palavrão comum só coisas realmente ofensivas ou criminosas mesmo, coisas que eu nem tenho coragem de citar aqui... além de spam/golpe tipo `"crypto free"` e etc.

sobre as respostas, eu fiz um script que puxa os shouts e me deixa responder usando minhas proprias chaves pessoais. minha chave publica fica salva nas configs do site pra puxar essas respostas, ai só mensagens assinadas com a minha chave aparecem no campo de resposta.

é bem simples até

o client tb consegue buscar mensagens em runtime, e se vc tiver navegando sem javascript ou só quiser usar sua propria chave, vc pode publicar uma mensagem pelo seu proprio client. vc só precisa colocar `"bagi-guestbook-v1"` nas tags de um post kind 1. os campos de nome e assinatura são opcionais e caem no fallback pra `"anonymous"`, mas se vc quiser preencher mesmo assim, o json do seu post precisa ficar assim:

```json
{
  "kind": 1,
  "created_at": 1765585140,
  "tags": [
    ["t", "bagi-guestbook-v1"],
    ["guest_name", "mauricinho do grau"],
    ["guest_sig", "sua assinatura"],
    ["guest_sig_type", "url|badge|text"]
  ],
  "content": "texto da mensagem",
  "pubkey": "<pubkey_hex>",
  "id": "<event_id_hex>",
  "sig": "<assinatura_schnorr_hex>"
}
```

usando um client cli tipo o nak ficaria assim

```shell
nak event \
  -k 1 \
  -c "Salve! Passando pelo guestbook via terminal." \
  -t t=bagi-guestbook-v1 \
  -t guest_name="mauricinho do grau" \
  -t guest_sig="https://exemplo.com" \
  -t guest_sig_type="url" \
  wss://relay.damus.io wss://nos.lol

```

é uma arquitetura bem simples eu acho... até a proxima
