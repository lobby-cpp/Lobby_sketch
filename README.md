# LobbyDroid

LobbyDroid is a browser-based visual Android app builder with a modern, Sketchware-inspired workflow. It is being developed as an independent project.

## Current status

**Milestone 1.2 — Custom Events, Typed Blocks & Java Source Quality**
- React + TypeScript application powered by Vite (no Electron runtime)
- Persistent workspace containing multiple projects and screens
- Visual component palette with Text, Button, Input, Image, Container, Row, Column, Switch, Checkbox, Radio Button, Spinner, Progress Bar, Seek Bar, hierarchy outline, and editable widget properties
- Expanded component inspector with Android view IDs, width and height, per-side padding and margins, layout weight, visibility, enabled state, alpha, elevation, corner radius, and rotation
- Save a selected component tree as a reusable project widget; saved widget templates can be inserted again and preserve their nested components and component event flows
- Create named custom events/listeners by mapping them to Android component callbacks such as click, long-click, text-changed, and checked-changed; attach their event flows to screen components
- Create reusable project logic blocks from supported actions; their input sockets are typed as text, numbers, booleans, components, screens, or choices, and each block instance exposes those inputs in the inspector
- Event flows for Activity lifecycle callbacks (`onCreate`, `onStart`, `onResume`, `onPause`, `onStop`, `onDestroy`, and others) and component events (`onClick`, `onLongClick`, `onTextChanged`, `onCheckedChanged`)
- Component logic blocks for setting and reading text, changing visibility and enabled state, persistent project variables, conditions, messages, and navigation
- Live designer interactions for text inputs and common controls; lifecycle event flows run in the in-browser screen preview
- Extensible per-screen node graph logic editor with draggable nodes, direct connections, conditions, minimap, panning, multi-select, copy/paste, and auto-arrangement
- Live Android source preview for generated Java activities, XML layouts, manifest, and Gradle build files
- Export complete Android Studio/Gradle project as a ZIP
- Gradle project files target Android API 36 and use Android Gradle Plugin 8.13.2 and Gradle 8.13; use JDK 17–23 to run Gradle (JDK 17 recommended)
- Generated Windows PowerShell SDK setup script downloads Google's Android command-line tools and installs Platform Tools, Android API 36, and Build Tools 35.0.0
- Android SDK page can inspect a user-selected SDK root folder and reports installed platforms, build tools, platform tools, and command-line tools
- Backward-compatible loading of older LobbyDroid project formats
- Automatic browser-local persistence and portable LobbyDroid JSON backups

## Android project export

Open a project and select **Generated Code** to preview each generated source/configuration file. Use **Export Android ZIP** to download a complete Android Gradle project that can be opened in Android Studio.

The generated project includes Java Activity classes for each screen, XML layouts, an Android manifest, shared in-memory app variables, typed-block and graph-backed Activity lifecycle callbacks and component event listeners, native Android widgets, generated Android view IDs, dimensions, per-side padding and margins, layout weights, visibility and enabled attributes, optional rounded-corner drawable resources, root and app Gradle build files, Gradle properties, and a first-build Gradle bootstrap launcher.

On Windows, extract the generated ZIP, open PowerShell in the project folder, and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\tools\setup-android-sdk.ps1
.\gradlew.bat assembleDebug
```

The setup script checks for a supported JDK (17 through 23; JDK 17 recommended), downloads Google's official Android command-line tools if needed, installs Android SDK Platform 36, Platform Tools, and Build Tools 35.0.0, and writes a machine-specific `local.properties` file. Review the generated sources and build output before using the APK for release.

Generated image components are currently placeholders. App variables are shared across Activities and persisted locally with Android SharedPreferences. The legacy event graph and typed Logic Builder both generate Android event code. The browser preview executes a safe subset of typed blocks: text/number/boolean values, variables, text and math operations, If/Else, bounded Repeat/While loops, view text/visibility/enabled/alpha/hint changes, messages, local preferences, lists, clipboard text, and calendar date values. Android-only actions such as launching Intents, vibration, speech, delayed background work, and media playback are not simulated in the browser; the preview reports these as APK-only actions. Advanced service lifecycle behavior and the full Android widget API remain future work.


## Widgets and event programming

The Designer provides standard controls including Text, Button, Input, Image, Switch, Checkbox, Radio Button, Spinner, Progress Bar, and Seek Bar. Select a widget to edit its label, colours, dimensions, options, or initial progress where applicable.

Open **Logic Builder** to create either an Activity lifecycle event or a component event. Lifecycle events include `onCreate`, `onStart`, `onRestart`, `onResume`, `onPause`, `onStop`, `onDestroy`, and `onBackPressed`. Component events include `onClick`, `onLongClick`, `onTextChanged`, and `onCheckedChanged` (the available interactions depend on the widget type).

The legacy Graph editor supports its documented message, navigation, variable, widget text, visibility, enabled-state, and If/Else actions. Typed Logic Builder workspaces are executed by the browser preview for the safe subset described above and are also compiled into Android source. Connect block outputs to define execution order.

Use **My Events & Listeners** in the Logic Builder to define a named event and choose the Android callback it wraps. Select that custom event, choose a compatible component, and create its visual flow. The custom event definitions are stored in the project and its Android export binds the flow to the selected Android listener.

Use **Create a Typed Block** to save a reusable block based on one of the supported logic actions. LobbyDroid derives a typed input schema for that action (including component and screen selectors where relevant). Insert the block from **My Blocks**; its configured values are stored on the node and generated using the underlying supported action. These are reusable visual action templates, not arbitrary user-supplied Java source or a general-purpose custom runtime API.

Component event and lifecycle behavior is still evolving. Android-only component services execute in the APK and may require their documented permissions or setup. SharedPreferences is available for persistent key/value state; apps that need structured databases or cloud synchronization still need app-specific setup.


### Component properties and reusable widgets

Select a component in the Designer to edit its Android view ID, width, height, margin, padding, layout weight, visibility, enabled state, alpha, elevation, corner radius, and rotation. Dimensions accept `match_parent`, `wrap_content`, or explicit `dp` values. Margins and padding are independently configurable for the top, right, bottom, and left edges.

Use **Save widget** on the selected component to save that component and its nested children as a reusable widget in the current project. Saved widget templates appear in the **My Widgets** palette. Adding one creates fresh component IDs and remaps its internal component references and component event graphs so separate instances do not share IDs.

## SDK selection in LobbyDroid

Open **Android SDK** and select the root SDK directory, commonly `%LOCALAPPDATA%\Android\Sdk` on Windows. LobbyDroid inspects the selected directory using browser folder permissions and remembers the folder handle in browser storage when supported.

The browser cannot silently install SDK packages, read an unrestricted absolute path, or run Gradle on the host computer. Run the included PowerShell setup script locally to install packages. The SDK page links to the official Android CLI, Android Studio, and command-line tools downloads.

## Requirements

- Windows, macOS, or Linux
- Node.js 20.19+ or 22.12+
- npm

To build the LobbyDroid web application, run `npm install`, `npm run typecheck`, and `npm run build`.

To validate generated Android project files locally, run:

```bash
npm run test:android-export -- .tmp/android-export-smoke
```

The GitHub Actions workflow also generates a sample Android project and compiles its debug APK with JDK 17 and Android SDK Platform 36.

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
