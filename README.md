# LobbyDroid

LobbyDroid is a Windows-first desktop IDE for building Android applications with a modern visual workflow. It is inspired by the accessibility of block-based app builders, but is being implemented as an independent project.

## Current status

**Milestone 0.1 — Desktop foundation**
- Electron desktop shell
- React + TypeScript renderer
- Initial project dashboard and editor workspace
- Responsive dark IDE layout

Planned milestones include a drag-and-drop screen designer, visual logic blocks, project persistence, Java/Kotlin generation, and Android SDK/Gradle build integration.

## Requirements

- Windows 10 or later (64-bit)
- Node.js 20.19+ or 22.12+
- npm

## Development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

The generated Electron bundles are written to `out/`. Packaging and Windows installer configuration will be added in a later milestone.

## Project structure

- `electron/` — Electron main and preload processes
- `src/renderer/` — React application and UI
- `electron.vite.config.ts` — Electron/Vite build configuration

## License

License to be determined before public distribution. LobbyDroid is an independent implementation and does not include Sketchware Pro source code or assets.
