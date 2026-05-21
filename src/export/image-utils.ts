import type { ExportImage, FetchImageResponse } from "../shared/types";

type ImageCandidate = {
  src: string;
  width: number;
  height: number;
  element: HTMLImageElement;
  sourceReplyId: string;
  sourceReplySnippet: string;
  score: number;
};

const MIN_IMAGE_SIZE = 512;
const GENERATED_ALT_PATTERN = /已生成图片|generated image/i;
const SNIPPET_MAX_LENGTH = 50;

const USER_ACTION_LABELS = /复制消息|编辑消息|你的消息操作/g;
const ASSISTANT_NOISE_PATTERN = /Thought for \d+m?\s*\d*s|编辑图片|edit image|复制回复|喜欢|不喜欢|重新生成|重新思考/gi;

function findUserPrompt(assistantElement: HTMLElement): string | null {
  // ChatGPT wraps each turn in its own container; the user turn is a sibling of the assistant's parent.
  let turnContainer: Element | null = assistantElement.parentElement;
  while (turnContainer) {
    let sibling = turnContainer.previousElementSibling;
    while (sibling) {
      const userSection = sibling.querySelector<HTMLElement>("section[data-turn=\"user\"]");
      if (userSection) {
        let text = userSection.textContent || "";
        text = text.replace(USER_ACTION_LABELS, "").replace(/\s+/g, " ").trim();
        if (text.length > 0) {
          return text;
        }
      }
      sibling = sibling.previousElementSibling;
    }
    turnContainer = turnContainer.parentElement;
  }
  return null;
}

function extractSnippet(message: HTMLElement): string {
  const userPrompt = findUserPrompt(message);
  const sourceText = userPrompt ?? (message.textContent || "");
  const cleaned = sourceText.replace(ASSISTANT_NOISE_PATTERN, "").replace(/\s+/g, " ").trim();
  if (cleaned.length <= SNIPPET_MAX_LENGTH) {
    return cleaned;
  }
  return cleaned.slice(0, SNIPPET_MAX_LENGTH) + "…";
}

function getImageSource(img: HTMLImageElement): string | null {
  const rawSrc = img.currentSrc || img.src || img.getAttribute("src");
  if (!rawSrc) {
    return null;
  }

  if (rawSrc.startsWith("data:image/svg") || rawSrc.endsWith(".svg")) {
    return null;
  }

  try {
    return new URL(rawSrc, document.baseURI).href;
  } catch {
    return null;
  }
}

function getDeclaredSize(img: HTMLImageElement): { width: number; height: number } {
  const width = img.naturalWidth || Number(img.getAttribute("width")) || img.clientWidth;
  const height = img.naturalHeight || Number(img.getAttribute("height")) || img.clientHeight;
  return { width, height };
}

function scoreImage(img: HTMLImageElement, width: number, height: number): number {
  let score = width * height;
  const alt = img.alt || "";

  if (GENERATED_ALT_PATTERN.test(alt)) {
    score += 10_000_000;
  }

  if (img.getAttribute("aria-hidden") === "true") {
    score -= 5_000_000;
  }

  if (img.className.includes("h-24") || img.className.includes("w-24")) {
    score -= 2_000_000;
  }

  return score;
}

function buildCandidate(img: HTMLImageElement, sourceReplyId: string): ImageCandidate | null {
  const src = getImageSource(img);
  if (!src) {
    return null;
  }

  const { width, height } = getDeclaredSize(img);
  if (width < MIN_IMAGE_SIZE || height < MIN_IMAGE_SIZE) {
    return null;
  }

  return {
    src,
    width,
    height,
    element: img,
    sourceReplyId,
    sourceReplySnippet: "",
    score: scoreImage(img, width, height),
  };
}

export function extractImageCandidates(messages: HTMLElement[]): ImageCandidate[] {
  const bestBySrc = new Map<string, ImageCandidate>();

  messages.forEach((message) => {
    const sourceReplyId = message.dataset.turnId || message.dataset.messageId || message.dataset.slidesnatchMessageId || "";
    const sourceReplySnippet = extractSnippet(message);
    Array.from(message.querySelectorAll<HTMLImageElement>("img")).forEach((img) => {
      const candidate = buildCandidate(img, sourceReplyId);
      if (!candidate) {
        return;
      }
      candidate.sourceReplySnippet = sourceReplySnippet;

      const existing = bestBySrc.get(candidate.src);
      if (!existing || candidate.score > existing.score) {
        bestBySrc.set(candidate.src, candidate);
      }
    });
  });

  return Array.from(bestBySrc.values());
}

function sendMessageWithTimeout<T>(message: unknown, timeoutMs = 30000): Promise<T> {
  return new Promise((resolve, reject) => {
    console.log("[SlideSnatch] sendMessage start", (message as { src?: string }).src?.slice(0, 60));
    const timer = setTimeout(() => {
      console.log("[SlideSnatch] sendMessage TIMEOUT");
      reject(new Error("请求超时，请检查网络后重试"));
    }, timeoutMs);
    chrome.runtime.sendMessage(message, (response: T) => {
      clearTimeout(timer);
      console.log("[SlideSnatch] sendMessage callback", { lastError: chrome.runtime.lastError?.message, hasResponse: !!response });
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

export async function fetchImageAsDataUrl(src: string): Promise<string> {
  if (src.startsWith("data:image/")) {
    return src;
  }

  const response = await sendMessageWithTimeout<FetchImageResponse>({ type: "SLIDESNATCH_FETCH_IMAGE", src });
  if (!response?.ok || !response.dataUrl) {
    throw new Error(response?.error || "图片读取失败");
  }

  return response.dataUrl;
}

export function buildExportImages(messages: HTMLElement[]): ExportImage[] {
  const candidates = extractImageCandidates(messages);

  return candidates.map((candidate, index): ExportImage => {
    const id = `${candidate.sourceReplyId}-${index}-${Math.abs(hashString(candidate.src))}`;
    return {
      id,
      src: candidate.src,
      width: candidate.width,
      height: candidate.height,
      selected: true,
      sourceReplyId: candidate.sourceReplyId,
      sourceReplySnippet: candidate.sourceReplySnippet,
      readStatus: "ready",
    };
  });
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) - hash) + value.charCodeAt(index);
    hash |= 0;
  }
  return hash;
}
