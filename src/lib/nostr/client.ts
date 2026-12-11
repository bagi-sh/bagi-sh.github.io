import {
  finalizeEvent,
  generateSecretKey,
  SimplePool,
  verifyEvent,
  type Event,
} from "nostr-tools";
import { GUESTBOOK_CONFIG } from "../../config/indieweb";
import { useTranslations, type Lang } from "../../i18n/ui";
import { resolveFormSignature } from "./form";
import type { GuestbookEntry, GuestbookReply, SigType } from "./types";
import { hasBlockedContent } from "./moderation.ts";

const OWNER_PUBKEY_REGEX = /^[0-9a-f]{64}$/i;

export function getTag(event: Event, name: string): string | undefined {
  return event.tags.find((t) => t[0] === name)?.[1];
}

export function getReplyTargetId(event: Event): string | undefined {
  const explicitReply = event.tags.find(
    (t) => t[0] === "e" && t[3] === "reply",
  );
  if (explicitReply?.[1]) return explicitReply[1];
  const fallbackE = event.tags.find((t) => t[0] === "e");
  return fallbackE?.[1];
}

export function isValidOwnerReply(event: Event): boolean {
  const owner = GUESTBOOK_CONFIG.ownerPubkeyHex.trim().toLowerCase();
  if (!OWNER_PUBKEY_REGEX.test(owner)) return false;
  return event.pubkey.toLowerCase() === owner;
}

export function eventToEntry(
  event: Event,
  anonymousLabel: string,
): GuestbookEntry {
  const { maxNameLength, maxSigLength, maxContentLength } =
    GUESTBOOK_CONFIG.limits;
  const rawName = (getTag(event, "guest_name") || "").trim();
  const rawSig = (getTag(event, "guest_sig") || "").trim();
  const rawType = getTag(event, "guest_sig_type");

  const sigType: SigType =
    rawType === "badge" || rawType === "link" ? rawType : "text";

  return {
    id: event.id,
    name: (rawName || anonymousLabel).slice(0, maxNameLength),
    sig: rawSig.slice(0, maxSigLength),
    sigType,
    content: event.content.trim().slice(0, maxContentLength),
    pubDate: event.created_at,
  };
}

export function mergeEventsIntoState(
  events: Event[],
  options: {
    blockedIds?: Set<string>;
    anonymousLabel?: string;
    existingEntries?: GuestbookEntry[];
  } = {},
): {
  entries: GuestbookEntry[];
  orphanReplies: Map<string, GuestbookReply>;
} {
  const blocked = options.blockedIds ?? new Set<string>();
  const anonymousLabel = options.anonymousLabel ?? "anônimo";

  const entriesMap = new Map<string, GuestbookEntry>();
  for (const existing of options.existingEntries ?? []) {
    if (!blocked.has(existing.id)) {
      const cleaned =
        existing.reply && blocked.has(existing.reply.id)
          ? { ...existing, reply: undefined }
          : existing;
      entriesMap.set(cleaned.id, cleaned);
    }
  }

  const repliesByTarget = new Map<string, GuestbookReply>();

  for (const ev of events) {
    if (ev.kind !== 1 || blocked.has(ev.id) || !verifyEvent(ev)) continue;

    const targetId = getReplyTargetId(ev);
    if (targetId) {
      if (!isValidOwnerReply(ev)) continue;
      const prev = repliesByTarget.get(targetId);
      if (!prev || ev.created_at > prev.pubDate) {
        repliesByTarget.set(targetId, {
          id: ev.id,
          content: ev.content.trim(),
          pubDate: ev.created_at,
        });
      }
      continue;
    }

    if (!ev.content.trim()) continue;
    if (
      hasBlockedContent({
        name: getTag(ev, "guest_name"),
        sig: getTag(ev, "guest_sig"),
        content: ev.content,
      })
    ) {
      continue;
    }
    if (!entriesMap.has(ev.id)) {
      entriesMap.set(ev.id, eventToEntry(ev, anonymousLabel));
    }
  }

  const orphanReplies = new Map<string, GuestbookReply>();

  for (const [targetId, reply] of repliesByTarget.entries()) {
    const parent = entriesMap.get(targetId);
    if (parent) {
      if (!parent.reply || reply.pubDate > parent.reply.pubDate) {
        parent.reply = reply;
      }
    } else if (!blocked.has(targetId)) {
      // Útil em runtime quando o dono respondeu a uma entrada já vinda do build estático
      orphanReplies.set(targetId, reply);
    }
  }

  const entries = Array.from(entriesMap.values()).sort(
    (a, b) => b.pubDate - a.pubDate,
  );

  return { entries, orphanReplies };
}

