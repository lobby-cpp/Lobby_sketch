import type {
  BlockDefinition,
  BlockInputDefinition,
  BlockValueType,
  ComponentDefinition,
  EventDefinition,
  EventGroupDefinition,
  EventParameterDefinition,
  EventOwnerKind,
  PaletteDefinition
} from './programmingModel'

const palette = (id: string, name: string, color: string, order: number, description: string): PaletteDefinition => ({
  id, name, color, order, description, builtIn: true
})

const field = (
  id: string,
  label: string,
  dataType: BlockValueType,
  defaultValue = '',
  typeName?: string
): BlockInputDefinition => ({ id, name: id, label, kind: 'field', dataType, defaultValue, required: false, typeName })

const value = (
  id: string,
  label: string,
  dataType: BlockValueType,
  defaultValue = ''
): BlockInputDefinition => ({ id, name: id, label, kind: 'value', dataType, defaultValue, required: false })

const statementInput = (id: string, label: string): BlockInputDefinition => ({
  id, name: id, label, kind: 'statement', dataType: 'void', required: false
})

const makeBlock = (
  id: string,
  paletteId: string,
  name: string,
  kind: 'statement' | 'value',
  spec: string,
  inputs: BlockInputDefinition[],
  codeTemplate: string,
  outputType?: BlockValueType,
  imports: string[] = [],
  requiredComponentIds: string[] = []
): BlockDefinition => ({
  id,
  opcode: id.replace(/-/g, '.'),
  paletteId,
  name,
  description: name,
  kind,
  color: paletteId === 'android-view' ? '#168F83'
    : paletteId === 'android-text' ? '#4285D4'
      : paletteId === 'android-math' ? '#57A66B'
        : paletteId === 'android-lists' ? '#C07832'
          : paletteId === 'android-intent' ? '#258ABF'
            : paletteId === 'android-device' ? '#8870B7'
              : paletteId === 'android-storage' ? '#A17852' : '#65758A',
  spec,
  inputs,
  outputType,
  previousStatement: kind === 'statement',
  nextStatement: kind === 'statement',
  codeTemplate,
  imports,
  dependencies: [],
  requiredComponentIds,
  builtIn: true
})

export const androidExtraPalettes: PaletteDefinition[] = [
  palette('android-view', 'Android Views', '#168F83', 20, 'Change and inspect Android views on the current Activity.'),
  palette('android-text', 'Text & Strings', '#4285D4', 21, 'String operations and text conversion.'),
  palette('android-math', 'Math & Logic', '#57A66B', 22, 'Numeric operations and comparisons.'),
  palette('android-lists', 'Lists & Collections', '#C07832', 23, 'Create and manipulate Java lists.'),
  palette('android-intent', 'Intent', '#258ABF', 24, 'Create intents, add extras and navigate between Android screens.'),
  palette('android-storage', 'Shared Preferences', '#A17852', 25, 'Persist small key/value settings on the device.'),
  palette('android-device', 'Device & Sensors', '#8870B7', 26, 'Use Android device services such as vibration and speech.'),
  palette('android-audio', 'Audio & Playback', '#9A5E77', 27, 'Play media and control audio on the device.')
]

const intentId = 'android-component-intent'
const preferencesId = 'android-component-shared-preferences'
const calendarId = 'android-component-calendar'
const timerId = 'android-component-timer'
const vibratorId = 'android-component-vibrator'
const speechId = 'android-component-text-to-speech'
const clipboardId = 'android-component-clipboard'
const handlerId = 'android-component-handler'
const mediaPlayerId = 'android-component-media-player'

