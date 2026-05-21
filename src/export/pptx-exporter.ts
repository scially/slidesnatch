import pptxgen from "pptxgenjs";

import { PAGE_PRESETS } from "./page-presets";
import type { ExportImage, PagePreset } from "../shared/types";

export async function exportImagesToPptx(images: ExportImage[], pagePreset: PagePreset): Promise<void> {
  const selectedImages = images.filter((image) => image.selected && image.readStatus === "ready" && image.base64);
  if (selectedImages.length === 0) {
    throw new Error("没有可导出的图片");
  }

  const preset = PAGE_PRESETS[pagePreset];
  const pptx = new pptxgen();
  pptx.author = "SlideSnatch";
  pptx.subject = "ChatGPT generated slide images";
  pptx.title = "SlideSnatch Export";
  pptx.company = "SlideSnatch";
  pptx.defineLayout({ name: "SLIDESNATCH_LAYOUT", width: preset.width, height: preset.height });
  pptx.layout = "SLIDESNATCH_LAYOUT";

  selectedImages.forEach((image) => {
    const slide = pptx.addSlide();
    slide.background = { color: "FFFFFF" };
    slide.addImage({
      data: image.base64,
      x: 0,
      y: 0,
      w: preset.width,
      h: preset.height,
    });
  });

  await pptx.writeFile({ fileName: buildFileName() });
}

function buildFileName(): string {
  const now = new Date();
  const timestamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
  ].join("");

  return `slidesnatch-${timestamp}.pptx`;
}
