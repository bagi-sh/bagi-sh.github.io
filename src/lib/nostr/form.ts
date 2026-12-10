import { inspectSignatureInput } from "./signature-parser";
import type { SigType } from "./types";

export function resolveFormSignature(
  rawSig: string,
  isBadgeChecked: boolean,
): {
  sigValue: string;
  sigType: SigType;
} {
  const trimmed = rawSig.trim();
  if (!trimmed) return { sigValue: "", sigType: "text" };

  const info = inspectSignatureInput(trimmed);
  if (!info) {
    return { sigValue: trimmed, sigType: "text" };
  }

  return {
    sigValue: info.normalizedUrl,
    sigType: isBadgeChecked ? "badge" : "link",
  };
}

export interface GuestbookFormElements {
  sigInput: HTMLInputElement;
  badgeWrapper: HTMLElement;
  badgeCheckbox: HTMLInputElement;
  originPreview: HTMLElement;
}

export function initGuestbookForm(elements: GuestbookFormElements): () => void {
  const { sigInput, badgeWrapper, badgeCheckbox, originPreview } = elements;
  let userTouchedCheckbox = false;

  const onCheckboxChange = () => {
    userTouchedCheckbox = true;
  };

  const onSigInput = () => {
    const info = inspectSignatureInput(sigInput.value);

    if (!info) {
      badgeWrapper.hidden = true;
      badgeCheckbox.checked = false;
      userTouchedCheckbox = false;
      originPreview.textContent = "";
      return;
    }

    badgeWrapper.hidden = false;
    originPreview.textContent = info.safeOriginHref;

    if (!userTouchedCheckbox) {
      badgeCheckbox.checked = info.looksLikeImage;
    }
  };

  badgeCheckbox.addEventListener("change", onCheckboxChange);
  sigInput.addEventListener("input", onSigInput);

  // Sincroniza estado inicial caso o navegador restaure o input via bfcache
  onSigInput();

  return () => {
    badgeCheckbox.removeEventListener("change", onCheckboxChange);
    sigInput.removeEventListener("input", onSigInput);
  };
}
