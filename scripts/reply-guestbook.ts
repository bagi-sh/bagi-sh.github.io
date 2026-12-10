import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { stdin as input, stdout as output } from "node:process";
import readline from "node:readline/promises";
import {
  finalizeEvent,
  getPublicKey,
  nip19,
  verifyEvent,
  type Event,
} from "nostr-tools";
import { SimplePool, useWebSocketImplementation } from "nostr-tools/pool";
import WebSocket from "ws";
import { GUESTBOOK_CONFIG } from "../src/config/indieweb";
import {
  getReplyTargetId,
  getTag,
  isValidOwnerReply,
} from "../src/lib/nostr/client";
import type { BlockedEventsData } from "../src/lib/nostr/types";

if (typeof globalThis.WebSocket === "undefined") {
  useWebSocketImplementation(WebSocket);
}

const NSEC_PATH = path.join(os.homedir(), ".config", "bagi-guestbook", "nsec");
const BLOCKED_PATH = path.resolve(
  process.cwd(),
  "src/data/blocked-events.json",
);

function loadSecretKey(): Uint8Array {
  const raw =
    process.env.NOSTR_NSEC?.trim() ||
    (fs.existsSync(NSEC_PATH)
      ? fs.readFileSync(NSEC_PATH, "utf-8").trim()
      : "");

  if (!raw) {
    throw new Error(
      `Chave privada não encontrada. Salve sua nsec em ${NSEC_PATH} (chmod 600) ou defina NOSTR_NSEC.`,
    );
  }

  const decoded = nip19.decode(raw);
  if (decoded.type !== "nsec") {
    throw new Error("A chave fornecida não é uma nsec válida.");
  }
  return decoded.data;
}

function loadBlockedIds(): Set<string> {
  if (!fs.existsSync(BLOCKED_PATH)) return new Set();
  try {
    const data = JSON.parse(
      fs.readFileSync(BLOCKED_PATH, "utf-8"),
    ) as BlockedEventsData;
    return new Set(data.blockedIds ?? []);
  } catch {
    return new Set();
  }
}

async function main() {
  const secretKey = loadSecretKey();
  const derivedPubkey = getPublicKey(secretKey);

  if (
    GUESTBOOK_CONFIG.ownerPubkeyHex &&
    GUESTBOOK_CONFIG.ownerPubkeyHex.toLowerCase() !==
      derivedPubkey.toLowerCase()
  ) {
    console.warn(
      `Aviso: a pubkey derivada da nsec (${derivedPubkey}) difere de GUESTBOOK_CONFIG.ownerPubkeyHex.`,
    );
  }

  const blockedIds = loadBlockedIds();
  const relays = [...GUESTBOOK_CONFIG.relays];
  const pool = new SimplePool();
  const rl = readline.createInterface({ input, output });

  try {
    console.log("Buscando entradas do guestbook nos relays...");
    const events = await pool.querySync(relays, {
      kinds: [1],
      "#t": [GUESTBOOK_CONFIG.tag],
      limit: 150,
    });

    const entries: Event[] = [];
    const ownerReplies = new Map<string, Event>();

    for (const ev of events) {
      if (ev.kind !== 1 || blockedIds.has(ev.id) || !verifyEvent(ev)) continue;

      const targetId = getReplyTargetId(ev);
      if (targetId) {
        if (
          isValidOwnerReply(ev) ||
          ev.pubkey.toLowerCase() === derivedPubkey.toLowerCase()
        ) {
          const existing = ownerReplies.get(targetId);
          if (!existing || ev.created_at > existing.created_at) {
            ownerReplies.set(targetId, ev);
          }
        }
      } else if (ev.content.trim()) {
        entries.push(ev);
      }
    }

    entries.sort((a, b) => b.created_at - a.created_at);

    if (entries.length === 0) {
      console.log("Nenhuma mensagem encontrada.");
      return;
    }

    console.log("\n--- Mensagens no Guestbook ---");
    entries.forEach((ev, idx) => {
      const name = getTag(ev, "guest_name") || "anônimo";
      const date = new Date(ev.created_at * 1000).toLocaleString("pt-BR");
      const status = ownerReplies.has(ev.id) ? "[RESPONDIDA]" : "[PENDENTE]";
      console.log(
        `\n[${idx + 1}] ${status} ${name} (${date}) — ID: ${ev.id.slice(0, 12)}...`,
      );
      console.log(`    "${ev.content.replace(/\n/g, " ")}"`);
    });

    const choiceRaw = await rl.question(
      "\nNúmero da mensagem para responder (ou Enter para sair): ",
    );
    if (!choiceRaw.trim()) return;

    const index = Number.parseInt(choiceRaw, 10) - 1;
    const selected = entries[index];
    if (!selected) {
      console.log("Índice inválido.");
      return;
    }

    if (ownerReplies.has(selected.id)) {
      const overwrite = await rl.question(
        "Essa mensagem já tem resposta. Publicar uma nova resposta mesmo assim? (s/N): ",
      );
      if (overwrite.trim().toLowerCase() !== "s") return;
    }

    const replyText = await rl.question("Sua resposta: ");
    if (!replyText.trim()) {
      console.log("Resposta vazia cancelada.");
      return;
    }

    const replyEvent = finalizeEvent(
      {
        kind: 1,
        created_at: Math.floor(Date.now() / 1000),
        tags: [
          ["t", GUESTBOOK_CONFIG.tag],
          ["e", selected.id, relays[0], "reply"],
          ["p", selected.pubkey],
        ],
        content: replyText.trim(),
      },
      secretKey,
    );

    console.log("\nPublicando resposta assinada nos relays...");
    const results = await Promise.allSettled(pool.publish(relays, replyEvent));
    const okCount = results.filter((r) => r.status === "fulfilled").length;

    console.log(`Concluído! Aceito por ${okCount}/${relays.length} relays.`);
    console.log(`Event ID da resposta: ${replyEvent.id}`);
  } finally {
    rl.close();
    pool.close(relays);
  }
}

main().catch((err) => {
  console.error("Erro:", err instanceof Error ? err.message : err);
  process.exit(1);
});
