export interface ParsedSignature {
  validUrl: boolean;
  normalizedUrl: string;
  safeOriginHref: string;
  hostname: string;
  looksLikeImage: boolean;
}

const IMAGE_EXT_REGEX = /\.(png|gif|jpe?g|webp|svg|avif)$/i;

export function inspectSignatureInput(raw: string): ParsedSignature | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (!trimmed.includes(".")) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (!parsed.hostname.includes(".") || parsed.hostname.endsWith(".")) {
      return null;
    }

    const firstSegment = parsed.pathname.split("/").filter(Boolean)[0];
    const safePath =
      firstSegment && firstSegment.startsWith("~") ? `/${firstSegment}/` : "/";

    return {
      validUrl: true,
      normalizedUrl: parsed.href,
      safeOriginHref: `${parsed.origin}${safePath}`,
      hostname: parsed.hostname,
      looksLikeImage: IMAGE_EXT_REGEX.test(parsed.pathname),
    };
  } catch {
    return null;
  }
}
