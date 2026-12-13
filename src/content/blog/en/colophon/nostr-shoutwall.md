---
title: "guestbook feature description"
description: "how i manage to do a serverless guestbook"
pubDate: 2026-12-12
category: "colophon"
tags: ["typescript", "nostr", "guestbook", "tecnical stuff"]
context: "im trying to have a better colophon"
listeningTo: "HELLBOY album - lil peep"
externalLinks:
  - label: "Repository"
    url: "https://github.com/bagi-sh/bagi-sh.github.io"
---

so, my most recent major feature: the shoutwall, or guestbook (im using both names, cause why not?).

its been quite a long time since i wanted to make a guestbook, cause i saw one on another site while surfing some webrings.

i went through too many ideas without knowing exactly how to pull it off. at first, i was thinking about using pull requests or issues on a github repo, maybe with a cloudflare worker. the google forms idea was also on the table, and after a while i even considered using bluesky's AT protocol (i think thats the name, idk), but if i did it by fetching comments from a post, it wouldnt really be for "guests"—like, you would already need a bluesky account and everyone would see your handle, yk? so i kept searching, and i found the NOSTR protocol.

## Note and Other Stuff Transmitted by Relays

well, nostr is a decentralized communication protocol built on websockets, and its philosophy is being fully open and resistant to internet "censorship". it works by giving you a cryptographic key pair that becomes your identity—basically, you can send messages to multiple relays and sign them with your private key. a relay is just a websocket server that receives messages and stores them.

so the whole thing becomes super simple with this protocol. using the `nostr-tools` library, the client can generate ephemeral keys for each guest. i made a tag called `bagi-guestbook-v1` (its like a # on other social medias) so the client can fetch and publish posts under it. i also built a cache that stores all messages in a json file, since most relays eventually purge messages from one-time posters (and since the client generates a brand new key for every post, this is pretty much required).

to test all this, i sent the shoutwall link to some friends (which is why there are a lot of pt posts) and it worked great—the client lets you add a name and signature in the metadata and broadcasts to 4 relays at the same time. however, after seeing some of the jokes my friends were posting, i decided to build some moderation for it.

## moderation and replies

ehh, so, i always planned for this site not to be strictly kid-friendly, so swearing and etc is fine, but things can get messy fast with anonymous messages, yk? so i made a word blacklist paired with a script that sanitizes inputs (`MoDeRN` and `modern` evaluate to the same word, same for `"b1tch"` or `"b.i.t.c.h"`, which all normalize to `"bitch"`). overall i wasnt trying to ban regular swearing—just genuinely offensive or criminal stuff, plus spam/scams like `"crypto free"` and etc.

as for replies, i wrote a script that fetches shouts and lets me reply using my own personal keys. my public key is stored in the site config to pull those replies, so only messages signed with my key show up in the reply field.

its pretty simple though

the client can also fetch messages in runtime, and if you are surfing without javascript or just want to use you own key, you can publish a message on your own client. you just need to put "bagi-guestbook-v1" on the tags of a kind 1 post. the name and signature field is optional and fallback to "anonymous", but if you want anyway, the json of your post need to be like this:

```json
{
  "kind": 1,
  "created_at": 1765585140,
  "tags": [
    ["t", "bagi-guestbook-v1"],
    ["guest_name", "mauricinho do grau"],
    ["guest_sig", "your signature"],
    ["guest_sig_type", "url|badge|text"]
  ],
  "content": "message text",
  "pubkey": "<pubkey_hex>",
  "id": "<event_id_hex>",
  "sig": "<assinatura_schnorr_hex>"
}
```

using a CLI client like NAK it would be like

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

is a simple archteture a think... see you next time
