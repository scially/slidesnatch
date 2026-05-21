export type AssistantMessage = {
  id: string;
  element: HTMLElement;
};

const CHECKBOX_CLASS = "slidesnatch-message-picker";
const TURN_SELECTOR = 'section[data-turn="assistant"][data-turn-id]';
const EDIT_IMAGE_LABEL_PATTERN = /编辑图片|edit image/i;
const MEDIA_VIEWER_SELECTOR = '[role="dialog"][aria-label="媒体查看器"],[aria-label="关闭全屏显示"]';
const IMAGE_ROOT_SELECTOR = '[id^="image-"].group\\/imagegen-image,[id^="image-"]';
const DEBUG_PREFIX = "[SlideSnatch]";
const DEBUG_ENABLED = import.meta.env.DEV || new URLSearchParams(window.location.search).has("slidesnatchDebug");

function debugLog(message: string, details?: unknown) {
  if (!DEBUG_ENABLED) {
    return;
  }

  if (details === undefined) {
    console.debug(DEBUG_PREFIX, message);
  } else {
    console.debug(DEBUG_PREFIX, message, details);
  }
}

function hasNonSvgImage(element: HTMLElement): boolean {
  return Array.from(element.querySelectorAll<HTMLImageElement>("img")).some((image) => {
    const source = image.currentSrc || image.src || image.getAttribute("src") || "";
    return (
      source.length > 0
      && !source.startsWith("data:image/svg")
      && !source.endsWith(".svg")
    );
  });
}

function hasEditImageAction(element: HTMLElement): boolean {
  return Array.from(element.querySelectorAll<HTMLButtonElement>("button")).some((button) => (
    EDIT_IMAGE_LABEL_PATTERN.test(button.getAttribute("aria-label") || "")
    || EDIT_IMAGE_LABEL_PATTERN.test(button.textContent || "")
  ));
}

function hasGeneratedImageOutput(element: HTMLElement): boolean {
  return hasNonSvgImage(element) && hasEditImageAction(element);
}

function getPickerHost(messageElement: HTMLElement): HTMLElement {
  const editButton = Array.from(messageElement.querySelectorAll<HTMLButtonElement>("button")).find((button) => (
    EDIT_IMAGE_LABEL_PATTERN.test(button.getAttribute("aria-label") || "")
    || EDIT_IMAGE_LABEL_PATTERN.test(button.textContent || "")
  ));
  return editButton?.closest<HTMLElement>(IMAGE_ROOT_SELECTOR) ?? messageElement;
}

function isMediaViewerOpen(root: ParentNode = document): boolean {
  return root.querySelector(MEDIA_VIEWER_SELECTOR) !== null;
}

function removePickers() {
  document.querySelectorAll(`.${CHECKBOX_CLASS}`).forEach((element) => element.remove());
  document.querySelectorAll<HTMLElement>("[data-slidesnatch-selected]").forEach((element) => {
    delete element.dataset.slidesnatchSelected;
  });
  document.querySelectorAll<HTMLElement>(".slidesnatch-picker-host").forEach((element) => {
    element.classList.remove("slidesnatch-picker-host");
  });
}

export function findAssistantMessages(root: ParentNode = document): AssistantMessage[] {
  const turnMessages = Array.from(root.querySelectorAll<HTMLElement>(TURN_SELECTOR)).map((element) => ({
    id: element.dataset.turnId ?? "",
    element,
  })).filter((message) => message.id.length > 0 && hasGeneratedImageOutput(message.element));

  debugLog("scan complete", {
    turnMessages: turnMessages.length,
    selectableMessages: turnMessages.length,
    ids: turnMessages.map((message) => message.id),
  });

  return turnMessages;
}

export function injectMessagePickers(
  onChange: (selectedIds: string[]) => void,
): () => void {
  const selectedOrder: string[] = [];
  const cleanupCallbacks: Array<() => void> = [];

  function emitChange() {
    onChange([...selectedOrder]);
  }

  function refreshBadges() {
    document.querySelectorAll(`.${CHECKBOX_CLASS}`).forEach((el) => {
      const id = (el as HTMLElement).dataset.messageId;
      const index = id ? selectedOrder.indexOf(id) : -1;
      if (index >= 0) {
        el.classList.add("selected");
        el.textContent = String(index + 1);
      } else {
        el.classList.remove("selected");
        el.textContent = "";
      }
    });
  }

  function syncPicker(message: AssistantMessage) {
    const pickerHost = getPickerHost(message.element);

    if (pickerHost.querySelector(`:scope > .${CHECKBOX_CLASS}`)) {
      return;
    }

    pickerHost.style.position = pickerHost.style.position || "relative";
    pickerHost.classList.add("slidesnatch-picker-host");

    const badge = document.createElement("button");
    badge.className = CHECKBOX_CLASS;
    badge.type = "button";
    badge.title = "选择此回复中的图片";
    badge.setAttribute("aria-label", "选择此回复中的图片");
    badge.dataset.messageId = message.id;

    const handleClick = () => {
      const idx = selectedOrder.indexOf(message.id);
      if (idx >= 0) {
        selectedOrder.splice(idx, 1);
        delete message.element.dataset.slidesnatchSelected;
      } else {
        selectedOrder.push(message.id);
        message.element.dataset.slidesnatchSelected = "true";
      }
      refreshBadges();
      emitChange();
    };

    badge.addEventListener("click", handleClick);
    cleanupCallbacks.push(() => badge.removeEventListener("click", handleClick));

    pickerHost.prepend(badge);
    refreshBadges();
    debugLog("picker injected", {
      id: message.id,
      tag: pickerHost.tagName.toLowerCase(),
      testId: message.element.dataset.testid,
      turnId: message.element.dataset.turnId,
      hostId: pickerHost.id,
      imageCount: message.element.querySelectorAll("img").length,
    });
  }

  function scan() {
    if (isMediaViewerOpen()) {
      debugLog("scan skipped: media viewer open");
      return;
    }

    findAssistantMessages().forEach(syncPicker);
  }

  scan();
  debugLog("observer started");

  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });

  return () => {
    observer.disconnect();
    cleanupCallbacks.forEach((cleanup) => cleanup());
    removePickers();
  };
}

export function getSelectedAssistantElements(selectedIds: string[]): HTMLElement[] {
  return selectedIds
    .map((id) => document.querySelector<HTMLElement>(
      `${TURN_SELECTOR}[data-turn-id="${CSS.escape(id)}"]`,
    ))
    .filter((element): element is HTMLElement => element !== null);
}
