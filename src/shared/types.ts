export type ReadStatus = "pending" | "ready" | "error";

export type ExportImage = {
  id: string;
  src: string;
  base64?: string;
  width: number;
  height: number;
  selected: boolean;
  sourceReplyId: string;
  sourceReplySnippet?: string;
  readStatus: ReadStatus;
  error?: string;
};

export type PagePreset = "wide16x9" | "standard4x3";

export type RatioDetection = {
  preset: PagePreset;
  isStandard: boolean;
  message: string;
};

export type FetchImageRequest = {
  type: "SLIDESNATCH_FETCH_IMAGE";
  src: string;
};

export type FetchImageResponse = {
  ok: boolean;
  dataUrl?: string;
  error?: string;
};
