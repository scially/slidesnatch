import { fetchImageAsDataUrl } from "./image-utils";
import { PAGE_PRESETS } from "./page-presets";
import type { ExportImage, PagePreset } from "../shared/types";

export async function exportImagesToPptx(
  images: ExportImage[],
  pagePreset: PagePreset,
  onProgress?: (current: number, total: number) => void,
): Promise<void> {
  const selectedImages = images.filter((image) => image.selected && image.readStatus === "ready");
  if (selectedImages.length === 0) {
    throw new Error("没有可导出的图片");
  }

  const imagesWithData: Array<ExportImage & { base64: string }> = [];
  for (let i = 0; i < selectedImages.length; i += 1) {
    const image = selectedImages[i];
    try {
      const base64 = await fetchImageAsDataUrl(image.src);
      imagesWithData.push({ ...image, base64 });
    } catch {
      throw new Error(`图片读取失败：${image.sourceReplySnippet || image.src}`);
    }
    onProgress?.(i + 1, selectedImages.length);
  }

  const preset = PAGE_PRESETS[pagePreset];
  const { default: pptxgen } = await import("pptxgenjs");
  const pptx = new pptxgen();
  pptx.author = "SlideSnatch";
  pptx.subject = "ChatGPT generated slide images";
  pptx.title = "SlideSnatch Export";
  pptx.company = "SlideSnatch";
  pptx.defineLayout({ name: "SLIDESNATCH_LAYOUT", width: preset.width, height: preset.height });
  pptx.layout = "SLIDESNATCH_LAYOUT";

  imagesWithData.forEach((image) => {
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
