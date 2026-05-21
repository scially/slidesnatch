import type { FetchImageRequest, FetchImageResponse } from "./shared/types";

// Keep service worker alive while content script is connected
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "slidesnatch-keepalive") {
    port.onDisconnect.addListener(() => {
      // port disconnected, service worker may go idle
    });
  }
});

chrome.runtime.onMessage.addListener((message: FetchImageRequest, _sender, sendResponse) => {
  if (message.type !== "SLIDESNATCH_FETCH_IMAGE") {
    return false;
  }

  console.log("[SlideSnatch BG] received", message.src.slice(0, 60));
  fetchImage(message.src)
    .then((dataUrl) => {
      console.log("[SlideSnatch BG] success", dataUrl.slice(0, 60));
      sendResponse({ ok: true, dataUrl } satisfies FetchImageResponse);
    })
    .catch((error) => {
      const messageText = error instanceof Error ? error.message : "图片读取失败";
      console.log("[SlideSnatch BG] error", messageText);
      sendResponse({ ok: false, error: messageText } satisfies FetchImageResponse);
    });

  return true;
});

async function fetchImage(src: string): Promise<string> {
  const response = await fetch(src, { credentials: "include" });
  if (!response.ok) {
    throw new Error(`图片请求失败：${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "image/png";
  const buffer = await response.arrayBuffer();
  return `data:${contentType};base64,${arrayBufferToBase64(buffer)}`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";

  for (let index = 0; index < bytes.length; index += chunkSize) {
    const chunk = bytes.subarray(index, index + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}
