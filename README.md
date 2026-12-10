# LobbyDroid

LobbyDroid is a browser-based visual Android app builder with a modern, Sketchware-inspired workflow. It is being developed as an independent project.

## Current status

**Milestone 0.9 — Android Source & SDK Setup**
- React + TypeScript application powered by Vite (no Electron runtime)
- Persistent workspace containing multiple projects and screens
- Visual component palette, nested Container/Row/Column layouts, hierarchy outline, and editable properties
- Extensible per-screen node graph logic editor with draggable nodes, direct connections, conditions, minimap, panning, multi-select, copy/paste, and auto-arrangement
- Live Android source preview for generated Java activities, XML layouts, manifest, and Gradle build files
- Export complete Android Studio/Gradle project as a ZIP
- Gradle project files target Android API 36 and use Android Gradle Plugin 8.13.2, Gradle 8.13, and Java 17
- Generated Windows PowerShell SDK setup script downloads Google's Android command-line tools and installs Platform Tools, Android API 36, and Build Tools 35.0.0
- Android SDK page can inspect a user-selected SDK root folder and reports installed platforms, build tools, platform tools, and command-line tools
- Backward-compatible loading of older LobbyDroid project formats
- Automatic browser-local persistence and portable LobbyDroid JSON backups

## Android project export

Open a project and select **Generated Code** to preview each generated source/configuration file. Use **Export Android ZIP** to download a complete Android Gradle project that can be opened in Android Studio.

The generated project includes Java Activity classes for each screen, XML layouts, an Android manifest, shared in-memory app variables, graph-backed button click handlers, root and app Gradle build files, Gradle properties, and a first-build Gradle bootstrap launcher.

On Windows, extract the generated ZIP, open PowerShell in the project folder, and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\tools\setup-android-sdk.ps1
.\gradlew.bat assembleDebug
```

The setup script checks for Java 17+, downloads Google's official Android command-line tools if needed, installs Android SDK Platform 36, Platform Tools, and Build Tools 35.0.0, and writes a machine-specific `local.properties` file. Review the generated sources and build output before using the APK for release.

Generated image components are currently placeholders. Variables are currently held in process memory, and the exporter covers the current Button Click graph nodes rather than every future LobbyDroid block type.

## SDK selection in LobbyDroid

Open **Android SDK** and select the root SDK directory, commonly `%LOCALAPPDATA%\Android\Sdk` on Windows. LobbyDroid inspects the selected directory using browser folder permissions and remembers the folder handle in browser storage when supported.

The browser cannot silently install SDK packages, read an unrestricted absolute path, or run Gradle on the host computer. Run the included PowerShell setup script locally to install packages. The SDK page links to the official Android CLI, Android Studio, and command-line tools downloads.

## Requirements

- Windows, macOS, or Linux
- Node.js 20.19+ or 22.12+
- npm

To build the LobbyDroid web application, run `npm install`, `npm run typecheck`, and `npm run build`.

## Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5173).

## Project saving and backups

Projects and screens are automatically saved in the current browser profile. Use **Export** from an open project to download a `.lobbydroid.json` backup. Use **Import project** from the workspace dashboard to restore a backup or move a project to another browser or computer.

Browser-local data is not a substitute for a backup. Export important projects regularly before clearing browser data or changing browser profiles.

## Project structure

- `src/renderer/src/logic/` — extensible visual graph data model and execution engine
- `src/renderer/src/codegen/` — Android Java/XML/Gradle source generation and ZIP export
- `src/renderer/src/sdk/` — browser-selected Android SDK folder inspection and persistence
- `src/renderer/` — React application and HTML entry point
- `vite.config.ts` — Vite development and build configuration

## License

License to be determined before public distribution. LobbyDroid is an independent implementation and does not include Sketchware Pro source code or assets.
