import React from "react";
import { createRoot } from "react-dom/client";

import { App } from "./ui/App";
import "./styles.css";

const ROOT_ID = "slidesnatch-root";
const DEBUG_ENABLED = import.meta.env.DEV || new URLSearchParams(window.location.search).has("slidesnatchDebug");

function debugLog(message: string, details?: unknown) {
  if (!DEBUG_ENABLED) {
    return;
  }

  if (details === undefined) {
    console.debug("[SlideSnatch]", message);
  } else {
    console.debug("[SlideSnatch]", message, details);
  }
}

function mount() {
  if (document.getElementById(ROOT_ID)) {
    debugLog("mount skipped: root already exists");
    return;
  }

  const host = document.createElement("div");
  host.id = ROOT_ID;
  document.documentElement.append(host);

  const shadowRoot = host.attachShadow({ mode: "open" });
  const styleTarget = document.createElement("div");
  shadowRoot.append(styleTarget);

  createRoot(styleTarget).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
  debugLog("content script mounted", {
    url: window.location.href,
    readyState: document.readyState,
  });
}

mount();