export const androidExtraBlocks: BlockDefinition[] = [
  makeBlock('android-toast-show', 'text', 'Show Toast', 'statement', 'show toast %message', [
    value('message', 'Message', 'string', 'Hello'),
    field('duration', 'Duration', 'any', 'Toast.LENGTH_SHORT')
  ], 'Toast.makeText(this, {{message}}, {{duration}}).show();', undefined, ['android.widget.Toast']),
  makeBlock('android-alert-dialog', 'text', 'Show Alert Dialog', 'statement', 'show alert titled %title message %message', [
    value('title', 'Title', 'string', 'Notice'),
    value('message', 'Message', 'string', 'Hello')
  ], 'new androidx.appcompat.app.AlertDialog.Builder(this)\n    .setTitle({{title}})\n    .setMessage({{message}})\n    .setPositiveButton("OK", null)\n    .show();', undefined, ['androidx.appcompat.app.AlertDialog']),
  makeBlock('android-view-set-visibility', 'android-view', 'Set View Visibility', 'statement', 'set %view visibility to %visibility', [
    field('view', 'View', 'view', 'textView1'),
    field('visibility', 'Visibility', 'any', 'View.VISIBLE')
  ], '{{view}}.setVisibility({{visibility}});', undefined, ['android.view.View']),
  makeBlock('android-view-is-visible', 'android-view', 'Is View Visible', 'value', '%view is visible', [
    field('view', 'View', 'view', 'textView1')
  ], '{{view}}.getVisibility() == View.VISIBLE', 'boolean', ['android.view.View']),
  makeBlock('android-view-set-enabled', 'android-view', 'Set View Enabled', 'statement', 'set %view enabled %enabled', [
    field('view', 'View', 'view', 'button1'),
    value('enabled', 'Enabled', 'boolean', 'true')
  ], '{{view}}.setEnabled({{enabled}});', undefined, ['android.view.View']),
  makeBlock('android-view-set-alpha', 'android-view', 'Set View Alpha', 'statement', 'set %view alpha to %alpha', [
    field('view', 'View', 'view', 'textView1'),
    value('alpha', 'Alpha', 'number', '1.0')
  ], '{{view}}.setAlpha((float) {{alpha}});'),
  makeBlock('android-view-request-focus', 'android-view', 'Request View Focus', 'statement', 'request focus on %view', [
    field('view', 'View', 'view', 'editText1')
  ], '{{view}}.requestFocus();'),
  makeBlock('android-view-get-width', 'android-view', 'Get View Width', 'value', 'width of %view', [
    field('view', 'View', 'view', 'textView1')
  ], '{{view}}.getWidth()', 'number'),
  makeBlock('android-text-get', 'android-view', 'Get Text From View', 'value', 'get text from %view', [
    field('view', 'TextView / EditText', 'view', 'textView1')
  ], '((android.widget.TextView) {{view}}).getText().toString()', 'string', ['android.widget.TextView']),
  makeBlock('android-text-set-hint', 'android-view', 'Set Input Hint', 'statement', 'set hint of %input to %hint', [
    field('input', 'Input', 'view', 'editText1'),
    value('hint', 'Hint', 'string', '"Enter text"')
  ], '((android.widget.EditText) {{input}}).setHint({{hint}});', undefined, ['android.widget.EditText']),
  makeBlock('android-text-length', 'android-text', 'Text Length', 'value', 'length of %text', [
    value('text', 'Text', 'string', '')
  ], '{{text}}.length()', 'number'),
  makeBlock('android-text-contains', 'android-text', 'Text Contains', 'value', '%text contains %part', [
    value('text', 'Text', 'string', '""'),
    value('part', 'Part', 'string', '')
  ], '{{text}}.contains({{part}})', 'boolean'),
  makeBlock('android-text-concat', 'android-text', 'Join Text', 'value', 'join %first with %second', [
    value('first', 'First', 'string', ''),
    value('second', 'Second', 'string', '')
  ], '{{first}} + {{second}}', 'string'),
  makeBlock('android-text-uppercase', 'android-text', 'Uppercase Text', 'value', 'uppercase %text', [
    value('text', 'Text', 'string', '""')
  ], '{{text}}.toUpperCase(java.util.Locale.ROOT)', 'string', ['java.util.Locale']),
  makeBlock('android-text-lowercase', 'android-text', 'Lowercase Text', 'value', 'lowercase %text', [
    value('text', 'Text', 'string', '""')
  ], '{{text}}.toLowerCase(java.util.Locale.ROOT)', 'string', ['java.util.Locale']),
  makeBlock('android-text-trim', 'android-text', 'Trim Text', 'value', 'trim %text', [
    value('text', 'Text', 'string', '""')
  ], '{{text}}.trim()', 'string'),
  makeBlock('android-text-parse-int', 'android-text', 'Parse Integer', 'value', 'parse integer from %text', [
    value('text', 'Text', 'string', '0')
  ], 'Integer.parseInt({{text}})', 'number'),
  makeBlock('android-math-add', 'android-math', 'Add Numbers', 'value', '%first + %second', [
    value('first', 'First', 'number', '0'),
    value('second', 'Second', 'number', '0')
  ], '({{first}} + {{second}})', 'number'),
  makeBlock('android-math-subtract', 'android-math', 'Subtract Numbers', 'value', '%first - %second', [
    value('first', 'First', 'number', '0'),
    value('second', 'Second', 'number', '0')
  ], '({{first}} - {{second}})', 'number'),
  makeBlock('android-math-multiply', 'android-math', 'Multiply Numbers', 'value', '%first × %second', [
    value('first', 'First', 'number', '1'),
    value('second', 'Second', 'number', '1')
  ], '({{first}} * {{second}})', 'number'),
  makeBlock('android-math-divide', 'android-math', 'Divide Numbers', 'value', '%first ÷ %second', [
    value('first', 'First', 'number', '0'),
    value('second', 'Second', 'number', '1')
  ], '({{second}} == 0 ? 0 : ({{first}} / {{second}}))', 'number'),
  makeBlock('android-math-modulo', 'android-math', 'Remainder', 'value', '%first modulo %second', [
    value('first', 'First', 'number', '0'),
    value('second', 'Second', 'number', '1')
  ], '({{second}} == 0 ? 0 : ({{first}} % {{second}}))', 'number'),
  makeBlock('android-math-equals', 'android-math', 'Numbers Equal', 'value', '%first equals %second', [
    value('first', 'First', 'number', '0'),
    value('second', 'Second', 'number', '0')
  ], '({{first}} == {{second}})', 'boolean'),
  makeBlock('android-math-greater', 'android-math', 'Greater Than', 'value', '%first greater than %second', [
    value('first', 'First', 'number', '0'),
    value('second', 'Second', 'number', '0')
  ], '({{first}} > {{second}})', 'boolean'),
  makeBlock('android-list-create', 'android-lists', 'Create Array List', 'value', 'create empty list', [], 'new java.util.ArrayList<>()', 'list', ['java.util.ArrayList']),
  makeBlock('android-list-add', 'android-lists', 'Add To List', 'statement', 'add %value to %list', [
    field('list', 'List variable', 'list', 'items'),
    value('value', 'Value', 'any', 'null')
  ], '{{list}}.add({{value}});'),
  makeBlock('android-list-size', 'android-lists', 'List Size', 'value', 'size of %list', [
    field('list', 'List variable', 'list', 'items')
  ], '{{list}}.size()', 'number'),
  makeBlock('android-list-clear', 'android-lists', 'Clear List', 'statement', 'clear %list', [
    field('list', 'List variable', 'list', 'items')
  ], '{{list}}.clear();'),
  makeBlock('android-intent-set-action', 'android-intent', 'Set Intent Action', 'statement', 'set action of %intent to %action', [
    field('intent', 'Intent', 'component', 'intent1', 'Intent'),
    value('action', 'Action', 'string', 'android.intent.action.VIEW')
  ], '{{intent}}.setAction({{action}});', undefined, [], [intentId]),
  makeBlock('android-intent-set-data', 'android-intent', 'Set Intent Data URI', 'statement', 'set data of %intent to %uri', [
    field('intent', 'Intent', 'component', 'intent1', 'Intent'),
    value('uri', 'URI', 'string', 'https://example.com')
  ], '{{intent}}.setData(android.net.Uri.parse({{uri}}));', undefined, ['android.net.Uri'], [intentId]),
  makeBlock('android-intent-put-extra', 'android-intent', 'Put Text Extra', 'statement', 'put extra %key %value in %intent', [
    field('intent', 'Intent', 'component', 'intent1', 'Intent'),
    value('key', 'Key', 'string', 'key'),
    value('value', 'Value', 'string', '')
  ], '{{intent}}.putExtra({{key}}, {{value}});', undefined, [], [intentId]),
  makeBlock('android-intent-start', 'android-intent', 'Start Activity From Intent', 'statement', 'start activity using %intent', [
    field('intent', 'Intent', 'component', 'intent1', 'Intent')
  ], 'startActivity({{intent}});', undefined, [], [intentId]),
  makeBlock('android-preferences-put-string', 'android-storage', 'Save Text Preference', 'statement', 'save %value with key %key in %preferences', [
    field('preferences', 'Preferences', 'component', 'preferences1', 'SharedPreferences'),
    value('key', 'Key', 'string', 'key'),
    value('value', 'Value', 'string', '')
  ], '{{preferences}}.edit().putString({{key}}, {{value}}).apply();', undefined, [], [preferencesId]),
  makeBlock('android-preferences-get-string', 'android-storage', 'Read Text Preference', 'value', 'read text key %key from %preferences default %default', [
    field('preferences', 'Preferences', 'component', 'preferences1', 'SharedPreferences'),
    value('key', 'Key', 'string', 'key'),
    value('default', 'Default', 'string', '')
  ], '{{preferences}}.getString({{key}}, {{default}})', 'string', [], [preferencesId]),
  makeBlock('android-preferences-put-boolean', 'android-storage', 'Save Boolean Preference', 'statement', 'save %value with key %key in %preferences', [
    field('preferences', 'Preferences', 'component', 'preferences1', 'SharedPreferences'),
    value('key', 'Key', 'string', 'enabled'),
    value('value', 'Value', 'boolean', 'true')
  ], '{{preferences}}.edit().putBoolean({{key}}, {{value}}).apply();', undefined, [], [preferencesId]),
  makeBlock('android-preferences-get-boolean', 'android-storage', 'Read Boolean Preference', 'value', 'read boolean key %key from %preferences default %default', [
    field('preferences', 'Preferences', 'component', 'preferences1', 'SharedPreferences'),
    value('key', 'Key', 'string', 'enabled'),
    value('default', 'Default', 'boolean', 'false')
  ], '{{preferences}}.getBoolean({{key}}, {{default}})', 'boolean', [], [preferencesId]),
  makeBlock('android-calendar-year', 'android-device', 'Get Current Year', 'value', 'get year from %calendar', [
    field('calendar', 'Calendar', 'component', 'calendar1', 'Calendar')
  ], '{{calendar}}.get(java.util.Calendar.YEAR)', 'number', ['java.util.Calendar'], [calendarId]),
  makeBlock('android-calendar-month', 'android-device', 'Get Current Month', 'value', 'get month from %calendar', [
    field('calendar', 'Calendar', 'component', 'calendar1', 'Calendar')
  ], '({{calendar}}.get(java.util.Calendar.MONTH) + 1)', 'number', ['java.util.Calendar'], [calendarId]),
  makeBlock('android-calendar-day', 'android-device', 'Get Day Of Month', 'value', 'get day of month from %calendar', [
    field('calendar', 'Calendar', 'component', 'calendar1', 'Calendar')
  ], '{{calendar}}.get(java.util.Calendar.DAY_OF_MONTH)', 'number', ['java.util.Calendar'], [calendarId]),
  makeBlock('android-timer-cancel', 'android-device', 'Cancel Timer', 'statement', 'cancel %timer', [
    field('timer', 'Timer', 'component', 'timer1', 'Timer')
  ], '{{timer}}.cancel();', undefined, [], [timerId]),
  makeBlock('android-vibrator-pulse', 'android-device', 'Vibrate Device', 'statement', 'vibrate %milliseconds milliseconds using %vibrator', [
    value('milliseconds', 'Duration', 'number', '150'),
    field('vibrator', 'Vibrator', 'component', 'vibrator1', 'Vibrator')
  ], '{{vibrator}}.vibrate({{milliseconds}});', undefined, [], [vibratorId]),
  makeBlock('android-speech-speak', 'android-device', 'Speak Text', 'statement', 'speak %message using %speech', [
    value('message', 'Message', 'string', 'Hello'),
    field('speech', 'Text To Speech', 'component', 'textToSpeech1', 'TextToSpeech')
  ], '{{speech}}.speak({{message}}, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "lobbydroid_speech");', undefined, [], [speechId]),
  makeBlock('android-clipboard-set-text', 'android-storage', 'Copy Text To Clipboard', 'statement', 'copy %text to %clipboard', [
    value('text', 'Text', 'string', ''),
    field('clipboard', 'Clipboard', 'component', 'clipboard1', 'ClipboardManager')
  ], '{{clipboard}}.setPrimaryClip(android.content.ClipData.newPlainText("LobbyDroid", {{text}}));', undefined, [], [clipboardId]),
  makeBlock('android-clipboard-get-text', 'android-storage', 'Read Clipboard Text', 'value', 'get text from %clipboard', [
    field('clipboard', 'Clipboard', 'component', 'clipboard1', 'ClipboardManager')
  ], '({{clipboard}}.hasPrimaryClip() && {{clipboard}}.getPrimaryClip().getItemCount() > 0 ? {{clipboard}}.getPrimaryClip().getItemAt(0).coerceToText(this).toString() : "")', 'string', [], [clipboardId]),
  makeBlock('android-handler-post-delayed', 'android-device', 'Run After Delay', 'statement', 'after %delay milliseconds run %body', [
    value('delay', 'Delay (ms)', 'number', '1000'),
    statementInput('body', 'Run')
  ], '{{handler}}.postDelayed(new Runnable() {\\n    @Override public void run() {\\n{{body}}\\n    }\\n}, {{delay}});', undefined, [], [handlerId]),
  makeBlock('android-handler-remove-all', 'android-device', 'Cancel Pending Delays', 'statement', 'cancel pending tasks on %handler', [
    field('handler', 'Handler', 'component', 'handler1', 'Handler')
  ], '{{handler}}.removeCallbacksAndMessages(null);', undefined, [], [handlerId]),
  makeBlock('android-media-player-set-source', 'android-audio', 'Set Media Source', 'statement', 'set source of %player to %source', [
    field('player', 'Media Player', 'component', 'mediaPlayer1', 'MediaPlayer'),
    value('source', 'Path or URL', 'string', '')
  ], 'try {\\n    {{player}}.setDataSource({{source}});\\n} catch (java.io.IOException error) {\\n    android.util.Log.e("LobbyDroid", "Could not set media source", error);\\n}', undefined, [], [mediaPlayerId]),
  makeBlock('android-media-player-prepare', 'android-audio', 'Prepare Media Player', 'statement', 'prepare %player asynchronously', [
    field('player', 'Media Player', 'component', 'mediaPlayer1', 'MediaPlayer')
  ], '{{player}}.prepareAsync();', undefined, [], [mediaPlayerId]),
  makeBlock('android-media-player-start', 'android-audio', 'Start Playback', 'statement', 'start %player', [
    field('player', 'Media Player', 'component', 'mediaPlayer1', 'MediaPlayer')
  ], '{{player}}.start();', undefined, [], [mediaPlayerId]),
  makeBlock('android-media-player-pause', 'android-audio', 'Pause Playback', 'statement', 'pause %player', [
    field('player', 'Media Player', 'component', 'mediaPlayer1', 'MediaPlayer')
  ], '{{player}}.pause();', undefined, [], [mediaPlayerId]),
  makeBlock('android-media-player-stop', 'android-audio', 'Stop Playback', 'statement', 'stop %player', [
    field('player', 'Media Player', 'component', 'mediaPlayer1', 'MediaPlayer')
  ], '{{player}}.stop();', undefined, [], [mediaPlayerId]),
  makeBlock('android-media-player-is-playing', 'android-audio', 'Is Media Player Playing', 'value', 'is %player playing', [
    field('player', 'Media Player', 'component', 'mediaPlayer1', 'MediaPlayer')
  ], '{{player}}.isPlaying()', 'boolean', [], [mediaPlayerId])
]

