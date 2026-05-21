import { describe, expect, it } from "vitest";

import { detectImageRatio } from "./page-presets";
import type { ExportImage } from "../shared/types";

function image(width: number, height: number): ExportImage {
  return {
    id: `${width}x${height}`,
    src: `https://example.test/${width}x${height}.png`,
    base64: "data:image/png;base64,AA==",
    width,
    height,
    selected: true,
    sourceReplyId: "reply-1",
    readStatus: "ready",
  };
}

describe("detectImageRatio", () => {
  it("recognizes 16:9 slide images", () => {
    expect(detectImageRatio([image(1672, 941)])).toMatchObject({
      preset: "wide16x9",
      isStandard: true,
    });
  });

  it("recognizes 4:3 slide images", () => {
    expect(detectImageRatio([image(1024, 768)])).toMatchObject({
      preset: "standard4x3",
      isStandard: true,
    });
  });

  it("recommends the closest standard ratio for non-standard images", () => {
    expect(detectImageRatio([image(1200, 1000)])).toMatchObject({
      preset: "standard4x3",
      isStandard: false,
    });
  });

  it("uses the median ratio for mixed selected images", () => {
    expect(detectImageRatio([
      image(1600, 900),
      image(1672, 941),
      image(1200, 1000),
    ])).toMatchObject({
      preset: "wide16x9",
      isStandard: true,
    });
  });
});
