import { useEffect, useState } from "react";

import logoUrl from "../assets/icons/icon-128.png";
import { getSelectedAssistantElements, injectMessagePickers } from "../dom/messages";
import { buildExportImages } from "../export/image-utils";
import { detectImageRatio } from "../export/page-presets";
import { exportImagesToPptx } from "../export/pptx-exporter";
import type { ExportImage } from "../shared/types";
import type { PagePreset } from "../shared/types";
import { ReviewPanel } from "./ReviewPanel";

const launcherLogoUrl = chrome.runtime.getURL(logoUrl.replace(/^\//, ""));

const styles = `
  .slidesnatch-launcher {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 2147483647;
    display: grid;
    place-items: center;
    width: 58px;
    height: 58px;
    padding: 0;
    border: 1px solid rgba(15, 23, 42, 0.14);
    border-radius: 999px;
    background: #ffffff;
    box-shadow: 0 14px 34px rgba(15, 23, 42, 0.22);
    cursor: pointer;
  }

  .slidesnatch-launcher:disabled {
    cursor: not-allowed;
    opacity: 0.52;
  }

  .slidesnatch-launcher-logo {
    width: 42px;
    height: 42px;
    object-fit: contain;
  }

  .slidesnatch-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(15, 23, 42, 0.34);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .slidesnatch-panel {
    display: flex;
    flex-direction: column;
    width: min(920px, calc(100vw - 64px));
    max-height: calc(100vh - 64px);
    border: 1px solid rgba(15, 23, 42, 0.12);
    border-radius: 8px;
    background: #f8fafc;
    color: #111827;
    box-shadow: 0 24px 72px rgba(15, 23, 42, 0.32);
    overflow: hidden;
  }

  .slidesnatch-panel-header,
  .slidesnatch-toolbar,
  .slidesnatch-panel-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 16px 18px;
    border-bottom: 1px solid rgba(15, 23, 42, 0.1);
    background: #fff;
  }

  .slidesnatch-panel-header h2 {
    margin: 0;
    font-size: 18px;
    line-height: 1.2;
  }

  .slidesnatch-panel-header p {
    margin: 4px 0 0;
    color: #64748b;
    font-size: 13px;
  }

  .slidesnatch-toolbar {
    justify-content: flex-start;
    border-bottom-color: rgba(15, 23, 42, 0.08);
  }

  .slidesnatch-segmented {
    display: inline-grid;
    grid-template-columns: repeat(2, 72px);
    height: 34px;
    padding: 3px;
    border: 1px solid rgba(15, 23, 42, 0.14);
    border-radius: 8px;
    background: #eef2f7;
  }

  .slidesnatch-segmented button {
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: #475569;
    font: 600 13px/1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
  }

  .slidesnatch-segmented button.active {
    background: #111827;
    color: #fff;
  }

  .slidesnatch-ratio {
    font-size: 13px;
  }

  .slidesnatch-ratio.ok {
    color: #166534;
  }

  .slidesnatch-ratio.warn {
    color: #a16207;
  }

  .slidesnatch-groups {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 18px;
    overflow: auto;
  }

  .slidesnatch-image-group {
    border: 2px solid rgba(37, 99, 235, 0.24);
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 10px 28px rgba(15, 23, 42, 0.06);
    overflow: hidden;
  }

  .slidesnatch-image-group-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border-bottom: 1px solid rgba(37, 99, 235, 0.16);
    background: #eff6ff;
    color: #1e3a8a;
    font-size: 13px;
  }

  .slidesnatch-image-group-header strong {
    font-size: 12px;
    font-weight: 700;
    flex-shrink: 0;
  }

  .slidesnatch-image-group-header span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .slidesnatch-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 14px;
    padding: 14px;
  }

  .slidesnatch-card {
    border: 1px solid rgba(15, 23, 42, 0.1);
    border-radius: 8px;
    background: #fff;
    opacity: 0.58;
    overflow: hidden;
    cursor: grab;
  }

  .slidesnatch-card.selected {
    opacity: 1;
    border-color: rgba(17, 24, 39, 0.36);
  }

  .slidesnatch-card.dragging {
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.18);
    cursor: grabbing;
  }

  .slidesnatch-thumb-wrap {
    position: relative;
    aspect-ratio: 16 / 9;
    background: #e5e7eb;
  }

  .slidesnatch-thumb {
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: zoom-in;
  }

  .slidesnatch-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .slidesnatch-thumb span {
    display: grid;
    place-items: center;
    height: 100%;
    padding: 12px;
    color: #991b1b;
    font-size: 12px;
    text-align: center;
  }

  .slidesnatch-card-picker {
    position: absolute;
    left: 8px;
    top: 8px;
    z-index: 2;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 2px solid rgba(255, 255, 255, 0.6);
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.3);
    color: transparent;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .slidesnatch-card-picker.selected {
    border-color: #2563eb;
    background: #2563eb;
    color: #fff;
  }

  .slidesnatch-card-picker svg {
    width: 14px;
    height: 14px;
  }

  .slidesnatch-page-index {
    position: absolute;
    right: 8px;
    top: 8px;
    display: grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    border-radius: 999px;
    background: rgba(17, 24, 39, 0.86);
    color: #fff;
    font-size: 12px;
    font-weight: 700;
  }

  .slidesnatch-icon-button {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border: 1px solid rgba(15, 23, 42, 0.12);
    border-radius: 8px;
    background: #fff;
    color: #111827;
    cursor: pointer;
  }

  .slidesnatch-icon-button svg {
    width: 16px;
    height: 16px;
  }

  .slidesnatch-icon-button.danger {
    color: #b91c1c;
  }

  .slidesnatch-icon-button.drag {
    cursor: grab;
  }

  .slidesnatch-panel-footer {
    margin-top: auto;
    border-top: 1px solid rgba(15, 23, 42, 0.1);
    border-bottom: 0;
    color: #64748b;
    font-size: 12px;
  }

  .slidesnatch-primary {
    height: 36px;
    padding: 0 14px;
    border: 0;
    border-radius: 8px;
    background: #111827;
    color: #fff;
    font-weight: 700;
    cursor: pointer;
  }

  .slidesnatch-primary:disabled {
    background: #94a3b8;
    cursor: not-allowed;
  }

  .slidesnatch-progress {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: #64748b;
  }

  .slidesnatch-progress-track {
    width: 120px;
    height: 6px;
    border-radius: 999px;
    background: #e2e8f0;
    overflow: hidden;
  }

  .slidesnatch-progress-bar {
    height: 100%;
    border-radius: 999px;
    background: #2563eb;
    transition: width 0.2s ease;
  }

  .slidesnatch-error {
    position: fixed;
    right: 24px;
    bottom: 82px;
    z-index: 2147483647;
    max-width: 360px;
    padding: 12px 14px;
    border: 1px solid rgba(185, 28, 28, 0.22);
    border-radius: 8px;
    background: #fef2f2;
    color: #991b1b;
    font: 500 13px/1.4 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
  }

  .slidesnatch-empty {
    display: grid;
    place-items: center;
    min-height: 280px;
    color: #64748b;
  }

  .slidesnatch-preview {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    display: grid;
    place-items: center;
    padding: 32px;
    border: 0;
    background: rgba(2, 6, 23, 0.76);
    cursor: zoom-out;
  }

  .slidesnatch-preview img {
    max-width: 100%;
    max-height: 100%;
    border-radius: 6px;
    box-shadow: 0 24px 72px rgba(0, 0, 0, 0.36);
  }

  @media (max-width: 720px) {
    .slidesnatch-panel {
      width: 100vw;
      height: 100vh;
      margin: 0;
      border-radius: 0;
    }

    .slidesnatch-toolbar,
    .slidesnatch-panel-footer {
      align-items: flex-start;
      flex-direction: column;
    }
  }
`;

const pageStyles = `
  .slidesnatch-picker-host {
    position: relative;
  }

  .slidesnatch-message-picker {
    position: absolute;
    left: 8px;
    top: 8px;
    z-index: 1000;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 2px solid rgba(15, 23, 42, 0.2);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.9);
    cursor: pointer;
    pointer-events: auto;
    font-size: 13px;
    font-weight: 700;
    color: transparent;
    opacity: 0;
    transition: all 0.15s ease;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  }

  .slidesnatch-picker-host:hover > .slidesnatch-message-picker {
    opacity: 1;
  }

  .slidesnatch-message-picker:hover {
    border-color: #2563eb;
    background: rgba(37, 99, 235, 0.08);
    transform: scale(1.1);
  }

  .slidesnatch-message-picker.selected {
    opacity: 1;
    border-color: #2563eb;
    background: #2563eb;
    color: #fff;
    box-shadow: 0 2px 12px rgba(37, 99, 235, 0.4);
    transform: scale(1.05);
  }

  @media (max-width: 960px) {
    .slidesnatch-message-picker {
      left: 8px;
      top: 8px;
    }
  }
`;

function ensurePageStyles() {
  const id = "slidesnatch-page-styles";
  if (document.getElementById(id)) {
    return;
  }

  const style = document.createElement("style");
  style.id = id;
  style.textContent = pageStyles;
  document.head.append(style);
}

export function App() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [images, setImages] = useState<ExportImage[]>([]);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagePreset, setPagePreset] = useState<PagePreset>("wide16x9");

  function handleCollectImages() {
    setError(null);
    try {
      const messages = getSelectedAssistantElements(selectedIds);
      const collectedImages = buildExportImages(messages);
      setImages(collectedImages);
      setPagePreset(detectImageRatio(collectedImages).preset);
      setIsPanelOpen(true);
    } catch (collectError) {
      setError(collectError instanceof Error ? collectError.message : "图片读取失败");
    }
  }

  async function handleExportPptx() {
    setIsExporting(true);
    setExportProgress(null);
    setError(null);
    try {
      await exportImagesToPptx(images, pagePreset, (current, total) => {
        setExportProgress({ current, total });
      });
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "PPTX 导出失败");
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  }

  useEffect(() => {
    ensurePageStyles();
    const port = chrome.runtime.connect({ name: "slidesnatch-keepalive" });
    const cleanupPickers = injectMessagePickers(setSelectedIds);
    return () => {
      port.disconnect();
      cleanupPickers();
    };
  }, []);

  return (
    <>
      <style>{styles}</style>
      <button
        className="slidesnatch-launcher"
        disabled={selectedIds.length === 0}
        type="button"
        onClick={handleCollectImages}
        aria-label="整理图片"
        title={selectedIds.length > 0 ? `整理图片 (${selectedIds.length})` : "选择图片后整理"}
      >
        <img className="slidesnatch-launcher-logo" src={launcherLogoUrl} alt="" aria-hidden="true" />
      </button>
      {isPanelOpen ? (
        <ReviewPanel
          images={images}
          isExporting={isExporting}
          exportProgress={exportProgress}
          pagePreset={pagePreset}
          onClose={() => setIsPanelOpen(false)}
          onExport={handleExportPptx}
          onImagesChange={setImages}
          onPagePresetChange={setPagePreset}
        />
      ) : null}
      {error ? <div className="slidesnatch-error">{error}</div> : null}
    </>
  );
}
