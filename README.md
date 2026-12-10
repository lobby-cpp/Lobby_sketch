# LobbyDroid

LobbyDroid is a browser-based visual Android app builder with a modern, Sketchware-inspired workflow. It is being developed as an independent project.

## Current status

**Milestone 0.3 — Nested visual screen designer**
- React + TypeScript application powered by Vite (no Electron runtime)
- Project dashboard and editor workspace
- Component palette with click-to-add and drag-and-drop
- Phone preview with component selection and editable properties
- Nested Container, Row, and Column layouts
- Screen outline tree with parent reassignment
- Component reordering, subtree duplication, and cascading deletion
- Screen layout is saved in the current browser using local storage

Planned milestones include more layout and styling controls, visual logic blocks, project persistence/export, Java/Kotlin generation, and Android SDK/Gradle build integration.

## Requirements

- Windows, macOS, or Linux
- Node.js 20.19+ or 22.12+
- npm

## Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5173).

## Production build

```bash
npm run typecheck
npm run build
npm run preview
```

The static web application is written to `dist/`.

## Project structure

- `src/renderer/` — React application and HTML entry point
- `vite.config.ts` — Vite development and build configuration

## License

License to be determined before public distribution. LobbyDroid is an independent implementation and does not include Sketchware Pro source code or assets.