export const androidExtraComponents: ComponentDefinition[] = [
  {
    id: intentId, name: 'Intent', componentId: 90001, icon: 'send', variableTypeName: 'Intent',
    typeName: 'Intent', buildClass: 'android.content.Intent', typeClass: 'android.content.Intent',
    description: 'Build Android intents, pass extras, open links and launch Activities.',
    documentUrl: 'https://developer.android.com/reference/android/content/Intent',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['android.content.Intent'], dependencies: [],
    variableDeclaration: 'private Intent {{instanceName}};',
    initializationTemplate: '{{instanceName}} = new Intent();',
    cleanupTemplate: '',
    blockIds: ['android-intent-set-action', 'android-intent-set-data', 'android-intent-put-extra', 'android-intent-start'],
    eventDefinitionIds: [], builtIn: true
  },
  {
    id: preferencesId, name: 'SharedPreferences', componentId: 90002, icon: 'database', variableTypeName: 'SharedPreferences',
    typeName: 'SharedPreferences', buildClass: 'android.content.SharedPreferences', typeClass: 'android.content.SharedPreferences',
    description: 'Persist small key/value settings locally on the device.',
    documentUrl: 'https://developer.android.com/training/data-storage/shared-preferences',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['android.content.SharedPreferences'], dependencies: [],
    variableDeclaration: 'private SharedPreferences {{instanceName}};',
    initializationTemplate: '{{instanceName}} = getSharedPreferences("lobbydroid_preferences", MODE_PRIVATE);',
    cleanupTemplate: '',
    blockIds: ['android-preferences-put-string', 'android-preferences-get-string', 'android-preferences-put-boolean', 'android-preferences-get-boolean'],
    eventDefinitionIds: [], builtIn: true
  },
  {
    id: calendarId, name: 'Calendar', componentId: 90003, icon: 'calendar', variableTypeName: 'Calendar',
    typeName: 'Calendar', buildClass: 'java.util.Calendar', typeClass: 'java.util.Calendar',
    description: 'Read the current date and time using java.util.Calendar.',
    documentUrl: 'https://developer.android.com/reference/java/util/Calendar',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['java.util.Calendar'], dependencies: [],
    variableDeclaration: 'private Calendar {{instanceName}};',
    initializationTemplate: '{{instanceName}} = Calendar.getInstance();',
    cleanupTemplate: '',
    blockIds: ['android-calendar-year', 'android-calendar-month', 'android-calendar-day'],
    eventDefinitionIds: [], builtIn: true
  },
  {
    id: timerId, name: 'Timer', componentId: 90004, icon: 'timer', variableTypeName: 'Timer',
    typeName: 'Timer', buildClass: 'java.util.Timer', typeClass: 'java.util.Timer',
    description: 'A Java timer object. Schedule a TimerTask in a custom Java block.',
    documentUrl: 'https://developer.android.com/reference/java/util/Timer',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['java.util.Timer'], dependencies: [],
    variableDeclaration: 'private Timer {{instanceName}};',
    initializationTemplate: '{{instanceName}} = new Timer();',
    cleanupTemplate: '{{instanceName}}.cancel();',
    blockIds: ['android-timer-cancel'],
    eventDefinitionIds: [], builtIn: true
  },
  {
    id: vibratorId, name: 'Vibrator', componentId: 90005, icon: 'vibrate', variableTypeName: 'Vibrator',
    typeName: 'Vibrator', buildClass: 'android.os.Vibrator', typeClass: 'android.os.Vibrator',
    description: 'Use the Android vibration service. Requires the VIBRATE permission.',
    documentUrl: 'https://developer.android.com/reference/android/os/Vibrator',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['android.os.Vibrator'], dependencies: [],
    variableDeclaration: 'private Vibrator {{instanceName}};',
    initializationTemplate: '{{instanceName}} = (Vibrator) getSystemService(VIBRATOR_SERVICE);',
    cleanupTemplate: '',
    blockIds: ['android-vibrator-pulse'],
    eventDefinitionIds: [], builtIn: true,
    permissions: ['android.permission.VIBRATE']
  },
  {
    id: speechId, name: 'TextToSpeech', componentId: 90006, icon: 'volume-2', variableTypeName: 'TextToSpeech',
    typeName: 'TextToSpeech', buildClass: 'android.speech.tts.TextToSpeech', typeClass: 'android.speech.tts.TextToSpeech',
    description: 'Speak text using the Android TextToSpeech service.',
    documentUrl: 'https://developer.android.com/reference/android/speech/tts/TextToSpeech',
    additionalVariables: '', defineAdditionalVariables: '',
    imports: ['android.speech.tts.TextToSpeech', 'java.util.Locale'], dependencies: [],
    variableDeclaration: 'private TextToSpeech {{instanceName}};',
    initializationTemplate: '{{instanceName}} = new TextToSpeech(this, new TextToSpeech.OnInitListener() {\n    @Override\n    public void onInit(int status) {\n        if (status == TextToSpeech.SUCCESS) {\n            {{instanceName}}.setLanguage(Locale.getDefault());\n        }\n    }\n});',
    cleanupTemplate: '{{instanceName}}.shutdown();',
    blockIds: ['android-speech-speak'],
    eventDefinitionIds: [], builtIn: true
  },
  {
    id: clipboardId, name: 'ClipboardManager', componentId: 90007, icon: 'clipboard', variableTypeName: 'ClipboardManager',
    typeName: 'ClipboardManager', buildClass: 'android.content.ClipboardManager', typeClass: 'android.content.ClipboardManager',
    description: 'Read and write plain text in the Android clipboard.',
    documentUrl: 'https://developer.android.com/reference/android/content/ClipboardManager',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['android.content.ClipboardManager'], dependencies: [],
    variableDeclaration: 'private ClipboardManager {{instanceName}};',
    initializationTemplate: '{{instanceName}} = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);',
    cleanupTemplate: '',
    blockIds: ['android-clipboard-set-text', 'android-clipboard-get-text'], eventDefinitionIds: [], builtIn: true
  },
  {
    id: handlerId, name: 'Handler', componentId: 90008, icon: 'clock', variableTypeName: 'Handler',
    typeName: 'Handler', buildClass: 'android.os.Handler', typeClass: 'android.os.Handler',
    description: 'Schedule work on the main thread and cancel pending callbacks.',
    documentUrl: 'https://developer.android.com/reference/android/os/Handler',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['android.os.Handler', 'android.os.Looper'], dependencies: [],
    variableDeclaration: 'private Handler {{instanceName}};',
    initializationTemplate: '{{instanceName}} = new Handler(Looper.getMainLooper());',
    cleanupTemplate: '{{instanceName}}.removeCallbacksAndMessages(null);',
    blockIds: ['android-handler-post-delayed', 'android-handler-remove-all'], eventDefinitionIds: [], builtIn: true
  },
  {
    id: mediaPlayerId, name: 'MediaPlayer', componentId: 90009, icon: 'music', variableTypeName: 'MediaPlayer',
    typeName: 'MediaPlayer', buildClass: 'android.media.MediaPlayer', typeClass: 'android.media.MediaPlayer',
    description: 'Play audio from a local file or URL. Set the source and prepare before starting playback.',
    documentUrl: 'https://developer.android.com/reference/android/media/MediaPlayer',
    additionalVariables: '', defineAdditionalVariables: '', imports: ['android.media.MediaPlayer'], dependencies: [],
    variableDeclaration: 'private MediaPlayer {{instanceName}};',
    initializationTemplate: '{{instanceName}} = new MediaPlayer();',
    cleanupTemplate: '{{instanceName}}.release();',
    blockIds: ['android-media-player-set-source', 'android-media-player-prepare', 'android-media-player-start', 'android-media-player-pause', 'android-media-player-stop', 'android-media-player-is-playing'], eventDefinitionIds: [], builtIn: true
  }
]

