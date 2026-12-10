# LobbyDroid

LobbyDroid is a browser-based visual Android app builder with a modern, Sketchware-inspired workflow. It is being developed as an independent project.

## Current status

**Milestone 0.2 — Interactive screen designer**
- React + TypeScript application powered by Vite
- Browser-based workspace (no Electron runtime or desktop shell required)
- Project dashboard and editor workspace
- Visual component palette with click-to-add and drag-and-drop
- Phone preview with component selection, editing, duplication, reordering, and deletion
- Screen layout is saved in the current browser using local storage

Planned milestones include nested layout editing, visual logic blocks, project persistence/export, Java/Kotlin generation, and Android SDK/Gradle build integration.

## Requirements

- Windows, macOS, or Linux
- Node.js 20.19+ or 22.12+
- npm

## Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Production build

```bash
npm run build
npm run preview
```

The static web application is written to `dist/`.

## Project structure

- `src/renderer/` — React application and HTML entry point
- `vite.config.ts` — Vite development and build configuration

## License

License to be determined before public distribution. LobbyDroid is an independent implementation and does not include Sketchware Pro source code or assets.
