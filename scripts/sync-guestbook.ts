import fs from "node:fs";
import path from "node:path";
import { SimplePool, useWebSocketImplementation } from "nostr-tools/pool";
import WebSocket from "ws";
import { GUESTBOOK_CONFIG } from "../src/config/indieweb";
import { mergeEventsIntoState } from "../src/lib/nostr/client";
import type {
  BlockedEventsData,
  GuestbookSnapshot,
} from "../src/lib/nostr/types";

if (typeof globalThis.WebSocket === "undefined") {
  useWebSocketImplementation(WebSocket);
}

const DATA_DIR = path.resolve(process.cwd(), "src/data");
const SNAPSHOT_PATH = path.join(DATA_DIR, "guestbook.json");
const BLOCKED_PATH = path.join(DATA_DIR, "blocked-events.json");

function readJson<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return fallback;
  }
}

async function main() {
  const current = readJson<GuestbookSnapshot>(SNAPSHOT_PATH, {
    lastSyncedAt: 0,
    entries: [],
  });
  const blocked = readJson<BlockedEventsData>(BLOCKED_PATH, {
    blockedIds: [],
  });
  const blockedSet = new Set(blocked.blockedIds);

  const relays = [...GUESTBOOK_CONFIG.relays];
  const pool = new SimplePool();

  try {
    const since = current.lastSyncedAt > 0 ? current.lastSyncedAt + 1 : 0;
    console.log(
      `Sincronizando guestbook (${GUESTBOOK_CONFIG.tag}) a partir de since=${since}...`,
    );

    const events = await pool.querySync(relays, {
      kinds: [1],
      "#t": [GUESTBOOK_CONFIG.tag],
      ...(since > 0 ? { since } : {}),
      limit: 500,
    });

    const { entries } = mergeEventsIntoState(events, {
      blockedIds: blockedSet,
      anonymousLabel: "anônimo",
      existingEntries: current.entries,
    });

    const maxEntryTs = entries.reduce(
      (max, e) => Math.max(max, e.pubDate, e.reply?.pubDate ?? 0),
      current.lastSyncedAt,
    );

    const nextSnapshot: GuestbookSnapshot = {
      lastSyncedAt: maxEntryTs,
      entries,
    };

    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(
      SNAPSHOT_PATH,
      `${JSON.stringify(nextSnapshot, null, 2)}\n`,
      "utf-8",
    );

    console.log(
      `Concluído: ${events.length} eventos lidos, ${entries.length} entradas totais salvas.`,
    );
  } finally {
    pool.close(relays);
  }
}

main().catch((err) => {
  console.error("Erro ao sincronizar guestbook:", err);
  process.exit(1);
});
