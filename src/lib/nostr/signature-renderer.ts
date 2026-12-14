import { useTranslations, type Lang } from "../../i18n/ui";
import { inspectSignatureInput } from "./signature-parser";
import type { SigType } from "./types";

export function buildSignatureElement(
  rawSig: string,
  claimedType: SigType | string,
  lang: Lang = "pt",
): HTMLElement {
  const t = useTranslations(lang);
  const container = document.createElement("span");
  container.className = "gb-signature";

  if (!rawSig) return container;

  const info = inspectSignatureInput(rawSig);

  // Re-validate: any invalid scheme or unrecognized type falls back to plain text
  if (!info || (claimedType !== "link" && claimedType !== "badge")) {
    container.textContent = rawSig;
    return container;
  }

  const anchor = document.createElement("a");
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer nofollow ugc";

  if (claimedType === "badge") {
    anchor.href = info.safeOriginHref;
    anchor.title = info.hostname;

    const img = document.createElement("img");
    img.src = info.normalizedUrl;
    img.alt = `${t("guestbook.badgeAlt")} ${info.hostname}`;
    img.width = 88;
    img.height = 31;
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    img.className = "gb-badge-88x31";

    img.onerror = () => {
      img.remove();
      anchor.textContent = info.hostname;
    };

    anchor.appendChild(img);
    container.appendChild(anchor);
    return container;
  }

  anchor.href = info.normalizedUrl;
  anchor.textContent = rawSig.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  container.appendChild(anchor);
  return container;
}
