# Repository Guidelines

## Project Structure & Module Organization

SlideSnatch is a Vite-based Chrome extension written in TypeScript and React.

- `src/manifest.ts` defines the extension manifest used by `@crxjs/vite-plugin`.
- `src/background.ts` contains background service worker logic.
- `src/content.tsx` injects the extension UI into target pages.
- `src/ui/` holds React UI components such as `App.tsx` and `ReviewPanel.tsx`.
- `src/export/` contains PPTX export and image/page-ratio utilities. Keep related tests beside implementation files, for example `page-presets.test.ts`.
- `src/dom/` and `src/shared/` contain message contracts and shared types.
- `src/styles.css` contains global styles. Build output goes to `dist/` and should be treated as generated.

## Build, Test, and Development Commands

- `npm install` installs dependencies from `package-lock.json`.
- `npm run dev` starts the Vite dev server for extension development.
- `npm run build` runs `tsc --noEmit` and then builds the extension into `dist/`.
- `npm run typecheck` runs TypeScript validation only.
- `npm test` runs the Vitest suite once.

Use `npm run build` before packaging or loading a production extension build.
