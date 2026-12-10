# LobbyDroid

LobbyDroid is a browser-based visual Android app builder with a modern, Sketchware-inspired workflow. It is being developed as an independent project.

## Current status

**Milestone 0.8 — Advanced Graph Navigation**
- React + TypeScript application powered by Vite (no Electron runtime)
- Persistent workspace containing multiple projects and screens
- Visual component palette, nested Container/Row/Column layouts, hierarchy outline, and editable properties
- Per-screen button click events represented as node graphs with explicit connections
- Separate graph model, normalization/migration layer, and execution runtime in `src/renderer/src/logic/graph.ts`
- Draggable event, message, navigation, variable, and condition nodes on a scrollable canvas
- Direct wire creation by dragging node output ports onto target input ports
- TRUE and FALSE output ports for condition branches, with live wire previews while connecting
- Canvas zoom controls (50%–150%), reset, and space-drag or middle-mouse panning
- Clickable minimap showing graph nodes, connections, and the current viewport
- Shift-click multi-selection, group dragging, and node deletion
- Copy/paste selected nodes with their internal connections using Ctrl+C and Ctrl+V
- Automatic graph arrangement that lays out connected nodes by execution depth
- Node inspector for editing node properties and managing existing connections
- Project-level variables shared by screens and saved with the project
- Phone preview executes graph connections, updates variables, shows messages, and navigates between screens
- Backward-compatible migration of projects saved with the previous nested action-block format
- Automatic browser-local persistence and portable JSON project backups

Planned milestones include node grouping, reusable functions, more event sources, component value bindings, Java/Kotlin generation, and Android SDK/Gradle build integration.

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