export const androidExtraEventGroups: EventGroupDefinition[] = [
  {
    id: 'android-events-widget',
    name: 'Android View Events',
    description: 'Events exposed by Android View and widget listener interfaces.',
    ownerKind: 'widget' as EventOwnerKind,
    ownerType: 'View',
    eventDefinitionIds: [],
    builtIn: true
  }
]

const event = (
  id: string,
  name: string,
  description: string,
  spec: string,
  codeTemplate: string,
  parameters: EventParameterDefinition[] = [],
  imports: string[] = [],
  dependencies: string[] = [],
  supportedComponentKinds: string[] = []
): EventDefinition => ({
  id,
  groupId: 'android-events-widget',
  name,
  description,
  icon: 'mouse-pointer-click',
  ownerType: 'View',
  parameters,
  spec,
  codeTemplate,
  imports,
  dependencies,
  supportedComponentKinds,
  builtIn: true
})

export const androidExtraEvents: EventDefinition[] = [
  event('android-view-on-click', 'onClick', 'Called when the view is clicked.', '### on click', '((android.view.View) {{owner}}).setOnClickListener(new android.view.View.OnClickListener() {\n    @Override\n    public void onClick(android.view.View v) {\n%s\n    }\n});', [{ id: 'view', name: 'view', dataType: 'view' }]),
  event('android-view-on-long-click', 'onLongClick', 'Called when the view is long-pressed.', '### on long click', '((android.view.View) {{owner}}).setOnLongClickListener(new android.view.View.OnLongClickListener() {\n    @Override\n    public boolean onLongClick(android.view.View v) {\n%s\n        return true;\n    }\n});', [{ id: 'view', name: 'view', dataType: 'view' }]),
  event('android-view-on-touch', 'onTouch', 'Called for touch actions such as down, move and up.', '### on touch', '((android.view.View) {{owner}}).setOnTouchListener(new android.view.View.OnTouchListener() {\n    @Override\n    public boolean onTouch(android.view.View v, android.view.MotionEvent event) {\n%s\n        return false;\n    }\n});', [{ id: 'view', name: 'view', dataType: 'view' }, { id: 'motionEvent', name: 'event', dataType: 'component' }]),
  event('android-view-on-focus-change', 'onFocusChange', 'Called when the view gains or loses focus.', '### on focus changed', '((android.view.View) {{owner}}).setOnFocusChangeListener(new android.view.View.OnFocusChangeListener() {\n    @Override\n    public void onFocusChange(android.view.View v, boolean hasFocus) {\n%s\n    }\n});', [{ id: 'view', name: 'view', dataType: 'view' }, { id: 'hasFocus', name: 'hasFocus', dataType: 'boolean' }]),
  event('android-view-on-key', 'onKey', 'Called when a key event is dispatched to a focused view.', '### on key', '((android.view.View) {{owner}}).setOnKeyListener(new android.view.View.OnKeyListener() {\n    @Override\n    public boolean onKey(android.view.View v, int keyCode, android.view.KeyEvent event) {\n%s\n        return false;\n    }\n});', [{ id: 'view', name: 'view', dataType: 'view' }, { id: 'keyCode', name: 'keyCode', dataType: 'number' }, { id: 'keyEvent', name: 'event', dataType: 'component' }]),
  event('android-view-on-hover', 'onHover', 'Called when a pointer hovers over or leaves a view.', '### on hover', '((android.view.View) {{owner}}).setOnHoverListener(new android.view.View.OnHoverListener() {\n    @Override\n    public boolean onHover(android.view.View v, android.view.MotionEvent event) {\n%s\n        return false;\n    }\n});', [{ id: 'view', name: 'view', dataType: 'view' }, { id: 'motionEvent', name: 'event', dataType: 'component' }]),
  event('android-view-on-scroll-change', 'onScrollChange', 'Called when a view scroll position changes (API 23+).', '### on scroll changed', '((android.view.View) {{owner}}).setOnScrollChangeListener(new android.view.View.OnScrollChangeListener() {\n    @Override\n    public void onScrollChange(android.view.View v, int scrollX, int scrollY, int oldScrollX, int oldScrollY) {\n%s\n    }\n});', [{ id: 'view', name: 'view', dataType: 'view' }, { id: 'scrollX', name: 'scrollX', dataType: 'number' }, { id: 'scrollY', name: 'scrollY', dataType: 'number' }]),
  event('android-view-on-text-changed', 'onTextChanged', 'Called as the text inside an EditText changes.', '### on text changed', '((android.widget.TextView) {{owner}}).addTextChangedListener(new android.text.TextWatcher() {\n    @Override\n    public void beforeTextChanged(CharSequence s, int start, int count, int after) { }\n    @Override\n    public void onTextChanged(CharSequence s, int start, int before, int count) {\n%s\n    }\n    @Override\n    public void afterTextChanged(android.text.Editable editable) { }\n});', [{ id: 'text', name: 'text', dataType: 'string' }, { id: 'start', name: 'start', dataType: 'number' }, { id: 'before', name: 'before', dataType: 'number' }, { id: 'count', name: 'count', dataType: 'number' }], [], [], ['input', 'autoComplete']),
  event('android-view-on-checked-change', 'onCheckedChanged', 'Called when a CheckBox, Switch or RadioButton changes state.', '### on checked changed', '((android.widget.CompoundButton) {{owner}}).setOnCheckedChangeListener(new android.widget.CompoundButton.OnCheckedChangeListener() {\n    @Override\n    public void onCheckedChanged(android.widget.CompoundButton buttonView, boolean isChecked) {\n%s\n    }\n});', [{ id: 'button', name: 'buttonView', dataType: 'view' }, { id: 'isChecked', name: 'isChecked', dataType: 'boolean' }], [], [], ['switch', 'checkbox', 'radio']),
  event('android-adapter-on-item-selected', 'onItemSelected', 'Called when an item is selected in Spinner, ListView or GridView.', '### on item selected', '((android.widget.AdapterView<?>) {{owner}}).setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {\n    @Override\n    public void onItemSelected(android.widget.AdapterView<?> parent, android.view.View view, int position, long id) {\n%s\n    }\n    @Override\n    public void onNothingSelected(android.widget.AdapterView<?> parent) { }\n});', [{ id: 'position', name: 'position', dataType: 'number' }, { id: 'id', name: 'id', dataType: 'number' }], [], [], ['spinner', 'listView', 'gridView']),
  event('android-adapter-on-item-click', 'onItemClick', 'Called when an item row is clicked in ListView, GridView or AutoCompleteTextView.', '### on item click', '((android.widget.AdapterView<?>) {{owner}}).setOnItemClickListener(new android.widget.AdapterView.OnItemClickListener() {\n    @Override\n    public void onItemClick(android.widget.AdapterView<?> parent, android.view.View view, int position, long id) {\n%s\n    }\n});', [{ id: 'position', name: 'position', dataType: 'number' }, { id: 'id', name: 'id', dataType: 'number' }], [], [], ['listView', 'gridView', 'autoComplete']),
  event('android-seekbar-on-progress', 'onProgressChanged', 'Called when a SeekBar progress value changes.', '### on progress changed', '((android.widget.SeekBar) {{owner}}).setOnSeekBarChangeListener(new android.widget.SeekBar.OnSeekBarChangeListener() {\n    @Override\n    public void onProgressChanged(android.widget.SeekBar seekBar, int progress, boolean fromUser) {\n%s\n    }\n    @Override\n    public void onStartTrackingTouch(android.widget.SeekBar seekBar) { }\n    @Override\n    public void onStopTrackingTouch(android.widget.SeekBar seekBar) { }\n});', [{ id: 'progress', name: 'progress', dataType: 'number' }, { id: 'fromUser', name: 'fromUser', dataType: 'boolean' }], [], [], ['seekbar']),
  event('android-rating-on-change', 'onRatingChanged', 'Called when a RatingBar rating changes.', '### on rating changed', '((android.widget.RatingBar) {{owner}}).setOnRatingBarChangeListener(new android.widget.RatingBar.OnRatingBarChangeListener() {\n    @Override\n    public void onRatingChanged(android.widget.RatingBar ratingBar, float rating, boolean fromUser) {\n%s\n    }\n});', [{ id: 'rating', name: 'rating', dataType: 'number' }, { id: 'fromUser', name: 'fromUser', dataType: 'boolean' }], [], [], ['rating']),
  event('android-calendar-on-date-change', 'onDateChanged', 'Called when the selected date changes in CalendarView.', '### on date changed', '((android.widget.CalendarView) {{owner}}).setOnDateChangeListener(new android.widget.CalendarView.OnDateChangeListener() {\n    @Override\n    public void onSelectedDayChange(android.widget.CalendarView view, int year, int month, int dayOfMonth) {\n%s\n    }\n});', [{ id: 'year', name: 'year', dataType: 'number' }, { id: 'month', name: 'month', dataType: 'number' }, { id: 'dayOfMonth', name: 'dayOfMonth', dataType: 'number' }], [], [], ['calendar']),
  event('android-date-picker-on-date-change', 'onDatePickerChanged', 'Called when the selected date changes in DatePicker.', '### on date picker changed', '((android.widget.DatePicker) {{owner}}).init(((android.widget.DatePicker) {{owner}}).getYear(), ((android.widget.DatePicker) {{owner}}).getMonth(), ((android.widget.DatePicker) {{owner}}).getDayOfMonth(), new android.widget.DatePicker.OnDateChangedListener() {\n    @Override\n    public void onDateChanged(android.widget.DatePicker view, int year, int monthOfYear, int dayOfMonth) {\n%s\n    }\n});', [{ id: 'year', name: 'year', dataType: 'number' }, { id: 'month', name: 'month', dataType: 'number' }, { id: 'dayOfMonth', name: 'dayOfMonth', dataType: 'number' }], [], [], ['datePicker']),
  event('android-timepicker-on-time-change', 'onTimeChanged', 'Called when the selected time changes in TimePicker.', '### on time changed', '((android.widget.TimePicker) {{owner}}).setOnTimeChangedListener(new android.widget.TimePicker.OnTimeChangedListener() {\n    @Override\n    public void onTimeChanged(android.widget.TimePicker view, int hourOfDay, int minute) {\n%s\n    }\n});', [{ id: 'hourOfDay', name: 'hourOfDay', dataType: 'number' }, { id: 'minute', name: 'minute', dataType: 'number' }], [], [], ['timePicker']),
  event('android-swipe-refresh-on-refresh', 'onRefresh', 'Called when the user performs a swipe-to-refresh gesture.', '### on refresh', '((androidx.swiperefreshlayout.widget.SwipeRefreshLayout) {{owner}}).setOnRefreshListener(new androidx.swiperefreshlayout.widget.SwipeRefreshLayout.OnRefreshListener() {\n    @Override\n    public void onRefresh() {\n%s\n        ((androidx.swiperefreshlayout.widget.SwipeRefreshLayout) {{owner}}).setRefreshing(false);\n    }\n});', [], [], ['androidx.swiperefreshlayout:swiperefreshlayout:1.2.0'], ['swipeRefresh']),
  event('android-tablayout-on-selected', 'onTabSelected', 'Called when a Material TabLayout tab becomes selected.', '### on tab selected', '((com.google.android.material.tabs.TabLayout) {{owner}}).addOnTabSelectedListener(new com.google.android.material.tabs.TabLayout.OnTabSelectedListener() {\n    @Override\n    public void onTabSelected(com.google.android.material.tabs.TabLayout.Tab tab) {\n%s\n    }\n    @Override\n    public void onTabUnselected(com.google.android.material.tabs.TabLayout.Tab tab) { }\n    @Override\n    public void onTabReselected(com.google.android.material.tabs.TabLayout.Tab tab) { }\n});', [{ id: 'position', name: 'position', dataType: 'number' }], [], ['com.google.android.material:material:1.14.0'], ['tabLayout'])
]
