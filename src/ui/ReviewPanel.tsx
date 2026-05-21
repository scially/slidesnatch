import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";

import { detectImageRatio, PAGE_PRESETS } from "../export/page-presets";
import type { ExportImage, PagePreset } from "../shared/types";

type ReviewPanelProps = {
  images: ExportImage[];
  isExporting: boolean;
  pagePreset: PagePreset;
  onClose: () => void;
  onExport: () => void;
  onImagesChange: (images: ExportImage[]) => void;
  onPagePresetChange: (preset: PagePreset) => void;
};

export function ReviewPanel({
  images,
  isExporting,
  pagePreset,
  onClose,
  onExport,
  onImagesChange,
  onPagePresetChange,
}: ReviewPanelProps) {
  const [previewImage, setPreviewImage] = useState<ExportImage | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const detection = useMemo(() => detectImageRatio(images), [images]);
  const selectedCount = images.filter((image) => image.selected && image.readStatus === "ready").length;
  const imageIndexById = useMemo(() => new Map(images.map((image, index) => [image.id, index])), [images]);
  const imageGroups = useMemo(() => {
    const groups: Array<{ sourceReplyId: string; images: ExportImage[] }> = [];
    const groupByReplyId = new Map<string, { sourceReplyId: string; images: ExportImage[] }>();

    images.forEach((image) => {
      const sourceReplyId = image.sourceReplyId || "unknown";
      let group = groupByReplyId.get(sourceReplyId);
      if (!group) {
        group = { sourceReplyId, images: [] };
        groupByReplyId.set(sourceReplyId, group);
        groups.push(group);
      }
      group.images.push(image);
    });

    return groups;
  }, [images]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = images.findIndex((image) => image.id === active.id);
    const newIndex = images.findIndex((image) => image.id === over.id);
    if (oldIndex >= 0 && newIndex >= 0) {
      onImagesChange(arrayMove(images, oldIndex, newIndex));
    }
  }

  function updateImage(id: string, patch: Partial<ExportImage>) {
    onImagesChange(images.map((image) => image.id === id ? { ...image, ...patch } : image));
  }

  function removeImage(id: string) {
    onImagesChange(images.filter((image) => image.id !== id));
    if (previewImage?.id === id) {
      setPreviewImage(null);
    }
  }

  return (
    <div className="slidesnatch-backdrop" role="dialog" aria-modal="true" aria-label="SlideSnatch 图片整理">
      <section className="slidesnatch-panel">
        <header className="slidesnatch-panel-header">
          <div>
            <h2>整理图片</h2>
            <p>{selectedCount} 张可导出图片</p>
          </div>
          <button className="slidesnatch-icon-button" type="button" onClick={onClose} aria-label="关闭">
            <X aria-hidden />
          </button>
        </header>

        <div className="slidesnatch-toolbar">
          <div className="slidesnatch-segmented" role="group" aria-label="导出比例">
            {(Object.keys(PAGE_PRESETS) as PagePreset[]).map((preset) => (
              <button
                key={preset}
                className={preset === pagePreset ? "active" : ""}
                type="button"
                onClick={() => onPagePresetChange(preset)}
              >
                {PAGE_PRESETS[preset].label}
              </button>
            ))}
          </div>
          <div className={detection.isStandard ? "slidesnatch-ratio ok" : "slidesnatch-ratio warn"}>
            {detection.message}
          </div>
        </div>

        {images.length === 0 ? (
          <div className="slidesnatch-empty">没有找到可导出的生成图片</div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={images.map((image) => image.id)} strategy={rectSortingStrategy}>
              <div className="slidesnatch-groups">
                {imageGroups.map((group, groupIndex) => (
                  <section className="slidesnatch-image-group" key={group.sourceReplyId}>
                    <header className="slidesnatch-image-group-header">
                      <span title={group.images[0]?.sourceReplySnippet}>{group.images[0]?.sourceReplySnippet || `回复 ${groupIndex + 1}`}</span>
                      <strong>{group.images.length} 张图片</strong>
                    </header>
                    <div className="slidesnatch-grid">
                      {group.images.map((image) => (
                        <SortableImageCard
                          key={image.id}
                          image={image}
                          index={imageIndexById.get(image.id) ?? 0}
                          onPreview={() => setPreviewImage(image)}
                          onRemove={() => removeImage(image.id)}
                          onToggle={() => updateImage(image.id, { selected: !image.selected })}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        <footer className="slidesnatch-panel-footer">
          <span>仅本地处理，不上传聊天内容或图片。</span>
          <button
            className="slidesnatch-primary"
            type="button"
            disabled={selectedCount === 0 || isExporting}
            onClick={onExport}
          >
            {isExporting ? "导出中..." : "导出 PPTX"}
          </button>
        </footer>
      </section>

      {previewImage ? (
        <button className="slidesnatch-preview" type="button" onClick={() => setPreviewImage(null)} aria-label="关闭预览">
          <img src={previewImage.base64 || previewImage.src} alt="" />
        </button>
      ) : null}
    </div>
  );
}

type SortableImageCardProps = {
  image: ExportImage;
  index: number;
  onPreview: () => void;
  onRemove: () => void;
  onToggle: () => void;
};

function SortableImageCard({ image, index, onPreview, onRemove, onToggle }: SortableImageCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: image.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      className={`slidesnatch-card${image.selected ? " selected" : ""}${isDragging ? " dragging" : ""}`}
      style={style}
    >
      <div className="slidesnatch-thumb-wrap">
        <button
          className={`slidesnatch-card-picker${image.selected ? " selected" : ""}`}
          type="button"
          onClick={onToggle}
          aria-label={image.selected ? "取消选择" : "选择图片"}
        >
          <Check aria-hidden />
        </button>
        <button className="slidesnatch-thumb" type="button" onClick={onPreview}>
          {image.readStatus === "ready" ? (
            <img src={image.base64 || image.src} alt="" />
          ) : (
            <span>{image.error || "图片读取失败"}</span>
          )}
        </button>
        <span className="slidesnatch-page-index">{index + 1}</span>
      </div>

      <div className="slidesnatch-card-actions">
        <button
          className="slidesnatch-icon-button drag"
          type="button"
          aria-label="拖拽排序"
          {...attributes}
          {...listeners}
        >
          <GripVertical aria-hidden />
        </button>
        <button className="slidesnatch-icon-button danger" type="button" onClick={onRemove} aria-label="删除图片">
          <Trash2 aria-hidden />
        </button>
      </div>
    </article>
  );
}
