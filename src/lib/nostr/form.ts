import { hasBlockedContent } from "./moderation";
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
  nameInput?: HTMLInputElement | null;
  contentInput?: HTMLTextAreaElement | null;
  statusEl?: HTMLElement | null;
  submitBtn?: HTMLButtonElement | null;
  moderatedMessage?: string;
}

export function initGuestbookForm(elements: GuestbookFormElements): () => void {
  const {
    sigInput,
    badgeWrapper,
    badgeCheckbox,
    originPreview,
    nameInput,
    contentInput,
    statusEl,
    submitBtn,
    moderatedMessage,
  } = elements;

  let userTouchedCheckbox = false;

  const onCheckboxChange = () => {
    userTouchedCheckbox = true;
  };

  const checkLiveModeration = () => {
    if (!statusEl || !submitBtn || !moderatedMessage) return;

    const blocked = hasBlockedContent({
      name: nameInput?.value ?? "",
      sig: sigInput.value,
      content: contentInput?.value ?? "",
    });

    if (blocked) {
      submitBtn.disabled = true;
      statusEl.textContent = moderatedMessage;
      statusEl.dataset.moderated = "true";
    } else if (statusEl.dataset.moderated === "true") {
      submitBtn.disabled = false;
      statusEl.textContent = "";
      delete statusEl.dataset.moderated;
    }
  };

  const onSigInput = () => {
    const info = inspectSignatureInput(sigInput.value);

    if (!info) {
      badgeWrapper.hidden = true;
      badgeCheckbox.checked = false;
      userTouchedCheckbox = false;
      originPreview.textContent = "";
    } else {
      badgeWrapper.hidden = false;
      originPreview.textContent = info.safeOriginHref;

      if (!userTouchedCheckbox) {
        badgeCheckbox.checked = info.looksLikeImage;
      }
    }

    checkLiveModeration();
  };

  badgeCheckbox.addEventListener("change", onCheckboxChange);
  sigInput.addEventListener("input", onSigInput);
  nameInput?.addEventListener("input", checkLiveModeration);
  contentInput?.addEventListener("input", checkLiveModeration);

  onSigInput();

  return () => {
    badgeCheckbox.removeEventListener("change", onCheckboxChange);
    sigInput.removeEventListener("input", onSigInput);
    nameInput?.removeEventListener("input", checkLiveModeration);
    contentInput?.removeEventListener("input", checkLiveModeration);
  };
}
