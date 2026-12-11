import blockedWordsData from "../../data/blocked-words.json";

const URL_IN_TEXT_REGEX = /\b(?:https?:\/\/|www\.|t\.me\/|bit\.ly\/)/i;

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "ç": "c",
};

function normalizeBase(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function normalizeForModeration(text: string): string {
  return normalizeBase(text)
    .replace(/[013457@$]/g, (c) => LEET_MAP[c])
    .replace(/\b([a-z])(?:[\s._-]+([a-z]))+\b/g, (m) =>
      m.replace(/[\s._-]+/g, ""),
    )
    .replace(/(.)\1{2,}/g, "$1");
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const compiledPatterns: RegExp[] = (blockedWordsData.words ?? [])
  .map((w) => normalizeBase(w.trim()))
  .filter(Boolean)
  .map((w) => new RegExp(`(^|[^a-z0-9])${escapeRegex(w)}([^a-z0-9]|$)`, "i"));

export function hasBlockedContent(fields: {
  name?: string;
  sig?: string;
  content: string;
}): boolean {
  if (
    blockedWordsData.blockUrlsInContent &&
    URL_IN_TEXT_REGEX.test(fields.content)
  ) {
    return true;
  }

  const combined = normalizeForModeration(
    [fields.name ?? "", fields.sig ?? "", fields.content].join(" "),
  );

  return compiledPatterns.some((pattern) => pattern.test(combined));
}
