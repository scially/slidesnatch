# SlideSnatch

Export ChatGPT-generated slide images into a PowerPoint deck with one click.

SlideSnatch is a Chrome/Edge extension for collecting image-based slide outputs from ChatGPT, reviewing them in groups, reordering or removing pages, and exporting the selected images as a `.pptx` file.

[中文说明](#中文说明)

## Screenshots

> TODO: Replace this placeholder with a screenshot of SlideSnatch running on a ChatGPT conversation.

![SlideSnatch on ChatGPT](docs/screenshots/chatgpt-picker.png)

> TODO: Replace this placeholder with a screenshot of the image review and export panel.

![SlideSnatch review panel](docs/screenshots/review-panel.png)

## Features

- Detects ChatGPT assistant replies that contain generated images and an edit-image action.
- Adds compact image-level checkboxes for choosing which replies to export.
- Groups images by ChatGPT reply in the review panel.
- Supports reordering, previewing, removing, and toggling images before export.
- Exports selected images to a `.pptx` deck locally.
- Uses minimal extension permissions scoped to ChatGPT pages.

## Installation for Development

```bash
npm install
npm run build
```

Then open your browser extension page:

- Edge: `edge://extensions`
- Chrome: `chrome://extensions`

Enable developer mode, choose **Load unpacked**, and select the `dist` directory.

## Development

```bash
npm run dev
```

Use this while developing the extension. After changing extension code, reload the unpacked extension and refresh the ChatGPT page.

```bash
npm run typecheck
npm test
npm run build
```

- `npm run typecheck` checks TypeScript types.
- `npm test` runs Vitest tests.
- `npm run build` creates the production extension in `dist/`.

## Permissions

SlideSnatch intentionally requests a small permission surface:

- `host_permissions`: `https://chatgpt.com/*`, `https://chat.openai.com/*`
- `permissions`: none

The extension does not request `tabs`, `history`, `storage`, `cookies`, `webRequest`, or `<all_urls>`.

## 中文说明

SlideSnatch 是一个 Chrome/Edge 扩展，用于把 ChatGPT 生成的图片型 PPT 页面收集起来，并导出为 `.pptx` 文件。

## 截图

> TODO: 这里替换为在 ChatGPT 对话页中显示勾选框的截图。

![ChatGPT 页面中的 SlideSnatch](docs/screenshots/chatgpt-picker-zh.png)

> TODO: 这里替换为图片整理和导出弹框的截图。

![SlideSnatch 图片整理弹框](docs/screenshots/review-panel-zh.png)

## 功能

- 自动识别带有生成图片和“编辑图片”按钮的 GPT 回复。
- 在图片左上角显示紧凑复选框，选择要导出的回复。
- 在最终弹框中按回复分组展示图片。
- 支持导出前预览、排序、删除和取消选择图片。
- 本地导出为 PowerPoint `.pptx` 文件。
- 权限范围尽量小，仅作用于 ChatGPT 页面。

## 本地安装

```bash
npm install
npm run build
```

然后打开浏览器扩展管理页面：

- Edge: `edge://extensions`
- Chrome: `chrome://extensions`

开启开发者模式，点击“加载解压缩的扩展”，选择 `dist` 目录。

## 开发命令

```bash
npm run dev
npm run typecheck
npm test
npm run build
```

- `npm run dev` 启动开发模式。
- `npm run typecheck` 检查 TypeScript 类型。
- `npm test` 运行测试。
- `npm run build` 生成可加载的扩展产物。
