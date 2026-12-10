# LobbyDroid

LobbyDroid is a browser-based visual Android app builder with a modern, Sketchware-inspired workflow. It is being developed as an independent project.

## Current status

**Milestone 0.5 — Click events and screen navigation**
- React + TypeScript application powered by Vite (no Electron runtime)
- Persistent workspace containing multiple projects
- Multiple screens per project, with create, switch, rename, and delete actions
- Screen components and nested layouts are stored independently per screen
- Buttons support configurable click events: do nothing, navigate to another screen, or show a message
- Preview navigation history with a back action for testing screen flows
- Automatic browser-local persistence using local storage
- Portable project backups through JSON export and import
- One-time migration of the earlier single-screen designer data
- Visual component palette, nested Container/Row/Column layouts, hierarchy outline, and editable properties

Planned milestones include event variables and conditions, reusable logic blocks, richer project settings, Java/Kotlin generation, and Android SDK/Gradle build integration.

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

## Project saving and backups

Projects and screens are automatically saved in the current browser profile. Use **Export** from an open project to download a `.lobbydroid.json` backup. Use **Import project** from the workspace dashboard to restore a backup or move a project to another browser or computer.

Browser-local data is not a substitute for a backup. Export important projects regularly before clearing browser data or changing browser profiles.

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
