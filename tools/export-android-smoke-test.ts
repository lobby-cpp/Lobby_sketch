import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'
import { generateAndroidProject } from '../src/renderer/src/codegen/androidProject'
import { createDefaultProgrammingModel } from '../src/renderer/src/logic/programmingModel'
import { executeProgrammingEvents } from '../src/renderer/src/logic/programmingRuntime'

const main = async (): Promise<void> => {
const outputDirectory = resolve(process.argv[2] || '.tmp/android-export-smoke')

const programming = createDefaultProgrammingModel([{ id: 'main-screen', name: 'Main' }])
const activity = programming.activities['main-screen']
activity.componentInstances.push(
  {
    id: 'preferences-instance',
    definitionId: 'android-component-shared-preferences',
    instanceName: 'preferences1',
    configuration: {}
  },
  {
    id: 'clipboard-instance',
    definitionId: 'android-component-clipboard',
    instanceName: 'clipboard1',
    configuration: {}
  }
)
activity.eventInstances.push({
  id: 'typed-view-click',
  eventDefinitionId: 'widget-on-click',
  ownerId: 'chat-input',
  rootBlockId: 'set-chat-input-text'
})
activity.blocks = {
  'set-chat-input-text': {
    id: 'set-chat-input-text',
    definitionId: 'view-set-text',
    fields: { view: 'chatInput' },
    inputs: { text: 'updated-text' },
    nextId: 'store-message',
    x: 300,
    y: 120,
    mutation: {}
  },
  'store-message': {
    id: 'store-message',
    definitionId: 'variables-set',
    fields: { name: 'lastMessage' },
    inputs: { value: 'stored-value' },
    nextId: 'show-toast',
    x: 500,
    y: 250,
    mutation: {}
  },
  'show-toast': {
    id: 'show-toast',
    definitionId: 'text-show-message',
    fields: {},
    inputs: { message: 'toast-message' },
    nextId: 'save-preference',
    x: 560,
    y: 250,
    mutation: {}
  },
  'toast-message': {
    id: 'toast-message',
    definitionId: 'text-literal',
    fields: { value: 'Toast context compiles' },
    inputs: {},
    nextId: null,
    x: 600,
    y: 390,
    mutation: {}
  },
  'save-preference': {
    id: 'save-preference',
    definitionId: 'android-preferences-put-string',
    fields: { preferences: 'preferences1' },
    inputs: { key: 'preference-key', value: 'stored-value' },
    nextId: 'copy-to-clipboard',
    x: 620,
    y: 250,
    mutation: {}
  },
  'copy-to-clipboard': {
    id: 'copy-to-clipboard',
    definitionId: 'android-clipboard-set-text',
    fields: { clipboard: 'clipboard1' },
    inputs: { text: 'stored-value' },
    nextId: 'save-clipboard-copy',
    x: 720,
    y: 250,
    mutation: {}
  },
  'save-clipboard-copy': {
    id: 'save-clipboard-copy',
    definitionId: 'variables-set',
    fields: { name: 'clipboardCopy' },
    inputs: { value: 'read-clipboard' },
    nextId: 'save-preference-copy',
    x: 820,
    y: 250,
    mutation: {}
  },
  'read-clipboard': {
    id: 'read-clipboard',
    definitionId: 'android-clipboard-get-text',
    fields: { clipboard: 'clipboard1' },
    inputs: {},
    nextId: null,
    x: 850,
    y: 330,
    mutation: {}
  },
  'save-preference-copy': {
    id: 'save-preference-copy',
    definitionId: 'variables-set',
    fields: { name: 'preferenceCopy' },
    inputs: { value: 'read-preference' },
    nextId: null,
    x: 920,
    y: 250,
    mutation: {}
  },
  'read-preference': {
    id: 'read-preference',
    definitionId: 'android-preferences-get-string',
    fields: { preferences: 'preferences1' },
    inputs: { key: 'preference-key', default: 'preference-default' },
    nextId: null,
    x: 980,
    y: 330,
    mutation: {}
  },
  'preference-key': {
    id: 'preference-key',
    definitionId: 'text-literal',
    fields: { value: 'message' },
    inputs: {},
    nextId: null,
    x: 1080,
    y: 330,
    mutation: {}
  },
  'preference-default': {
    id: 'preference-default',
    definitionId: 'text-literal',
    fields: { value: 'default' },
    inputs: {},
    nextId: null,
    x: 1180,
    y: 330,
    mutation: {}
  },
  'updated-text': {
    id: 'updated-text',
    definitionId: 'text-literal',
    fields: { value: 'Updated from a typed block' },
    inputs: {},
    nextId: null,
    x: 80,
    y: 250,
    mutation: {}
  },
  'stored-value': {
    id: 'stored-value',
    definitionId: 'text-literal',
    fields: { value: 'Remember this message' },
    inputs: {},
    nextId: null,
    x: 600,
    y: 330,
    mutation: {}
  }
}

const project = {
  name: 'LobbyDroid Android Export Smoke Test',
  packageName: 'com.lobbydroid.smoketest',
  variables: { initialMessage: 'Hello from LobbyDroid' },
  screens: [{
    id: 'main-screen',
    name: 'Main',
    components: [
      {
        id: 'title',
        kind: 'text',
        text: 'Smoke test',
        hint: '',
        fontSize: 20,
        textColor: '#202020',
        background: 'transparent',
        align: 'left' as const,
        width: 'match_parent',
        parentId: null
      },
      {
        id: 'chat-input',
        androidId: 'chatInput',
        kind: 'input',
        text: '',
        hint: 'Type a message',
        fontSize: 16,
        textColor: '#202020',
        background: '#FFFFFF',
        align: 'left' as const,
        width: 'match_parent',
        parentId: null
      },
      {
        id: 'send-button',
        androidId: 'sendButton',
        kind: 'button',
        text: 'Send',
        hint: '',
        fontSize: 16,
        textColor: '#FFFFFF',
        background: '#6750A4',
        align: 'center' as const,
        width: 'match_parent',
        parentId: null
      }
    ],
  }],
  programming
}

const previewResult = executeProgrammingEvents(
  programming,
  'main-screen',
  'chat-input',
  'onClick',
  project.screens[0].components,
  { variables: project.variables }
)
if (previewResult.componentText['chat-input'] !== 'Updated from a typed block') {
  throw new Error('Typed Logic Builder event did not update the browser preview component.')
}
if (previewResult.variables.lastMessage !== 'Remember this message') {
  throw new Error('Typed Logic Builder event did not update browser preview variables.')
}
if (previewResult.variables.clipboardCopy !== 'Remember this message') {
  throw new Error('Clipboard block did not read the preview clipboard state.')
}
if (previewResult.variables.preferenceCopy !== 'Remember this message') {
  throw new Error('SharedPreferences block did not read the preview preference state.')
}
if (!previewResult.variablesChanged || previewResult.executedEvents !== 1) {
  throw new Error('Typed Logic Builder browser preview event did not report successful execution.')
}

const generatedFiles = generateAndroidProject(project)
const uniquePaths = new Set(generatedFiles.map((file) => file.path))
if (uniquePaths.size !== generatedFiles.length) {
  throw new Error('Android export contains duplicate file paths.')
}

const windowsLauncher = generatedFiles.find((file) => file.path === 'gradlew.bat')?.content
if (!windowsLauncher?.includes("for /f \"tokens=3\" %%v in ('java -version 2^>^&1')") ||
    !windowsLauncher.includes('set "PATH=%JAVA_DIR%;%PATH%"')) {
  throw new Error('Windows Gradle launcher must detect Java safely when JAVA_HOME contains spaces.')
}

const localPropertiesExample = generatedFiles.find((file) => file.path === 'local.properties.example')?.content
if (!localPropertiesExample || localPropertiesExample.includes('C:/Users/')) {
  throw new Error('Generated SDK path example must not assume a specific Windows user profile.')
}

const sdkSetupScript = generatedFiles.find((file) => file.path === 'tools/setup-android-sdk.ps1')?.content
if (!sdkSetupScript?.includes('Split-Path -Parent $PSScriptRoot') ||
    sdkSetupScript.includes('(Get-Location).Path') ||
    !sdkSetupScript.includes('[System.IO.File]::WriteAllText($propertiesPath')) {
  throw new Error('SDK setup must write local.properties beside the generated project, independent of the current directory.')
}

const mainLayout = generatedFiles.find((file) => file.path.startsWith('app/src/main/res/layout/'))?.content
if (!mainLayout || mainLayout.includes('android:padding="16dp"')) {
  throw new Error('Generated screen root must not add implicit padding.')
}

const generatedActivity = generatedFiles.find((file) =>
  file.path.endsWith('/MainActivity.java')
)?.content
if (!generatedActivity) {
  throw new Error('Android export did not generate MainActivity.java.')
}

const expectedJava = [
  'final android.widget.EditText chatInput = findViewById(R.id.chatinput);',
  'chatInput.setText("Updated from a typed block");',
  'AppState.setVariable("lastMessage", String.valueOf("Remember this message"));',
  'AppState.initialize(this);',
  'android.widget.Toast.makeText(MainActivity.this, "Toast context compiles", android.widget.Toast.LENGTH_SHORT).show();',
  'preferences1 = getSharedPreferences("lobbydroid_preferences", MODE_PRIVATE);',
  'clipboard1 = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);',
  'preferences1.edit().putString("message", "Remember this message").apply();',
  'clipboard1.setPrimaryClip(android.content.ClipData.newPlainText("LobbyDroid", "Remember this message"));',
  'setOnClickListener',
]
for (const expected of expectedJava) {
  if (!generatedActivity.includes(expected)) {
    throw new Error('Generated MainActivity.java is missing expected output: ' + expected)
  }
}

const appStateSource = generatedFiles.find((file) =>
  file.path.endsWith('/AppState.java')
)?.content
if (!appStateSource) throw new Error('Android export did not generate AppState.java.')
for (const expected of ['getSharedPreferences', 'public static synchronized void setVariable', 'edit().putString']) {
  if (!appStateSource.includes(expected)) {
    throw new Error('Generated AppState.java is missing persistence support: ' + expected)
  }
}

const requiredFiles = [
  'settings.gradle.kts',
  'app/build.gradle.kts',
  'app/src/main/AndroidManifest.xml',
  'app/src/main/res/layout/activity_main_screen.xml',
  'app/src/main/java/com/lobbydroid/smoketest/AppState.java',
  'gradlew',
  'gradlew.bat',
  'tools/setup-android-sdk.ps1'
]
for (const path of requiredFiles) {
  if (!uniquePaths.has(path)) throw new Error('Android export is missing required file: ' + path)
}

await rm(outputDirectory, { recursive: true, force: true })
for (const file of generatedFiles) {
  const destination = resolve(outputDirectory, file.path)
  const fromOutput = relative(outputDirectory, destination)
  if (fromOutput.startsWith('..' + sep) || fromOutput === '..') {
    throw new Error('Generated path escaped the output directory: ' + file.path)
  }
  await mkdir(dirname(destination), { recursive: true })
  await writeFile(destination, file.content, 'utf8')
}

console.log('Generated ' + generatedFiles.length + ' Android project files at ' + outputDirectory)
console.log('Verified typed-block browser preview execution, persistent variables, SharedPreferences and ClipboardManager bindings, Android Java views, typed event workspaces, manifest, layouts, and Gradle build files.')
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