export async function publishGuestbookEntry(params: {
  honeypot: string;
  nome: string;
  assinatura: string;
  isBadge: boolean;
  conteudo: string;
  lang?: Lang;
}): Promise<GuestbookEntry | null> {
  if (params.honeypot.trim() !== "") return null;

  const lang = params.lang ?? "pt";
  const t = useTranslations(lang);
  const { maxNameLength, maxSigLength, maxContentLength } =
    GUESTBOOK_CONFIG.limits;

  const content = params.conteudo.trim().slice(0, maxContentLength);
  if (!content) {
    throw new Error(t("guestbook.errEmptyContent"));
  }

  const guestName = (params.nome.trim() || t("guestbook.anonymous")).slice(
    0,
    maxNameLength,
  );
  const { sigValue, sigType } = resolveFormSignature(
    params.assinatura,
    params.isBadge,
  );
  if (
    hasBlockedContent({
      name: guestName,
      sig: sigValue,
      content,
    })
  ) {
    throw new Error(t("guestbook.errModerated"));
  }

  const tags: string[][] = [
    ["t", GUESTBOOK_CONFIG.tag],
    ["guest_name", guestName],
  ];

  if (sigValue) {
    tags.push(["guest_sig", sigValue.slice(0, maxSigLength)]);
    tags.push(["guest_sig_type", sigType]);
  }

  const ephemeralSecretKey = generateSecretKey();
  const signedEvent = finalizeEvent(
    {
      kind: 1,
      created_at: Math.floor(Date.now() / 1000),
      tags,
      content,
    },
    ephemeralSecretKey,
  );

  const relays = [...GUESTBOOK_CONFIG.relays];
  const pool = new SimplePool();
  const publishPromises = pool.publish(relays, signedEvent);

  // Fecha o pool apenas após os demais relays terminarem ou expirarem
  const backgroundCleanup = Promise.race([
    Promise.allSettled(publishPromises),
    new Promise((resolve) => setTimeout(resolve, 3500)),
  ]).finally(() => {
    pool.close(relays);
  });
  void backgroundCleanup;

  try {
    await Promise.any(publishPromises);
    return eventToEntry(signedEvent, t("guestbook.anonymous"));
  } catch {
    throw new Error(t("guestbook.errPublishFailed"));
  }
}

export async function fetchDeltaSince(params: {
  sinceTimestamp: number;
  blockedIds?: string[];
  lang?: Lang;
}): Promise<{
  entries: GuestbookEntry[];
  repliesForStaticEntries: Map<string, GuestbookReply>;
}> {
  const lang = params.lang ?? "pt";
  const t = useTranslations(lang);
  const relays = [...GUESTBOOK_CONFIG.relays];
  const pool = new SimplePool();

  try {
    const events = await pool.querySync(relays, {
      kinds: [1],
      "#t": [GUESTBOOK_CONFIG.tag],
      since: Math.max(0, params.sinceTimestamp),
      limit: 200,
    });

    const dedup = new Map<string, Event>();
    for (const ev of events) {
      if (!dedup.has(ev.id)) dedup.set(ev.id, ev);
    }

    const { entries, orphanReplies } = mergeEventsIntoState(
      Array.from(dedup.values()),
      {
        blockedIds: new Set(params.blockedIds ?? []),
        anonymousLabel: t("guestbook.anonymous"),
      },
    );

    return {
      entries,
      repliesForStaticEntries: orphanReplies,
    };
  } finally {
    pool.close(relays);
  }
}
