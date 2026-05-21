import type { ExportImage, PagePreset, RatioDetection } from "../shared/types";

export const PAGE_PRESETS: Record<PagePreset, { label: string; ratio: number; width: number; height: number }> = {
  wide16x9: {
    label: "16:9",
    ratio: 16 / 9,
    width: 13.333,
    height: 7.5,
  },
  standard4x3: {
    label: "4:3",
    ratio: 4 / 3,
    width: 10,
    height: 7.5,
  },
};

const STANDARD_RATIO_TOLERANCE = 0.035;

export function detectImageRatio(images: ExportImage[]): RatioDetection {
  const selectedReadyImages = images.filter((image) => image.selected && image.width > 0 && image.height > 0);
  const ratio = selectedReadyImages.length > 0
    ? median(selectedReadyImages.map((image) => image.width / image.height))
    : PAGE_PRESETS.wide16x9.ratio;

  const wideDistance = Math.abs(ratio - PAGE_PRESETS.wide16x9.ratio);
  const standardDistance = Math.abs(ratio - PAGE_PRESETS.standard4x3.ratio);
  const preset: PagePreset = wideDistance <= standardDistance ? "wide16x9" : "standard4x3";
  const isStandard = Math.min(wideDistance, standardDistance) <= STANDARD_RATIO_TOLERANCE;

  return {
    preset,
    isStandard,
    message: isStandard
      ? `已识别为 ${PAGE_PRESETS[preset].label} 图稿`
      : `图片不是标准 PPT 比例，已推荐最接近的 ${PAGE_PRESETS[preset].label}`,
  };
}

function median(values: number[]): number {
  if (values.length === 0) {
    return PAGE_PRESETS.wide16x9.ratio;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}
