# LobbyDroid

LobbyDroid is a browser-based visual Android app builder with a modern, Sketchware-inspired workflow. It is being developed as an independent project.

## Current status

**Milestone 0.6 — Visual Logic Builder**
- React + TypeScript application powered by Vite (no Electron runtime)
- Persistent workspace containing multiple projects and screens
- Visual component palette, nested Container/Row/Column layouts, hierarchy outline, and editable properties
- Per-screen button click events with ordered, editable action blocks
- Show Message, Navigate to Screen, and Set Variable actions
- Project-level variables shared by screens and saved with the project
- If/else conditions with equals, not-equals, contains, empty, and not-empty rules
- THEN and ELSE branches with message and variable actions
- Phone preview executes configured logic, updates variables, shows messages, and navigates between screens
- Automatic browser-local persistence and portable JSON project backups
- Backward-compatible loading of projects created before the logic builder

Planned milestones include richer block types and flow connections, Java/Kotlin generation, and Android SDK/Gradle build integration.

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
