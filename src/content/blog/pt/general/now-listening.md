---
title: "o problema de sincronizar os stats do DAP"
description: "uma coisa que tá me incomodando esses dias"
pubDate: 2026-11-29
category: "general"
tags: ["lastfm", "DAP"]
highlightType: project
---

Então, recentemente não ter meu status de "ouvindo agora" (_now listening_) tá me dando uma agonia real. Uma parada que eu curtia no Spotify era a atividade no Discord, é mó daora compartilhar o que você tá ouvindo. Desde que migrei pro meu player com Rockbox (inclusive vou fazer um post só sobre ele depois), fiquei sem essa função.

Eu só não meti uma gambiarra ainda porque pelo menos consigo atualizar meus stats em sessões usando o arquivo `.scrobbler.log`, mas agora quero resolver isso de vez. Tô pensando em codar um "daemon" novo ou algo do tipo pra sincronizar meu _now listening_. Aqui vou compartilhar minhas primeiras ideias de como desenvolver isso.

Antes de mais nada:

## O hardware e o SO

Meu aparelho em específico roda Android 4.2.2 (sim, é aquela cópia do iPod da Innioasis). A vantagem disso é que eu posso simplesmente gerar um binário executável ELF estático e usar ADB. Só que vou precisar entender melhor como o port do Rockbox roda nele. Pelo que pesquisei até agora, ele roda em single-core, de forma cooperativa (com uma thread só fazendo várias coisas), dentro de um APK com o código do Rockbox — a maior diferença é que ele não roda em _bare-metal_.

## Um plano??

A real é que eu não quero complicar isso demais. Já tenho um scrobbler pros arquivos `.scrobbler.log`, então ia dar muito B.O. ter que desduplicar músicas entre dois scrobblers. Por isso decidi que esse projeto vai atualizar **só** o _now listening_.

Eu planejo que o fluxo de tempo de execução seja assim: primeiro vou rodar o ELF via ADB e ele vai caçar o PID do Rockbox (ou posso usar `run-as org.rockbox`). Depois disso ele vai ficar monitorando `/proc/{PID}/fd`, que é onde o Rockbox deixa o arquivo que tá decodificando no momento (ainda não tenho certeza se aparece como symlink ou não).

Meu daemon, vigiando essa pasta, vai esperar o arquivo mudar e, assim que detectar um novo, vai puxar os metadados dele. Aqui é essencial que o arquivo tenha metadados — principalmente nome, artista e duração. Isso porque o Rockbox só mantém o arquivo em `fd/` por uns ~200ms e depois joga tudo pra RAM. Tendo a duração, eu consigo manter o _now listening_ ativo pelo tempo certinho da faixa.

Toda vez que uma música acaba, o Rockbox salva no log do scrobbler. Vou usar isso também pra ter certeza de que a faixa foi ouvida até o fim, e não pausada ou algo assim. Na moral, stats mais específicos tipo pausas eu simplesmente não tenho como ter certeza absoluta, então nem vou mexer com isso.

Depois disso tudo, o daemon vai tá pronto pra atualizar o _now listening_ ao vivo e dinamicamente, baseado no tempo de duração da música. É aí que o "ELF estático" faz mais sentido: os certificados SSL dessa versão antiga do Android não são mais aceitos pela API do Last.fm. Por isso vou compilar o binário direto com os certificados na raiz usando crates de TLS do Rust, como se fosse pra um embarcado ou coisa assim.

Também quero fazer uma parada compatível com o `syncdap`. Provavelmente vou criar um comando na CLI pra instalar isso automaticamente no DAP.

## Conclusão

Acho que vai ser daora escrever isso, tinha tempo que eu tava querendo um projeto novo de "baixo nivel" ou pelo menos em uma linguagem de baixo nivel. Ultimamente eu só to atualizando o syncdap (que é em python). Além disso, vai ser a primeira vez usando Rust em um projeto de vdd, sempre achei essa linguagem muito confusa (e é mesmo)

No geral acho que era isso, em breve trarei mais atualizações quando eu escrever algum codigo
