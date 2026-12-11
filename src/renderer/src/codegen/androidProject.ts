import { applyCodeTemplate, compileBlockWorkspace, compileEventTemplate, resolveComponentRequirements, type BlockValueType, type ProgrammingProjectModel } from '../logic/programmingModel'
export interface AndroidScreenComponent {
  id: string
  kind: string
  text: string
  hint?: string
  fontSize?: number
  textColor?: string
  background?: string
  align?: 'left' | 'center' | 'right'
  width?: string
  height?: string
  androidId?: string
  padding?: { top: number; right: number; bottom: number; left: number }
  margin?: { top: number; right: number; bottom: number; left: number }
  weight?: number
  visibility?: 'visible' | 'invisible' | 'gone'
  enabled?: boolean
  alpha?: number
  elevation?: number
  rotation?: number
  cornerRadius?: number
  parentId?: string | null
  onClickAction?: 'none' | 'navigate' | 'message'
  targetScreenId?: string
  clickMessage?: string
  options?: string[]
  progress?: number
}

export interface AndroidScreenEvent {
  id: string
  componentId: string
  trigger?: string
  nodes: Array<{
    id: string
    type: string
    message?: string
    targetScreenId?: string
    variableName?: string
    value?: string
    conditionVariable?: string
    conditionOperator?: string
    conditionValue?: string
    targetComponentId?: string
  }>
  edges: Array<{ id: string; from: string; to: string; port: 'next' | 'true' | 'false' }>
}

export interface AndroidCustomEventDefinition {
  id: string
  name: string
  description?: string
  baseTrigger: string
}

export interface AndroidProjectModel {
  name: string
  packageName: string
  screens: Array<{
    id: string
    name: string
    components: AndroidScreenComponent[]
    events?: AndroidScreenEvent[]
  }>
  variables?: Record<string, string>
  customEvents?: AndroidCustomEventDefinition[]
  programming?: ProgrammingProjectModel
}

export interface GeneratedAndroidFile {
  path: string
  content: string
}

const ANDROID_GRADLE_PLUGIN = '8.13.2'
const GRADLE_VERSION = '8.13'
const COMPILE_SDK = 36
const TARGET_SDK = 36
const MIN_SDK = 23

const xmlEscape = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

const javaString = (value: string): string =>
  '"' + value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t') + '"'

const safeResourceName = (value: string): string => {
  const result = value.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '')
  return /^[a-z]/.test(result) ? result : 'item_' + (result || 'view')
}

const safeClassName = (value: string): string => {
  const words = value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^a-zA-Z0-9]+/).filter(Boolean)
  const result = words.map((word) => word[0].toUpperCase() + word.slice(1)).join('')
  return /^[A-Z]/.test(result) ? result : 'Screen' + result
}

const safePackageName = (value: string): string => {
  const parts = value.split('.').map((part) => part.toLowerCase().replace(/[^a-z0-9_]/g, '_'))
  const valid = parts.map((part) => /^[a-z_]/.test(part) ? part : 'app_' + part).filter(Boolean)
  return valid.length >= 2 ? valid.join('.') : 'com.lobbydroid.generatedapp'
}

const validColor = (value: string | undefined, fallback: string): string => {
  if (!value) return fallback
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value) ? value : fallback
}

const xmlDimension = (value: string | undefined, fallback: 'match_parent' | 'wrap_content' = 'wrap_content'): string => {
  if (!value) return fallback
  if (value === 'fit' || value === 'wrap_content') return 'wrap_content'
  if (value === '100%' || value === 'match_parent') return 'match_parent'
  if (/^\d+(?:\.\d+)?$/.test(value)) return value + 'dp'
  if (/^\d+(?:\.\d+)?dp$/.test(value)) return value
  return fallback
}

const insetXmlAttributes = (name: 'padding' | 'layout_margin', insets?: { top: number; right: number; bottom: number; left: number }): string => {
  const sides = { top: insets?.top ?? 0, right: insets?.right ?? 0, bottom: insets?.bottom ?? 0, left: insets?.left ?? 0 }
  const values = Object.values(sides)
  if (values.every((value) => value === values[0])) return values[0] > 0 ? `\n        android:${name}="${values[0]}dp"` : ''
  return (['top', 'right', 'bottom', 'left'] as const)
    .filter((side) => sides[side] > 0)
    .map((side) => `\n        android:${name}${side[0].toUpperCase()}${side.slice(1)}="${sides[side]}dp"`)
    .join('')
}

const layoutExtraAttributes = (component: AndroidScreenComponent): string => {
  const margins = insetXmlAttributes('layout_margin', component.margin)
  const weight = (component.weight ?? 0) > 0 ? `\n        android:layout_weight="${component.weight}"` : ''
  return margins + weight
}

const viewExtraAttributes = (component: AndroidScreenComponent): string => {
  const padding = insetXmlAttributes('padding', component.padding)
  const visibility = component.visibility && component.visibility !== 'visible' ? `\n        android:visibility="${component.visibility}"` : ''
  const enabled = component.enabled === false ? '\n        android:enabled="false"' : ''
  const alpha = component.alpha !== undefined && component.alpha !== 1 ? `\n        android:alpha="${Math.max(0, Math.min(1, component.alpha))}"` : ''
  const elevation = (component.elevation ?? 0) > 0 ? `\n        android:elevation="${component.elevation}dp"` : ''
  const rotation = (component.rotation ?? 0) !== 0 ? `\n        android:rotation="${component.rotation}"` : ''
  return padding + visibility + enabled + alpha + elevation + rotation
}

const makeComponentIds = (components: AndroidScreenComponent[]): Map<string, string> => {
  const used = new Set<string>()
  const ids = new Map<string, string>()
  for (const component of components) {
    const base = safeResourceName(component.androidId || component.id)
    let candidate = base
    let suffix = 2
    while (used.has(candidate)) candidate = base + '_' + suffix++
    used.add(candidate)
    ids.set(component.id, candidate)
  }
  return ids
}

const buildLayoutXml = (screen: AndroidProjectModel['screens'][number]): string => {
  const components = Array.isArray(screen.components) ? screen.components : []
  const ids = makeComponentIds(components)
  const byParent = new Map<string | null, AndroidScreenComponent[]>()
  const knownIds = new Set(components.map((item) => item.id))

  for (const component of components) {
    const parentId = component.parentId && knownIds.has(component.parentId) ? component.parentId : null
    byParent.set(parentId, [...(byParent.get(parentId) ?? []), component])
  }

  const render = (component: AndroidScreenComponent, stack: Set<string>): string => {
    if (stack.has(component.id)) return ''
    const nextStack = new Set(stack).add(component.id)
    const id = ids.get(component.id) ?? safeResourceName(component.androidId || component.id)
    const defaultHeight = component.kind === 'image' ? '120dp' : component.kind === 'spacer' ? '24dp' : 'wrap_content'
    const width = xmlDimension(component.width, 'match_parent')
    const height = xmlDimension(component.height ?? defaultHeight)
    const layoutExtra = layoutExtraAttributes(component)
    const viewExtra = viewExtraAttributes(component)
    const text = xmlEscape(component.text ?? '')
    const textColor = validColor(component.textColor, '#29233C')
    const background = validColor(component.background, '#FFFFFF')
    const hasBackground = Boolean(component.background && component.background !== 'transparent')
    const backgroundAttr = hasBackground
      ? component.cornerRadius && component.cornerRadius > 0 ? ` android:background="@drawable/bg_${id}"` : ` android:background="${background}"`
      : ''
    const backgroundTintAttr = !component.cornerRadius && hasBackground ? ` android:backgroundTint="${background}"` : ''
    const sizeAttrs = `android:layout_width="${width}"\n        android:layout_height="${height}"${layoutExtra}`

    if (['container', 'row', 'column', 'radioGroup'].includes(component.kind)) {
      const orientation = component.kind === 'row' ? 'horizontal' : 'vertical'
      const children = (byParent.get(component.id) ?? []).map((child) => render(child, nextStack)).join('\n')
      const tag = component.kind === 'radioGroup' ? 'RadioGroup' : 'LinearLayout'
      return `    <${tag}\n        android:id="@+id/${id}"\n        ${sizeAttrs}\n        android:orientation="${orientation}"${viewExtra}${backgroundAttr}>\n${children}\n    </${tag}>`
    }

    if (['scrollView', 'horizontalScroll', 'swipeRefresh'].includes(component.kind)) {
      const children = (byParent.get(component.id) ?? []).map((child) => render(child, nextStack)).join('\n')
      const tag = component.kind === 'scrollView' ? 'ScrollView'
        : component.kind === 'horizontalScroll' ? 'HorizontalScrollView'
          : 'androidx.swiperefreshlayout.widget.SwipeRefreshLayout'
      const orientation = component.kind === 'horizontalScroll' ? 'horizontal' : 'vertical'
      return `    <${tag}\n        android:id="@+id/${id}"\n        ${sizeAttrs}${viewExtra}${backgroundAttr}>\n        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="${orientation}">\n${children}\n        </LinearLayout>\n    </${tag}>`
    }

    if (component.kind === 'frame' || component.kind === 'materialCard') {
      const children = (byParent.get(component.id) ?? []).map((child) => render(child, nextStack)).join('\n')
      const tag = component.kind === 'frame' ? 'FrameLayout' : 'com.google.android.material.card.MaterialCardView'
      return `    <${tag} android:id="@+id/${id}" ${sizeAttrs}${viewExtra}${backgroundAttr}>\n        <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">\n${children}\n        </LinearLayout>\n    </${tag}>`
    }

    if (component.kind === 'materialButton') {
      return `    <com.google.android.material.button.MaterialButton
        android:id="@+id/${id}"
        ${sizeAttrs}
        android:text="${text}"
        android:textColor="${textColor}"${backgroundTintAttr}${viewExtra} />`
    }

    if (component.kind === 'datePicker') return `    <DatePicker android:id="@+id/${id}" ${sizeAttrs} android:calendarViewShown="false"${viewExtra} />`
    if (component.kind === 'timePicker') return `    <TimePicker android:id="@+id/${id}" ${sizeAttrs} android:timePickerMode="spinner"${viewExtra} />`
    if (component.kind === 'calendar') return `    <CalendarView android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`
    if (component.kind === 'rating') return `    <RatingBar android:id="@+id/${id}" ${sizeAttrs} android:numStars="5" android:stepSize="0.5" android:rating="${Math.max(0, Math.min(5, component.progress ?? 3))}"${viewExtra} />`
    if (component.kind === 'autoComplete') return `    <AutoCompleteTextView android:id="@+id/${id}" ${sizeAttrs} android:hint="${xmlEscape(component.hint || 'Start typing...')}" android:textColor="${textColor}"${backgroundAttr}${viewExtra} />`
    if (component.kind === 'webView') return `    <WebView android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`
    if (component.kind === 'videoView') return `    <VideoView android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`
    if (component.kind === 'listView') return `    <ListView android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`
    if (component.kind === 'gridView') return `    <GridView android:id="@+id/${id}" ${sizeAttrs} android:numColumns="2"${viewExtra} />`
    if (component.kind === 'recyclerView') return `    <androidx.recyclerview.widget.RecyclerView android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`
    if (component.kind === 'textClock') return `    <TextClock android:id="@+id/${id}" ${sizeAttrs} android:textSize="${Math.max(8, Math.min(40, component.fontSize ?? 18))}sp" android:textColor="${textColor}"${viewExtra} />`
    if (component.kind === 'tabLayout') return `    <com.google.android.material.tabs.TabLayout android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`

    if (component.kind === 'spacer') {
      return `    <View android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`
    }

    if (component.kind === 'button' || component.kind === 'materialButton') {
      return `    <Button
        android:id="@+id/${id}"
        ${sizeAttrs}
        android:text="${text}"
        android:textColor="${textColor}"
        android:textSize="${Math.max(8, Math.min(32, component.fontSize ?? 14))}sp"${component.cornerRadius && component.cornerRadius > 0 ? backgroundAttr : backgroundTintAttr}${viewExtra} />`
    }

    if (component.kind === 'input') {
      return `    <EditText
        android:id="@+id/${id}"
        ${sizeAttrs}
        android:hint="${xmlEscape(component.hint || 'Enter text...')}"
        android:textColor="${textColor}"
        android:textSize="${Math.max(8, Math.min(32, component.fontSize ?? 14))}sp"${component.cornerRadius && component.cornerRadius > 0 ? backgroundAttr : backgroundTintAttr}${viewExtra} />`
    }

    if (component.kind === 'switch') {
      return `    <Switch
        android:id="@+id/${id}"
        ${sizeAttrs}
        android:text="${text}"
        android:textColor="${textColor}"${viewExtra} />`
    }

    if (component.kind === 'checkbox' || component.kind === 'radio') {
      const widget = component.kind === 'checkbox' ? 'CheckBox' : 'RadioButton'
      return `    <${widget} android:id="@+id/${id}" ${sizeAttrs} android:text="${text}" android:textColor="${textColor}"${viewExtra} />`
    }

    if (component.kind === 'progress') {
      return `    <ProgressBar android:id="@+id/${id}" style="?android:attr/progressBarStyleHorizontal" ${sizeAttrs} android:max="100" android:progress="${Math.max(0, Math.min(100, component.progress ?? 50))}"${viewExtra} />`
    }

    if (component.kind === 'seekbar') {
      return `    <SeekBar android:id="@+id/${id}" ${sizeAttrs} android:max="100" android:progress="${Math.max(0, Math.min(100, component.progress ?? 50))}"${viewExtra} />`
    }

    if (component.kind === 'spinner') {
      return `    <Spinner android:id="@+id/${id}" ${sizeAttrs}${viewExtra} />`
    }

    if (component.kind === 'image') {
      return `    <TextView
        android:id="@+id/${id}"
        ${sizeAttrs}
        android:gravity="center"
        android:text="${text || 'Add image'}"
        android:textColor="${textColor}"${viewExtra}${backgroundAttr} />`
    }

    const gravity = component.align === 'center' ? 'center' : component.align === 'right' ? 'end' : 'start'
    return `    <TextView
        android:id="@+id/${id}"
        ${sizeAttrs}
        android:gravity="${gravity}"
        android:text="${text}"
        android:textColor="${textColor}"
        android:textSize="${Math.max(8, Math.min(40, component.fontSize ?? 14))}sp"${viewExtra}${backgroundAttr} />`
  }

  const roots = (byParent.get(null) ?? []).map((component) => render(component, new Set())).join('\n')
  return `<?xml version="1.0" encoding="utf-8"?>
<ScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:fillViewport="true">
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical">
${roots}
    </LinearLayout>
</ScrollView>
`
}

const activitySource = (
  packageName: string,
  className: string,
  screen: AndroidProjectModel['screens'][number],
  classNamesByScreenId: Map<string, string>,
  customEvents: AndroidCustomEventDefinition[],
  programming?: ProgrammingProjectModel
): string => {
  const components = screen.components ?? []
  const componentIds = makeComponentIds(components)
  const componentBindings: string[] = []
  const eventMethods: string[] = []
  const lifecycleCalls = new Map<string, string[]>()
  const events: AndroidScreenEvent[] = []
  const programState = programming?.activities[screen.id]
  const componentRequirements = resolveComponentRequirements(programState?.componentInstances ?? [], programming?.componentDefinitions ?? [])
  const programImports = new Set<string>(componentRequirements.imports)
  const widgetImports = new Set<string>()
  const widgetKinds = new Set(components.map((item) => item.kind))
  if (widgetKinds.has('autoComplete')) widgetImports.add('android.widget.AutoCompleteTextView')
  if (widgetKinds.has('calendar')) widgetImports.add('android.widget.CalendarView')
  if (widgetKinds.has('datePicker')) widgetImports.add('android.widget.DatePicker')
  if (widgetKinds.has('gridView')) widgetImports.add('android.widget.GridView')
  if (widgetKinds.has('listView')) widgetImports.add('android.widget.ListView')
  if (widgetKinds.has('rating')) widgetImports.add('android.widget.RatingBar')
  if (widgetKinds.has('radioGroup')) widgetImports.add('android.widget.RadioGroup')
  if (widgetKinds.has('textClock')) widgetImports.add('android.widget.TextClock')
  if (widgetKinds.has('timePicker')) widgetImports.add('android.widget.TimePicker')
  if (widgetKinds.has('videoView')) widgetImports.add('android.widget.VideoView')
  if (widgetKinds.has('recyclerView')) {
    widgetImports.add('androidx.recyclerview.widget.RecyclerView')
    widgetImports.add('androidx.recyclerview.widget.LinearLayoutManager')
  }
  if (widgetKinds.has('tabLayout')) widgetImports.add('com.google.android.material.tabs.TabLayout')
  const helperClasses: string[] = []

  const programMethods: string[] = []
  const javaTypeFor = (type: BlockValueType): string => ({
    string: 'String', number: 'double', boolean: 'boolean', component: 'Object',
    view: 'android.view.View', list: 'java.util.List<Object>', map: 'java.util.Map<String, Object>',
    any: 'Object', void: 'void'
  })[type]
  const safeJavaName = (value: string, fallback = 'customBlock') => {
    const result = value.replace(/[^A-Za-z0-9_$]/g, '_')
    return /^[A-Za-z_$]/.test(result) ? result : fallback + result
  }
  const programEventInstances = programState?.eventInstances ?? []
  type ProgramEvent = typeof programEventInstances[number]
  type ProgramEventDefinition = ProgrammingProjectModel['eventDefinitions'][number]
  type ProgramListener = ProgrammingProjectModel['listenerTemplates'][number]
  const consumedListenerEvents = new Set<string>()
  const listenerGroups = new Map<string, {
    listener: ProgramListener
    owner: string
    binding: boolean
    entries: Array<{ instance: ProgramEvent; definition: ProgramEventDefinition }>
  }>()
  for (const instance of programEventInstances) {
    const definition = programming?.eventDefinitions.find((item) => item.id === instance.eventDefinitionId)
    if (!definition) continue
    const group = programming?.eventGroups.find((item) => item.id === definition.groupId)
    const listener = group?.listenerTemplateId
      ? programming?.listenerTemplates.find((item) => item.id === group.listenerTemplateId && item.enabled)
      : undefined
    if (!group || !listener) continue
    let owner = 'this'
    if (group.ownerKind === 'widget') {
      const viewId = componentIds.get(instance.ownerId)
      if (!viewId) continue
      owner = 'findViewById(R.id.' + viewId + ')'
    } else if (group.ownerKind === 'component' || group.ownerKind === 'custom') {
      const componentInstance = programState?.componentInstances.find((item) => item.id === instance.ownerId)
      if (!componentInstance) continue
      owner = componentInstance.instanceName
    }
    const key = group.id + '::' + instance.ownerId
    const binding = /###\s*\.\s*setOn[A-Za-z]*|\.\s*setOn[A-Za-z]*Listener/.test(listener.codeTemplate)
    const existing = listenerGroups.get(key) ?? { listener, owner, binding, entries: [] }
    existing.entries.push({ instance, definition })
    listenerGroups.set(key, existing)
    consumedListenerEvents.add(instance.id)
  }
  for (const grouped of listenerGroups.values()) {
    const callbackBlocks: string[] = []
    for (const entry of grouped.entries) {
      const compiled = compileBlockWorkspace(entry.instance.rootBlockId, programState?.blocks ?? {}, programming?.blockDefinitions ?? [])
      compiled.imports.forEach((item) => programImports.add(item))
      entry.definition.imports.forEach((item) => programImports.add(item))
      callbackBlocks.push(compileEventTemplate(entry.definition, compiled.code, grouped.owner))
    }
    grouped.listener.imports.forEach((item) => programImports.add(item))
    const wrapped = applyCodeTemplate(grouped.listener.codeTemplate, {}, [callbackBlocks.join('\n')]).replaceAll('###', grouped.owner)
    if (grouped.binding) componentBindings.push(...wrapped.split('\n').map((line) => '        ' + line))
    else programMethods.push(wrapped.split('\n').map((line) => '    ' + line).join('\n'))
  }
  for (const instance of programEventInstances) {
    if (consumedListenerEvents.has(instance.id)) continue
    const definition = programming?.eventDefinitions.find((item) => item.id === instance.eventDefinitionId)
    if (!definition) continue
    const group = programming?.eventGroups.find((item) => item.id === definition.groupId)
    const compiled = compileBlockWorkspace(instance.rootBlockId, programState?.blocks ?? {}, programming?.blockDefinitions ?? [])
    compiled.imports.forEach((item) => programImports.add(item))
    definition.imports.forEach((item) => programImports.add(item))
    if (group?.ownerKind === 'activity') {
      const generatedTemplate = compileEventTemplate(definition, compiled.code)
      const trigger = definition.name.trim().toLowerCase()
      const lifecycleTrigger = ['oncreate', 'onstart', 'onrestart', 'onresume', 'onpause', 'onstop', 'ondestroy', 'onbackpressed'].includes(trigger)
      const looksLikeMethod = /(?:@Override|\b(?:private|public|protected)\s+(?:static\s+)?[\w$.<>\[\]]+\s+[A-Za-z_$][\w$]*\s*\()/m.test(generatedTemplate)
      if (trigger === 'oncreate') {
        const openBrace = generatedTemplate.indexOf('{')
        const closeBrace = generatedTemplate.lastIndexOf('}')
        const body = (openBrace >= 0 && closeBrace > openBrace
          ? generatedTemplate.slice(openBrace + 1, closeBrace)
          : generatedTemplate).split('\n').filter((line) => !/^\s*super\.[A-Za-z_$][\w$]*\s*\([^;]*\);?\s*$/.test(line)).join('\n').trim()
        if (body) componentBindings.push(...body.split('\n').map((line) => '        ' + line))
      } else if (looksLikeMethod && !lifecycleTrigger) {
        programMethods.push(generatedTemplate.split('\n').map((line) => '    ' + line).join('\n'))
      } else {
        const openBrace = generatedTemplate.indexOf('{')
        const closeBrace = generatedTemplate.lastIndexOf('}')
        const body = (openBrace >= 0 && closeBrace > openBrace
          ? generatedTemplate.slice(openBrace + 1, closeBrace)
          : generatedTemplate).split('\n').filter((line) => !/^\s*super\.[A-Za-z_$][\w$]*\s*\([^;]*\);?\s*$/.test(line)).join('\n').trim()
        const methodName = 'runStudioEvent_' + safeResourceName(instance.id)
        programMethods.push('    private void ' + methodName + '() {\n' + (body ? body.split('\n').map((line) => '        ' + line).join('\n') : '') + '\n    }')
        if (lifecycleTrigger) {
          const lifecycleNames: Record<string, string> = {
            onstart: 'onStart',
            onrestart: 'onRestart',
            onresume: 'onResume',
            onpause: 'onPause',
            onstop: 'onStop',
            ondestroy: 'onDestroy',
            onbackpressed: 'onBackPressed'
          }
          const lifecycleName = lifecycleNames[trigger] ?? definition.name
          lifecycleCalls.set(lifecycleName, [...(lifecycleCalls.get(lifecycleName) ?? []), methodName])
        }
      }
    } else if (group?.ownerKind === 'widget') {
      const widget = components.find((item) => item.id === instance.ownerId)
      const viewId = componentIds.get(instance.ownerId)
      if (!widget || !viewId) continue
      const owner = 'findViewById(R.id.' + viewId + ')'
      const generated = compileEventTemplate(definition, compiled.code, owner)
      componentBindings.push(...generated.split('\n').map((line) => '        ' + line))
    } else if (group?.ownerKind === 'component') {
      const componentInstance = programState?.componentInstances.find((item) => item.id === instance.ownerId)
      if (!componentInstance) continue
      const generated = compileEventTemplate(definition, compiled.code, componentInstance.instanceName)
      const looksLikeMethod = /(?:@Override|\b(?:private|public|protected)\s+(?:static\s+)?[\w$.<>\[\]]+\s+[A-Za-z_$][\w$]*\s*\()/m.test(generated)
      if (looksLikeMethod) programMethods.push(generated.split('\n').map((line) => '    ' + line).join('\n'))
      else componentBindings.push(...generated.split('\n').map((line) => '        ' + line))
    }
  }
  for (const procedure of programming?.collections ?? []) {
    const compiled = compileBlockWorkspace(procedure.rootBlockId, procedure.blocks, programming?.blockDefinitions ?? [])
    compiled.imports.forEach((item) => programImports.add(item))
    const methodName = safeJavaName(procedure.name)
    const parameters = procedure.parameters.map((parameter) => javaTypeFor(parameter.dataType) + ' ' + safeJavaName(parameter.name, 'arg')).join(', ')
    const returnType = javaTypeFor(procedure.returnType)
    const bodyLines = compiled.code ? compiled.code.split('\n').map((line) => '        ' + line).join('\n') : ''
    let fallbackReturn = ''
    if (procedure.returnType !== 'void' && !/\breturn\s+[^;]+;/.test(compiled.code)) {
      fallbackReturn = procedure.returnType === 'boolean' ? '        return false;'
        : procedure.returnType === 'number' ? '        return 0;'
        : procedure.returnType === 'string' ? '        return "";'
        : '        return null;'
    }
    programMethods.push('    private ' + returnType + ' ' + methodName + '(' + parameters + ') {\n' + bodyLines + (fallbackReturn ? (bodyLines ? '\n' : '') + fallbackReturn : '') + '\n    }')
  }
  if (componentRequirements.cleanup.length > 0) {
    programMethods.push('    private void cleanupProgramComponents() {\n' + componentRequirements.cleanup.map((line) => '        ' + line).join('\n') + '\n    }')
    lifecycleCalls.set('onDestroy', [...(lifecycleCalls.get('onDestroy') ?? []), 'cleanupProgramComponents'])
  }

  for (const component of components) {
    if (component.kind === 'spinner') {
      const viewId = componentIds.get(component.id)
      if (!viewId) continue
      const options = (component.options?.length ? component.options : ['Option 1', 'Option 2', 'Option 3'])
        .map(javaString).join(', ')
      componentBindings.push(
        '        String[] options_' + viewId + ' = new String[] {' + options + '};',
        '        Spinner spinner_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        ArrayAdapter<String> adapter_' + viewId + ' = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, options_' + viewId + ');',
        '        adapter_' + viewId + '.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);',
        '        spinner_' + viewId + '.setAdapter(adapter_' + viewId + ');',
        ''
      )
    }
  }
  for (const component of components) {
    const viewId = componentIds.get(component.id)
    if (!viewId) continue
    const options = (component.options?.length ? component.options : ['Option 1', 'Option 2', 'Option 3']).map(javaString).join(', ')
    if (component.kind === 'autoComplete' || component.kind === 'listView' || component.kind === 'gridView') {
      const local = 'items_' + viewId
      componentBindings.push(
        '        String[] ' + local + ' = new String[] {' + options + '};',
        '        ArrayAdapter<String> adapter_' + viewId + ' = new ArrayAdapter<>(this, android.R.layout.simple_list_item_1, ' + local + ');',
        '        ' + (component.kind === 'autoComplete' ? 'AutoCompleteTextView' : component.kind === 'listView' ? 'ListView' : 'GridView') + ' view_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        view_' + viewId + '.setAdapter(adapter_' + viewId + ');',
        ''
      )
    } else if (component.kind === 'recyclerView') {
      componentBindings.push(
        '        RecyclerView recycler_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        recycler_' + viewId + '.setLayoutManager(new LinearLayoutManager(this));',
        '        recycler_' + viewId + '.setAdapter(new LobbyStringAdapter(new String[] {' + options + '}));',
        ''
      )
    } else if (component.kind === 'tabLayout') {
      componentBindings.push(
        '        TabLayout tabs_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        String[] tabTitles_' + viewId + ' = new String[] {' + options + '};',
        '        for (String tabTitle : tabTitles_' + viewId + ') tabs_' + viewId + '.addTab(tabs_' + viewId + '.newTab().setText(tabTitle));',
        ''
      )
    } else if (component.kind === 'webView' && /^https?:\/\//i.test(component.text.trim())) {
      componentBindings.push(
        '        android.webkit.WebView web_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        web_' + viewId + '.getSettings().setJavaScriptEnabled(true);',
        '        web_' + viewId + '.loadUrl(' + javaString(component.text.trim()) + ');',
        ''
      )
    } else if (component.kind === 'videoView' && /^https?:\/\//i.test(component.text.trim())) {
      componentBindings.push(
        '        VideoView video_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        video_' + viewId + '.setVideoURI(android.net.Uri.parse(' + javaString(component.text.trim()) + '));',
        '        video_' + viewId + '.start();',
        ''
      )
    }
  }
  if (widgetKinds.has('recyclerView')) {
    helperClasses.push(
      '    private static class LobbyStringAdapter extends RecyclerView.Adapter<LobbyStringAdapter.Holder> {',
      '        private final String[] items;',
      '        LobbyStringAdapter(String[] items) { this.items = items; }',
      '        @Override public Holder onCreateViewHolder(android.view.ViewGroup parent, int viewType) {',
      '            TextView text = new TextView(parent.getContext());',
      '            text.setPadding(24, 16, 24, 16);',
      '            return new Holder(text);',
      '        }',
      '        @Override public void onBindViewHolder(Holder holder, int position) { ((TextView) holder.itemView).setText(items[position]); }',
      '        @Override public int getItemCount() { return items.length; }',
      '        static class Holder extends RecyclerView.ViewHolder { Holder(View itemView) { super(itemView); } }',
      '    }'
    )
  }

  for (const event of events) {
    const customDefinition = event.trigger?.startsWith('custom:')
      ? customEvents.find((definition) => 'custom:' + definition.id === event.trigger)
      : undefined
    const trigger = customDefinition?.baseTrigger ?? event.trigger ?? 'onClick'
    const methodName = 'runEvent_' + safeResourceName(event.id)
    eventMethods.push(buildReadableEventMethod(event, methodName, classNamesByScreenId, className, componentIds))

    if (!event.componentId) {
      lifecycleCalls.set(trigger, [...(lifecycleCalls.get(trigger) ?? []), methodName])
      continue
    }

    const component = components.find((item) => item.id === event.componentId)
    const viewId = componentIds.get(event.componentId)
    if (!component || !viewId) continue

    if (trigger === 'onClick') {
      const local = (component.kind === 'button' || component.kind === 'materialButton' ? 'myButton_' : 'myView_') + safeResourceName(event.id)
      const viewType = component.kind === 'button' || component.kind === 'materialButton' ? 'Button' : 'View'
      componentBindings.push(
        '        // 1. Find the view after setContentView',
        '        ' + viewType + ' ' + local + ' = findViewById(R.id.' + viewId + ');',
        '',
        '        // 2. Add the OnClickListener',
        '        ' + local + '.setOnClickListener(new View.OnClickListener() {',
        '            @Override',
        '            public void onClick(View v) {',
        '                ' + methodName + '();',
        '            }',
        '        });',
        ''
      )
    } else if (trigger === 'onLongClick') {
      const local = 'long_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        View ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnLongClickListener(new View.OnLongClickListener() {',
        '            @Override',
        '            public boolean onLongClick(View v) {',
        '                ' + methodName + '();',
        '                return true;',
        '            }',
        '        });',
        ''
      )
    } else if (trigger === 'onTextChanged' && component.kind === 'autoComplete') {
      const local = 'autoText_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        AutoCompleteTextView ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.addTextChangedListener(new TextWatcher() {',
        '            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) { }',
        '            @Override public void onTextChanged(CharSequence s, int start, int before, int count) { ' + methodName + '(); }',
        '            @Override public void afterTextChanged(Editable editable) { }',
        '        });',
        ''
      )
    } else if (trigger === 'onItemClick' && ['listView', 'gridView', 'autoComplete'].includes(component.kind)) {
      const local = 'items_' + viewId + '_' + safeResourceName(event.id)
      const viewType = component.kind === 'listView' ? 'ListView' : component.kind === 'gridView' ? 'GridView' : 'AutoCompleteTextView'
      componentBindings.push(
        '        ' + viewType + ' ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnItemClickListener(new AdapterView.OnItemClickListener() {',
        '            @Override public void onItemClick(AdapterView<?> parent, View view, int position, long id) {',
        '                ' + methodName + '();',
        '            }',
        '        });',
        ''
      )
    } else if (trigger === 'onItemSelected' && ['spinner', 'listView', 'gridView'].includes(component.kind)) {
      const local = 'selected_' + viewId + '_' + safeResourceName(event.id)
      const viewType = component.kind === 'spinner' ? 'Spinner' : component.kind === 'listView' ? 'ListView' : 'GridView'
      componentBindings.push(
        '        ' + viewType + ' ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {',
        '            @Override public void onItemSelected(AdapterView<?> parent, View view, int position, long id) { ' + methodName + '(); }',
        '            @Override public void onNothingSelected(AdapterView<?> parent) { }',
        '        });',
        ''
      )
    } else if (trigger === 'onProgressChanged' && component.kind === 'seekbar') {
      const local = 'seek_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        SeekBar ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {',
        '            @Override public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) { if (fromUser) ' + methodName + '(); }',
        '            @Override public void onStartTrackingTouch(SeekBar seekBar) { }',
        '            @Override public void onStopTrackingTouch(SeekBar seekBar) { }',
        '        });',
        ''
      )
    } else if (trigger === 'onRatingChanged' && component.kind === 'rating') {
      const local = 'rating_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        RatingBar ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnRatingBarChangeListener(new RatingBar.OnRatingBarChangeListener() {',
        '            @Override public void onRatingChanged(RatingBar ratingBar, float rating, boolean fromUser) { ' + methodName + '(); }',
        '        });',
        ''
      )
    } else if (trigger === 'onDateChanged' && component.kind === 'calendar') {
      const local = 'calendar_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        CalendarView ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnDateChangeListener(new CalendarView.OnDateChangeListener() {',
        '            @Override public void onSelectedDayChange(CalendarView view, int year, int month, int dayOfMonth) { ' + methodName + '(); }',
        '        });',
        ''
      )
    } else if (trigger === 'onDatePickerChanged' && component.kind === 'datePicker') {
      const local = 'datePicker_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        DatePicker ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.init(' + local + '.getYear(), ' + local + '.getMonth(), ' + local + '.getDayOfMonth(), new DatePicker.OnDateChangedListener() {',
        '            @Override public void onDateChanged(DatePicker view, int year, int monthOfYear, int dayOfMonth) { ' + methodName + '(); }',
        '        });',
        ''
      )
    } else if (trigger === 'onTimeChanged' && component.kind === 'timePicker') {
      const local = 'time_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        TimePicker ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnTimeChangedListener(new TimePicker.OnTimeChangedListener() {',
        '            @Override public void onTimeChanged(TimePicker view, int hourOfDay, int minute) { ' + methodName + '(); }',
        '        });',
        ''
      )
    } else if (trigger === 'onRefresh' && component.kind === 'swipeRefresh') {
      const local = 'refresh_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        androidx.swiperefreshlayout.widget.SwipeRefreshLayout ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnRefreshListener(new androidx.swiperefreshlayout.widget.SwipeRefreshLayout.OnRefreshListener() {',
        '            @Override public void onRefresh() { ' + methodName + '(); ' + local + '.setRefreshing(false); }',
        '        });',
        ''
      )
    } else if (trigger === 'onTabSelected' && component.kind === 'tabLayout') {
      const local = 'tabs_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        com.google.android.material.tabs.TabLayout ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.addOnTabSelectedListener(new com.google.android.material.tabs.TabLayout.OnTabSelectedListener() {',
        '            @Override public void onTabSelected(com.google.android.material.tabs.TabLayout.Tab tab) { ' + methodName + '(); }',
        '            @Override public void onTabUnselected(com.google.android.material.tabs.TabLayout.Tab tab) { }',
        '            @Override public void onTabReselected(com.google.android.material.tabs.TabLayout.Tab tab) { }',
        '        });',
        ''
      )
    } else if (trigger === 'onTouch') {
      const local = 'touch_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        View ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnTouchListener(new View.OnTouchListener() {',
        '            @Override public boolean onTouch(View v, android.view.MotionEvent motionEvent) { ' + methodName + '(); return false; }',
        '        });',
        ''
      )
    } else if (trigger === 'onFocusChange') {
      const local = 'focus_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        View ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnFocusChangeListener(new View.OnFocusChangeListener() {',
        '            @Override public void onFocusChange(View v, boolean hasFocus) { ' + methodName + '(); }',
        '        });',
        ''
      )
    } else if (trigger === 'onKey') {
      const local = 'key_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        View ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnKeyListener(new View.OnKeyListener() {',
        '            @Override public boolean onKey(View v, int keyCode, android.view.KeyEvent keyEvent) { ' + methodName + '(); return false; }',
        '        });',
        ''
      )
    } else if (trigger === 'onHover') {
      const local = 'hover_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        View ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnHoverListener(new View.OnHoverListener() {',
        '            @Override public boolean onHover(View v, android.view.MotionEvent motionEvent) { ' + methodName + '(); return false; }',
        '        });',
        ''
      )
    } else if (trigger === 'onScrollChange') {
      const local = 'scroll_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        View ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnScrollChangeListener(new View.OnScrollChangeListener() {',
        '            @Override public void onScrollChange(View v, int scrollX, int scrollY, int oldScrollX, int oldScrollY) { ' + methodName + '(); }',
        '        });',
        ''
      )
    } else if (trigger === 'onTextChanged' && component.kind === 'input') {
      const local = 'input_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        EditText ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.addTextChangedListener(new TextWatcher() {',
        '            @Override',
        '            public void beforeTextChanged(CharSequence s, int start, int count, int after) {',
        '                // No action before text changes.',
        '            }',
        '',
        '            @Override',
        '            public void onTextChanged(CharSequence s, int start, int before, int count) {',
        '                // The final value is handled in afterTextChanged().',
        '            }',
        '',
        '            @Override',
        '            public void afterTextChanged(Editable editable) {',
        '                ' + methodName + '();',
        '            }',
        '        });',
        ''
      )
    } else if (trigger === 'onTextChanged' && component.kind === 'seekbar') {
      const local = 'seek_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        SeekBar ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {',
        '            @Override',
        '            public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) {',
        '                if (fromUser) {',
        '                    ' + methodName + '();',
        '                }',
        '            }',
        '',
        '            @Override',
        '            public void onStartTrackingTouch(SeekBar seekBar) {',
        '                // No action when tracking starts.',
        '            }',
        '',
        '            @Override',
        '            public void onStopTrackingTouch(SeekBar seekBar) {',
        '                // No action when tracking stops.',
        '            }',
        '        });',
        ''
      )
    } else if (trigger === 'onTextChanged' && component.kind === 'spinner') {
      const local = 'spinnerEvent_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        Spinner ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {',
        '            @Override',
        '            public void onItemSelected(AdapterView<?> parent, View view, int position, long id) {',
        '                ' + methodName + '();',
        '            }',
        '',
        '            @Override',
        '            public void onNothingSelected(AdapterView<?> parent) {',
        '                // No action when the selection is cleared.',
        '            }',
        '        });',
        ''
      )
    } else if (trigger === 'onCheckedChanged' && ['switch', 'checkbox', 'radio'].includes(component.kind)) {
      const local = 'check_' + viewId + '_' + safeResourceName(event.id)
      componentBindings.push(
        '        CompoundButton ' + local + ' = findViewById(R.id.' + viewId + ');',
        '        ' + local + '.setOnCheckedChangeListener(new CompoundButton.OnCheckedChangeListener() {',
        '            @Override',
        '            public void onCheckedChanged(CompoundButton buttonView, boolean isChecked) {',
        '                ' + methodName + '();',
        '            }',
        '        });',
        ''
      )
    }
  }

  const legacyButtonBindings: string[] = []
  for (const component of components.filter((item) => item.kind === 'button' || item.kind === 'materialButton')) {
    const viewId = componentIds.get(component.id)
    if (!viewId || events.some((event) => event.componentId === component.id && (event.trigger ?? 'onClick') === 'onClick')) continue
    if (component.onClickAction === 'message') {
      legacyButtonBindings.push(
        '        // 1. Find the view after setContentView',
        '        Button myButton_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        // 2. Add the OnClickListener',
        '        myButton_' + viewId + '.setOnClickListener(new View.OnClickListener() {',
        '            @Override',
        '            public void onClick(View v) {',
        '                Toast.makeText(' + className + '.this, ' + javaString(component.clickMessage || 'Button clicked!') + ', Toast.LENGTH_SHORT).show();',
        '            }',
        '        });'
      )
    } else if (component.onClickAction === 'navigate' && component.targetScreenId) {
      const target = classNamesByScreenId.get(component.targetScreenId)
      if (target) legacyButtonBindings.push(
        '        // 1. Find the view after setContentView',
        '        Button myButton_' + viewId + ' = findViewById(R.id.' + viewId + ');',
        '        // 2. Add the OnClickListener',
        '        myButton_' + viewId + '.setOnClickListener(new View.OnClickListener() {',
        '            @Override',
        '            public void onClick(View v) {',
        '                startActivity(new Intent(' + className + '.this, ' + target + '.class));',
        '            }',
        '        });'
      )
    }
  }

  const source: string[] = [
    'package ' + packageName + ';',
    '',
    'import androidx.appcompat.app.AppCompatActivity;',
    'import android.content.Intent;',
    'import android.os.Bundle;',
    'import android.text.Editable;',
    'import android.text.TextWatcher;',
    'import android.view.View;',
    'import android.widget.AdapterView;',
    'import android.widget.AutoCompleteTextView;',
    'import android.widget.CalendarView;',
    'import android.widget.DatePicker;',
    'import android.widget.GridView;',
    'import android.widget.ListView;',
    'import android.widget.RatingBar;',
    'import android.widget.RadioGroup;',
    'import android.widget.TextClock;',
    'import android.widget.TimePicker;',
    'import android.widget.VideoView;',

    'import android.widget.ArrayAdapter;',
    'import android.widget.Button;',
    'import android.widget.CompoundButton;',
    'import android.widget.EditText;',
    'import android.widget.SeekBar;',
    'import android.widget.Spinner;',
    'import android.widget.TextView;',
    'import android.widget.Toast;',
    ...[...widgetImports].sort().map((item) => 'import ' + item + ';'),
    ...[...programImports].filter((item) => item && !['android.widget.Toast', 'android.view.View'].includes(item)).sort().map((item) => 'import ' + item + ';'),
    '',
    'public class ' + className + ' extends AppCompatActivity {',
    ...componentRequirements.declarations.map((line) => '    ' + line),
    '    @Override',
    '    protected void onCreate(Bundle savedInstanceState) {',
    '        super.onCreate(savedInstanceState);',
    '        AppState.initialize(this);',
    '        setContentView(R.layout.activity_' + safeResourceName(screen.id) + ');'
  ]
  const viewVariableNames = new Set<string>()
  const viewVariableBindings = components.map((component) => {
    const viewId = componentIds.get(component.id)
    if (!viewId) return ''
    const baseName = safeJavaName(component.androidId || component.id, 'view')
    let variableName = baseName
    let suffix = 2
    while (viewVariableNames.has(variableName)) variableName = baseName + suffix++
    viewVariableNames.add(variableName)
    const viewTypeByKind: Record<string, string> = {
      text: 'android.widget.TextView',
      image: 'android.widget.TextView',
      button: 'android.widget.Button',
      materialButton: 'android.widget.Button',
      input: 'android.widget.EditText',
      switch: 'android.widget.Switch',
      checkbox: 'android.widget.CheckBox',
      radio: 'android.widget.RadioButton',
      progress: 'android.widget.ProgressBar',
      seekbar: 'android.widget.SeekBar',
      spinner: 'android.widget.Spinner',
      datePicker: 'android.widget.DatePicker',
      timePicker: 'android.widget.TimePicker',
      calendar: 'android.widget.CalendarView',
      rating: 'android.widget.RatingBar',
      autoComplete: 'android.widget.AutoCompleteTextView',
      webView: 'android.webkit.WebView',
      videoView: 'android.widget.VideoView',
      listView: 'android.widget.ListView',
      gridView: 'android.widget.GridView',
      recyclerView: 'androidx.recyclerview.widget.RecyclerView',
      textClock: 'android.widget.TextClock',
      scrollView: 'android.widget.ScrollView',
      horizontalScroll: 'android.widget.HorizontalScrollView',
      frame: 'android.widget.FrameLayout',
      radioGroup: 'android.widget.RadioGroup',
      materialCard: 'com.google.android.material.card.MaterialCardView',
      swipeRefresh: 'androidx.swiperefreshlayout.widget.SwipeRefreshLayout',
      tabLayout: 'com.google.android.material.tabs.TabLayout'
    }
    const viewType = viewTypeByKind[component.kind] ?? 'android.view.View'
    return '        final ' + viewType + ' ' + variableName + ' = findViewById(R.id.' + viewId + ');'
  }).filter(Boolean)
  source.push(
    ...componentRequirements.initialization.map((line) => '        ' + line),
    ...viewVariableBindings,
    ...componentBindings,
    ...legacyButtonBindings
  )
  for (const method of lifecycleCalls.get('onCreate') ?? []) source.push('        ' + method + '();')
  source.push('    }')

  const addLifecycleOverride = (method: string, trigger: string, beforeSuper = false) => {
    const calls = lifecycleCalls.get(trigger) ?? []
    if (calls.length === 0) return
    source.push('',
      '    @Override',
      '    protected void ' + method + '() {')
    if (beforeSuper) calls.forEach((name) => source.push('        ' + name + '();'))
    source.push('        super.' + method + '();')
    if (!beforeSuper) calls.forEach((name) => source.push('        ' + name + '();'))
    source.push('    }')
  }

  addLifecycleOverride('onStart', 'onStart')
  addLifecycleOverride('onRestart', 'onRestart')
  addLifecycleOverride('onResume', 'onResume')
  addLifecycleOverride('onPause', 'onPause', true)
  addLifecycleOverride('onStop', 'onStop', true)
  addLifecycleOverride('onDestroy', 'onDestroy', true)

  const backCalls = lifecycleCalls.get('onBackPressed') ?? []
  if (backCalls.length > 0) {
    source.push('',
      '    @Override',
      '    public void onBackPressed() {')
    backCalls.forEach((name) => source.push('        ' + name + '();'))
    source.push('        super.onBackPressed();', '    }')
  }

  if (eventMethods.length > 0 || programMethods.length > 0 || helperClasses.length > 0) source.push('', ...[...eventMethods, ...programMethods, ...helperClasses].flatMap((method) => ['', ...method.split('\n')]))
  source.push('}')
  // Typed blocks can be inlined into anonymous listeners, where `this` is the listener rather than the Activity.
  return source.join('\n').replace(
    /android\.widget\.Toast\.makeText\(this,/g,
    'android.widget.Toast.makeText(' + className + '.this,'
  )
}

const buildEventMethod = (
  event: AndroidScreenEvent,
  methodName: string,
  classNamesByScreenId: Map<string, string>,
  currentClassName: string,
  componentIds: Map<string, string>
): string => {
  const outgoing = new Map<string, AndroidScreenEvent['edges']>()
  for (const edge of event.edges ?? []) outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge])
  const edgeTarget = (nodeId: string, port: 'next' | 'true' | 'false') =>
    outgoing.get(nodeId)?.find((edge) => edge.port === port)?.to ?? null
  const nextCode = (nodeId: string, port: 'next' | 'true' | 'false') => {
    const target = edgeTarget(nodeId, port)
    return target ? javaString(target) : 'null'
  }

  const nodeCases = event.nodes.map((node) => {
    const lines: string[] = []
    if (node.type === 'message') {
      lines.push('                    Toast.makeText(this, ' + javaString(node.message || 'Button clicked!') + ', Toast.LENGTH_SHORT).show();')
      lines.push('                    __node = ' + nextCode(node.id, 'next') + ';')
    } else if (node.type === 'set-variable') {
      const variableName = (node.variableName ?? '').trim()
      if (variableName) lines.push('                    AppState.setVariable(' + javaString(variableName) + ', ' + javaString(node.value ?? '') + ');')
      lines.push('                    __node = ' + nextCode(node.id, 'next') + ';')
    } else if (node.type === 'set-text') {
      const targetId = componentIds.get(node.targetComponentId ?? '')
      if (targetId) {
        lines.push('                    View __target = findViewById(R.id.' + targetId + ');')
        lines.push('                    if (__target instanceof TextView) ((TextView) __target).setText(' + javaString(node.value ?? '') + ');')
      }
      lines.push('                    __node = ' + nextCode(node.id, 'next') + ';')
    } else if (node.type === 'get-text') {
      const targetId = componentIds.get(node.targetComponentId ?? '')
      const variableName = (node.variableName ?? '').trim()
      if (targetId && variableName) {
        lines.push('                    View __source = findViewById(R.id.' + targetId + ');')
        lines.push('                    if (__source instanceof CompoundButton) AppState.setVariable(' + javaString(variableName) + ', String.valueOf(((CompoundButton) __source).isChecked()));')
        lines.push('                    else if (__source instanceof TextView) AppState.setVariable(' + javaString(variableName) + ', ((TextView) __source).getText().toString());')
        lines.push('                    else if (__source instanceof SeekBar) AppState.setVariable(' + javaString(variableName) + ', String.valueOf(((SeekBar) __source).getProgress()));')
        lines.push('                    else if (__source instanceof Spinner) AppState.setVariable(' + javaString(variableName) + ', String.valueOf(((Spinner) __source).getSelectedItem()));')
      }
      lines.push('                    __node = ' + nextCode(node.id, 'next') + ';')
    } else if (node.type === 'set-visibility' || node.type === 'set-enabled') {
      const targetId = componentIds.get(node.targetComponentId ?? '')
      if (targetId) {
        lines.push('                    View __target = findViewById(R.id.' + targetId + ');')
        if (node.type === 'set-visibility') lines.push('                    if (__target != null) __target.setVisibility(' + (node.value === 'gone' ? 'View.GONE' : 'View.VISIBLE') + ');')
        else lines.push('                    if (__target != null) __target.setEnabled(' + (node.value !== 'false') + ');')
      }
      lines.push('                    __node = ' + nextCode(node.id, 'next') + ';')
    } else if (node.type === 'condition') {
      const variable = 'AppState.getVariable(' + javaString(node.conditionVariable ?? '') + ')'
      const comparison = javaString(node.conditionValue ?? '')
      let predicate = comparison + '.equals(' + variable + ')'
      if (node.conditionOperator === 'not-equals') predicate = '!' + predicate
      if (node.conditionOperator === 'contains') predicate = variable + '.contains(' + comparison + ')'
      if (node.conditionOperator === 'is-empty') predicate = variable + '.trim().isEmpty()'
      if (node.conditionOperator === 'not-empty') predicate = '!' + variable + '.trim().isEmpty()'
      lines.push('                    if (' + predicate + ') { __node = ' + nextCode(node.id, 'true') + '; } else { __node = ' + nextCode(node.id, 'false') + '; }')
    } else if (node.type === 'navigate') {
      const target = node.targetScreenId ? classNamesByScreenId.get(node.targetScreenId) : undefined
      if (target) lines.push('                    startActivity(new Intent(' + currentClassName + '.this, ' + target + '.class));')
      else lines.push('                    Toast.makeText(this, "Select a valid destination screen in LobbyDroid.", Toast.LENGTH_SHORT).show();')
      lines.push('                    __node = null;')
    } else {
      lines.push('                    __node = ' + nextCode(node.id, 'next') + ';')
    }
    return '                case ' + javaString(node.id) + ': {\n' + lines.join('\n') + '\n                    break;\n                }'
  }).join('\n')

  const triggerId = event.nodes.find((node) => node.type === 'event')?.id
  return [
    '    private void ' + methodName + '() {',
    '        String __node = ' + (triggerId ? javaString(triggerId) : 'null') + ';',
    '        int __steps = 0;',
    '        while (__node != null && __steps++ < 200) {',
    '            switch (__node) {',
    nodeCases,
    '                default: {',
    '                    __node = null;',
    '                    break;',
    '                }',
    '            }',
    '        }',
    '        if (__steps >= 200) Toast.makeText(this, "Logic stopped after 200 steps.", Toast.LENGTH_SHORT).show();',
    '    }'
  ].join('\n')
}

const buildReadableEventMethod = (
  event: AndroidScreenEvent,
  methodName: string,
  classNamesByScreenId: Map<string, string>,
  currentClassName: string,
  componentIds: Map<string, string>
): string => {
  const outgoing = new Map<string, AndroidScreenEvent['edges']>()
  for (const edge of event.edges ?? []) outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge])
  const nodes = new Map(event.nodes.map((node) => [node.id, node]))
  const targetFor = (nodeId: string, port: 'next' | 'true' | 'false') =>
    outgoing.get(nodeId)?.find((edge) => edge.port === port)?.to ?? null
  const startId = event.nodes.find((node) => node.type === 'event')?.id
  if (!startId) return buildEventMethod(event, methodName, classNamesByScreenId, currentClassName, componentIds)

  const visiting = new Set<string>()
  const visited = new Set<string>()
  const hasCycle = (nodeId: string): boolean => {
    if (visiting.has(nodeId)) return true
    if (visited.has(nodeId)) return false
    const node = nodes.get(nodeId)
    if (!node) return false
    visiting.add(nodeId)
    const targets = node.type === 'condition'
      ? [targetFor(nodeId, 'true'), targetFor(nodeId, 'false')]
      : [targetFor(nodeId, 'next')]
    for (const target of targets) {
      if (target && hasCycle(target)) return true
    }
    visiting.delete(nodeId)
    visited.add(nodeId)
    return false
  }
  if (hasCycle(startId)) return buildEventMethod(event, methodName, classNamesByScreenId, currentClassName, componentIds)

  const indent = (level: number) => '    '.repeat(level)
  const emitChain = (nodeId: string | null, level: number, path: Set<string>): string[] => {
    if (!nodeId || path.has(nodeId)) return []
    const node = nodes.get(nodeId)
    if (!node) return []
    const nextPath = new Set(path).add(nodeId)
    if (node.type === 'event') return emitChain(targetFor(node.id, 'next'), level, nextPath)

    const lines: string[] = []
    const pad = indent(level)
    const localId = safeResourceName(node.id)
    const componentId = componentIds.get(node.targetComponentId ?? '')
    if (node.type === 'message') {
      lines.push(pad + 'Toast.makeText(this, ' + javaString(node.message || 'Button clicked!') + ', Toast.LENGTH_SHORT).show();')
    } else if (node.type === 'set-variable') {
      const variableName = (node.variableName ?? '').trim()
      if (variableName) lines.push(pad + 'AppState.setVariable(' + javaString(variableName) + ', ' + javaString(node.value ?? '') + ');')
    } else if (node.type === 'set-text' && componentId) {
      lines.push(pad + 'View target_' + localId + ' = findViewById(R.id.' + componentId + ');')
      lines.push(pad + 'if (target_' + localId + ' instanceof TextView) {')
      lines.push(pad + '    ((TextView) target_' + localId + ').setText(' + javaString(node.value ?? '') + ');')
      lines.push(pad + '}')
    } else if (node.type === 'get-text' && componentId) {
      const variableName = (node.variableName ?? '').trim()
      if (variableName) {
        lines.push(pad + 'View source_' + localId + ' = findViewById(R.id.' + componentId + ');')
        lines.push(pad + 'if (source_' + localId + ' instanceof CompoundButton) {')
        lines.push(pad + '    AppState.setVariable(' + javaString(variableName) + ', String.valueOf(((CompoundButton) source_' + localId + ').isChecked()));')
        lines.push(pad + '} else if (source_' + localId + ' instanceof TextView) {')
        lines.push(pad + '    AppState.setVariable(' + javaString(variableName) + ', ((TextView) source_' + localId + ').getText().toString());')
        lines.push(pad + '} else if (source_' + localId + ' instanceof SeekBar) {')
        lines.push(pad + '    AppState.setVariable(' + javaString(variableName) + ', String.valueOf(((SeekBar) source_' + localId + ').getProgress()));')
        lines.push(pad + '} else if (source_' + localId + ' instanceof Spinner) {')
        lines.push(pad + '    AppState.setVariable(' + javaString(variableName) + ', String.valueOf(((Spinner) source_' + localId + ').getSelectedItem()));')
        lines.push(pad + '}')
      }
    } else if ((node.type === 'set-visibility' || node.type === 'set-enabled') && componentId) {
      lines.push(pad + 'View target_' + localId + ' = findViewById(R.id.' + componentId + ');')
      if (node.type === 'set-visibility') {
        lines.push(pad + 'if (target_' + localId + ' != null) {')
        lines.push(pad + '    target_' + localId + '.setVisibility(' + (node.value === 'gone' ? 'View.GONE' : node.value === 'invisible' ? 'View.INVISIBLE' : 'View.VISIBLE') + ');')
        lines.push(pad + '}')
      } else {
        lines.push(pad + 'if (target_' + localId + ' != null) {')
        lines.push(pad + '    target_' + localId + '.setEnabled(' + (node.value !== 'false') + ');')
        lines.push(pad + '}')
      }
    } else if (node.type === 'condition') {
      const variable = 'AppState.getVariable(' + javaString(node.conditionVariable ?? '') + ')'
      const comparison = javaString(node.conditionValue ?? '')
      let predicate = comparison + '.equals(' + variable + ')'
      if (node.conditionOperator === 'not-equals') predicate = '!' + predicate
      if (node.conditionOperator === 'contains') predicate = variable + '.contains(' + comparison + ')'
      if (node.conditionOperator === 'is-empty') predicate = variable + '.trim().isEmpty()'
      if (node.conditionOperator === 'not-empty') predicate = '!' + variable + '.trim().isEmpty()'
      lines.push(pad + 'if (' + predicate + ') {')
      lines.push(...emitChain(targetFor(node.id, 'true'), level + 1, nextPath))
      lines.push(pad + '} else {')
      lines.push(...emitChain(targetFor(node.id, 'false'), level + 1, nextPath))
      lines.push(pad + '}')
      return lines
    } else if (node.type === 'navigate') {
      const target = node.targetScreenId ? classNamesByScreenId.get(node.targetScreenId) : undefined
      if (target) lines.push(pad + 'startActivity(new Intent(' + currentClassName + '.this, ' + target + '.class));')
      else lines.push(pad + 'Toast.makeText(this, "Select a valid destination screen in LobbyDroid.", Toast.LENGTH_SHORT).show();')
      lines.push(pad + 'return;')
      return lines
    }

    lines.push(...emitChain(targetFor(node.id, 'next'), level, nextPath))
    return lines
  }

  const body = emitChain(startId, 2, new Set())
  return [
    '    private void ' + methodName + '() {',
    ...body,
    '    }'
  ].join('\n')
}

const powershellSdkSetup = (): string => `param(
    [string]$SdkRoot = ""
)

if ([string]::IsNullOrWhiteSpace($SdkRoot)) {
    if ($env:ANDROID_SDK_ROOT) { $SdkRoot = $env:ANDROID_SDK_ROOT }
    elseif ($env:ANDROID_HOME) { $SdkRoot = $env:ANDROID_HOME }
    else { $SdkRoot = Join-Path (Join-Path $env:LOCALAPPDATA "Android") "Sdk" }
}

$ErrorActionPreference = "Stop"
Write-Host "LobbyDroid Android SDK setup" -ForegroundColor Cyan
Write-Host "SDK directory: $SdkRoot"

$javaExecutable = $null
if ($env:JAVA_HOME) {
    $javaFromHome = Join-Path $env:JAVA_HOME "bin\\java.exe"
    if (Test-Path -LiteralPath $javaFromHome) { $javaExecutable = $javaFromHome }
}
if (-not $javaExecutable) {
    $javaCommand = Get-Command java -ErrorAction SilentlyContinue
    if ($javaCommand -and $javaCommand.Source) { $javaExecutable = $javaCommand.Source }
}
if (-not $javaExecutable) {
    throw "A JDK is required. Set JAVA_HOME to the JDK folder (the folder containing bin\\java.exe), or add its bin folder to PATH. LobbyDroid's Gradle 8.13 build requires JDK 17 through 23; JDK 17 is recommended."
}

$versionText = (& $javaExecutable -version 2>&1 | Out-String)
if ($versionText -notmatch 'version\\s+"(?<major>[0-9]+)') {
    throw "Could not read the Java version from: $javaExecutable. Output: $versionText"
}
$javaMajor = [int]$Matches['major']
if ($javaMajor -lt 17 -or $javaMajor -gt 23) {
    throw "Unsupported Java runtime $javaMajor. This project uses Gradle 8.13, which supports running on Java 17 through 23. Install JDK 17 (recommended), set JAVA_HOME to its installation folder, and open a new PowerShell window. Detected: $versionText"
}
Write-Host "Java runtime: JDK $javaMajor ($javaExecutable)" -ForegroundColor Green

New-Item -ItemType Directory -Force -Path $SdkRoot | Out-Null
$cmdlineTools = Join-Path $SdkRoot "cmdline-tools"
$latestTools = Join-Path $cmdlineTools "latest"
$sdkManager = Join-Path $latestTools "bin\\sdkmanager.bat"
$androidCli = Get-Command android -ErrorAction SilentlyContinue

if (-not $androidCli -and -not (Test-Path $sdkManager)) {
    New-Item -ItemType Directory -Force -Path $cmdlineTools | Out-Null
    $downloadUrl = "https://dl.google.com/android/repository/commandlinetools-win-15859902_latest.zip"
    $archive = Join-Path $env:TEMP "lobbydroid-android-commandlinetools.zip"
    $extract = Join-Path $env:TEMP ("lobbydroid-android-tools-" + [guid]::NewGuid().ToString("N"))
    Write-Host "Downloading official Android command-line tools..."
    Invoke-WebRequest -UseBasicParsing -Uri $downloadUrl -OutFile $archive
    $expectedSha256 = "90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a"
    $actualSha256 = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualSha256 -ne $expectedSha256) { throw "Android command-line tools checksum verification failed. Delete $archive and try again." }
    Expand-Archive -LiteralPath $archive -DestinationPath $extract -Force
    $sourceTools = Join-Path $extract "cmdline-tools"
    if (-not (Test-Path $sourceTools)) { throw "The downloaded Android tools archive did not contain cmdline-tools." }
    if (Test-Path $latestTools) { Remove-Item -LiteralPath $latestTools -Recurse -Force }
    Move-Item -LiteralPath $sourceTools -Destination $latestTools
    Remove-Item -LiteralPath $archive -Force
    Remove-Item -LiteralPath $extract -Recurse -Force
}

if ($androidCli) {
    Write-Host "Installing SDK packages with the Android CLI..."
    & $androidCli.Source "--sdk=$SdkRoot" "sdk" "install" "platforms/android-36" "build-tools/35.0.0" "platform-tools"
    if ($LASTEXITCODE -ne 0) { throw "Android CLI package installation failed." }
} else {
    if (-not (Test-Path $sdkManager)) { throw "Neither Android CLI nor sdkmanager was found. Install Android CLI or the Android command-line tools." }
    Write-Host "Android CLI was not found; using sdkmanager compatibility mode."
    Write-Host "Accept the Android SDK package licences when prompted."
    & $sdkManager "--sdk_root=$SdkRoot" --licenses
    if ($LASTEXITCODE -ne 0) { throw "Android SDK licence setup failed." }

    Write-Host "Installing platform-tools, Android API 36, and Build Tools 35.0.0..."
    & $sdkManager "--sdk_root=$SdkRoot" "platform-tools" "platforms;android-36" "build-tools;35.0.0"
    if ($LASTEXITCODE -ne 0) { throw "Android SDK package installation failed." }
}

$projectRoot = [System.IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot "gradlew.bat"))) {
    throw "The generated Gradle launcher was not found beside this setup script: $projectRoot"
}
if (-not (Test-Path -LiteralPath (Join-Path $SdkRoot "platforms\\android-36\\android.jar"))) {
    throw "Android SDK API 36 is missing under $SdkRoot. Confirm that the SDK package installation completed."
}

$env:ANDROID_HOME = $SdkRoot
$env:ANDROID_SDK_ROOT = $SdkRoot
$sdkForProperties = [System.IO.Path]::GetFullPath($SdkRoot).Replace([char]92, [char]47)
$propertiesPath = Join-Path $projectRoot "local.properties"
[System.IO.File]::WriteAllText($propertiesPath, "sdk.dir=$sdkForProperties" + [Environment]::NewLine, [System.Text.Encoding]::ASCII)
Set-Location $projectRoot
Write-Host "SDK configured. local.properties: $propertiesPath" -ForegroundColor Green
Write-Host "Project directory: $projectRoot"
Write-Host "Build with: .\\gradlew.bat assembleDebug"
`

const gradlewBat = `@echo off
setlocal
set "JAVA_EXE="
if defined JAVA_HOME (
  if exist "%JAVA_HOME%\\bin\\java.exe" set "JAVA_EXE=%JAVA_HOME%\\bin\\java.exe"
)
if not defined JAVA_EXE (
  for %%J in (java.exe) do set "JAVA_EXE=%%~$PATH:J"
)
if not defined JAVA_EXE (
  echo ERROR: Java was not found. Set JAVA_HOME to a JDK folder or add its bin folder to PATH.
  exit /b 1
)
for %%J in ("%JAVA_EXE%") do set "JAVA_DIR=%%~dpJ"
set "PATH=%JAVA_DIR%;%PATH%"
set "JAVA_VERSION="
for /f "tokens=3" %%v in ('java -version 2^>^&1') do if not defined JAVA_VERSION set "JAVA_VERSION=%%~v"
if not defined JAVA_VERSION (
  echo ERROR: Could not read the Java version from "%JAVA_EXE%".
  exit /b 1
)
for /f "tokens=1 delims=." %%v in ("%JAVA_VERSION%") do set "JAVA_MAJOR=%%v"
if %JAVA_MAJOR% LSS 17 (
  echo ERROR: JDK 17 through 23 is required. Detected Java %JAVA_MAJOR%. Install JDK 17.
  exit /b 1
)
if %JAVA_MAJOR% GTR 23 (
  echo ERROR: Gradle 8.13 supports Java 17 through 23, not Java %JAVA_MAJOR%. Install JDK 17 (recommended).
  exit /b 1
)
set "GRADLE_VERSION=${GRADLE_VERSION}"
set "GRADLE_BASE=%USERPROFILE%\\.gradle\\lobbydroid"
set "GRADLE_HOME=%GRADLE_BASE%\\gradle-%GRADLE_VERSION%"
if not exist "%GRADLE_HOME%\\bin\\gradle.bat" (
  echo Downloading Gradle %GRADLE_VERSION% for the first build...
  if not exist "%GRADLE_BASE%" mkdir "%GRADLE_BASE%"
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $zip=Join-Path $env:TEMP 'lobbydroid-gradle-${GRADLE_VERSION}.zip'; Invoke-WebRequest -UseBasicParsing 'https://services.gradle.org/distributions/gradle-${GRADLE_VERSION}-bin.zip' -OutFile $zip; Expand-Archive -LiteralPath $zip -DestinationPath '%GRADLE_BASE%' -Force; Remove-Item $zip -Force"
  if errorlevel 1 exit /b 1
)
call "%GRADLE_HOME%\\bin\\gradle.bat" %*
exit /b %errorlevel%
`

const gradlewUnix = `#!/usr/bin/env sh
set -eu
GRADLE_VERSION=${GRADLE_VERSION}
GRADLE_BASE="$HOME/.gradle/lobbydroid"
GRADLE_HOME="$GRADLE_BASE/gradle-$GRADLE_VERSION"
if [ ! -x "$GRADLE_HOME/bin/gradle" ]; then
  echo "Downloading Gradle $GRADLE_VERSION for the first build..."
  mkdir -p "$GRADLE_BASE"
  TMP_DIR="\${TMPDIR:-/tmp}"
  ARCHIVE="$TMP_DIR/lobbydroid-gradle-$GRADLE_VERSION.zip"
  curl -fL "https://services.gradle.org/distributions/gradle-$GRADLE_VERSION-bin.zip" -o "$ARCHIVE"
  unzip -q -o "$ARCHIVE" -d "$GRADLE_BASE"
  rm -f "$ARCHIVE"
fi
exec "$GRADLE_HOME/bin/gradle" "$@"
`

export const generateAndroidProject = (project: AndroidProjectModel): GeneratedAndroidFile[] => {
  const packageName = safePackageName(project.packageName || 'com.lobbydroid.generatedapp')
  const packagePath = packageName.replace(/\./g, '/')
  const appName = project.name.trim() || 'LobbyDroid App'
  const screens = project.screens.length > 0 ? project.screens : [{ id: 'main', name: 'MainActivity', components: [], events: [] }]
  const classNamesByScreenId = new Map<string, string>()
  const usedClassNames = new Set<string>()

  screens.forEach((screen, index) => {
    const baseName = safeClassName(screen.name || 'Screen')
    const base = baseName.endsWith('Activity') ? baseName : baseName + 'Activity'
    let candidate = base
    let suffix = 2
    while (usedClassNames.has(candidate)) candidate = base + suffix++
    usedClassNames.add(candidate)
    classNamesByScreenId.set(screen.id, candidate)
    if (index === 0 && candidate !== 'MainActivity') {
      // The first project screen remains the launcher regardless of its display name.
    }
  })

  const files: GeneratedAndroidFile[] = []
  const add = (path: string, content: string) => files.push({ path, content })

  add('settings.gradle.kts', `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = ${javaString(appName)}
include(":app")
`)

  add('build.gradle.kts', `plugins {
    id("com.android.application") version "${ANDROID_GRADLE_PLUGIN}" apply false
}
`)

  add('gradle.properties', `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
`)

  add('gradle/wrapper/gradle-wrapper.properties', `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-${GRADLE_VERSION}-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`)

  add('gradlew.bat', gradlewBat)
  add('gradlew', gradlewUnix)

  const componentDependencySet = new Set<string>()
  const requiredPermissionSet = new Set<string>()
  const allWidgetKinds = new Set(screens.flatMap((screen) => (screen.components ?? []).map((component) => component.kind)))
  for (const activity of Object.values(project.programming?.activities ?? {})) {
    const requirements = resolveComponentRequirements(activity.componentInstances ?? [], project.programming?.componentDefinitions ?? [])
    requirements.dependencies.forEach((dependency) => componentDependencySet.add(dependency))
    requirements.permissions.forEach((permission) => requiredPermissionSet.add(permission))
    for (const eventInstance of activity.eventInstances ?? []) {
      const eventDefinition = project.programming?.eventDefinitions.find((definition) => definition.id === eventInstance.eventDefinitionId)
      ;(eventDefinition?.dependencies ?? []).forEach((dependency) => componentDependencySet.add(dependency))
    }
  }
  if (allWidgetKinds.has('recyclerView')) componentDependencySet.add('androidx.recyclerview:recyclerview:1.4.0')
  if (allWidgetKinds.has('swipeRefresh')) componentDependencySet.add('androidx.swiperefreshlayout:swiperefreshlayout:1.2.0')
  if (['materialButton', 'materialCard', 'tabLayout'].some((kind) => allWidgetKinds.has(kind))) componentDependencySet.add('com.google.android.material:material:1.14.0')
  if (screens.some((screen) => (screen.components ?? []).some((component) => component.kind === 'webView' && /^https?:\/\//i.test(component.text.trim())))) requiredPermissionSet.add('android.permission.INTERNET')
  if (screens.some((screen) => (screen.components ?? []).some((component) => component.kind === 'videoView' && /^https?:\/\//i.test(component.text.trim())))) requiredPermissionSet.add('android.permission.INTERNET')
  const generatedDependencies = new Set<string>([
    'androidx.appcompat:appcompat:1.8.0',
    ...componentDependencySet
  ])
  const componentDependencyLines = [
    'dependencies {',
    ...[...generatedDependencies].sort().map((dependency) => '    implementation("' + dependency.replace(/\\\\/g, '\\\\\\\\').replace(/"/g, '\\\\"') + '")'),
    '}'
  ].join('\n')

  add('app/build.gradle.kts', `plugins {
    id("com.android.application")
}

android {
    namespace = "${packageName}"
    compileSdk = ${COMPILE_SDK}

    defaultConfig {
        applicationId = "${packageName}"
        minSdk = ${MIN_SDK}
        targetSdk = ${TARGET_SDK}
        versionCode = 1
        versionName = "1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

${componentDependencyLines}
`)

  const manifestActivities = screens.map((screen, index) => {
    const className = classNamesByScreenId.get(screen.id)!
    const launcher = index === 0
    return launcher
      ? `        <activity android:name=".${className}" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>`
      : `        <activity android:name=".${className}" android:exported="false" />`
  }).join('\n')

  const usesPermissions = [...requiredPermissionSet].sort()
    .map((permission) => '    <uses-permission android:name="' + xmlEscape(permission) + '" />')
    .join('\n')
  const needsCleartextTraffic = screens.some((screen) => (screen.components ?? []).some((component) => /^http:\/\//i.test(component.text.trim())))
  const appExtraAttributes = needsCleartextTraffic ? '\n        android:usesCleartextTraffic="true"' : ''

  add('app/src/main/AndroidManifest.xml', `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
${usesPermissions}
    <application
        android:allowBackup="true"
        android:label="${xmlEscape(appName)}"
        android:supportsRtl="true"
        android:theme="@style/AppTheme"${appExtraAttributes}>
${manifestActivities}
    </application>
</manifest>
`)

  const usesMaterialTheme = ['materialButton', 'materialCard', 'tabLayout'].some((kind) => allWidgetKinds.has(kind))
  const appThemeParent = usesMaterialTheme ? 'Theme.MaterialComponents.DayNight.NoActionBar' : 'Theme.AppCompat.Light.NoActionBar'
  add('app/src/main/res/values/styles.xml', `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="${appThemeParent}" />
</resources>
`)

  const initialVariableEntries = Object.entries(project.variables ?? {})
    .map(([name, value]) => `        variables.put(${javaString(name)}, ${javaString(value)});`)
    .join('\n')
  add(`app/src/main/java/${packagePath}/AppState.java`, `package ${packageName};

import android.content.Context;
import android.content.SharedPreferences;

import java.util.HashMap;
import java.util.Map;

public final class AppState {
    private static final String PREFERENCES_NAME = "lobbydroid_app_state";
    public static final Map<String, String> variables = new HashMap<>();
    private static SharedPreferences preferences;

    static {
${initialVariableEntries}
    }

    public static synchronized void initialize(Context context) {
        preferences = context.getApplicationContext().getSharedPreferences(PREFERENCES_NAME, Context.MODE_PRIVATE);
        for (Map.Entry<String, ?> entry : preferences.getAll().entrySet()) {
            if (entry.getValue() instanceof String) {
                variables.put(entry.getKey(), (String) entry.getValue());
            }
        }
    }

    public static synchronized void setVariable(String name, String value) {
        String safeValue = value == null ? "" : value;
        variables.put(name, safeValue);
        if (preferences != null) {
            preferences.edit().putString(name, safeValue).apply();
        }
    }

    public static String getVariable(String name) {
        String value = variables.get(name);
        return value == null ? "" : value;
    }

    private AppState() {
    }
}
`)

  for (const [index, screen] of screens.entries()) {
    const className = classNamesByScreenId.get(screen.id)!
    const componentIds = makeComponentIds(screen.components ?? [])
    for (const component of screen.components ?? []) {
      const drawableId = componentIds.get(component.id)
      if (drawableId && (component.cornerRadius ?? 0) > 0 && component.background && component.background !== 'transparent') {
        add(`app/src/main/res/drawable/bg_${drawableId}.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n    <solid android:color="${validColor(component.background, '#FFFFFF')}" />\n    <corners android:radius="${Math.max(0, component.cornerRadius ?? 0)}dp" />\n</shape>\n`)
      }
    }
    add(`app/src/main/java/${packagePath}/${className}.java`, activitySource(packageName, className, screen, classNamesByScreenId, project.customEvents ?? [], project.programming))
    add(`app/src/main/res/layout/activity_${safeResourceName(screen.id)}.xml`, buildLayoutXml(screen))
  }

  add('tools/setup-android-sdk.ps1', powershellSdkSetup())
  add('local.properties.example', 'sdk.dir=C:/Users/YourUser/AppData/Local/Android/Sdk\n')
  add('.gitignore', `.gradle/
build/
app/build/
local.properties
*.iml
.idea/
.DS_Store
`)

  add('README-BUILD.md', `# Building ${appName}

This project was generated by LobbyDroid.

## Requirements

- JDK 17 through 23 (JDK 17 is recommended)
- Android SDK Platform 36
- Android SDK Build Tools 35.0.0
- Android SDK Platform Tools
- Internet access for the first Gradle build

## Set up the Android SDK (Windows)

Open PowerShell in this project folder and run:

\`\`\`powershell
Set-ExecutionPolicy -Scope Process Bypass
.\\tools\\setup-android-sdk.ps1
\`\`\`

The setup script downloads Google's official Android command-line tools, installs Platform Tools, Android API 36, and Build Tools 35.0.0, accepts the SDK licences interactively, and writes a machine-local \`local.properties\` file.

Alternatively, install Android Studio and select the SDK location configured by its SDK Manager.

## Build a debug APK

\`\`\`powershell
.\\gradlew.bat assembleDebug
\`\`\`

The APK is written to \`app/build/outputs/apk/debug/app-debug.apk\`.

## Open in Android Studio

Open this folder as an existing project. Android Studio will sync the Gradle project and use the SDK configured on your machine.

## Notes

- Generated Java and XML are a starting point and should be reviewed before release.
- Image components are emitted as visual placeholders until image assets are supported by the exporter.
- App variables are persisted locally with Android SharedPreferences. Structured databases and cloud synchronization require additional app-specific setup.
- The first build downloads the Gradle distribution and Android Gradle Plugin dependencies.
`)

  return files
}

const crcTable = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let crc = i
    for (let bit = 0; bit < 8; bit++) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1)
    table[i] = crc >>> 0
  }
  return table
})()

const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xffffffff
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const write16 = (view: DataView, offset: number, value: number) => view.setUint16(offset, value, true)
const write32 = (view: DataView, offset: number, value: number) => view.setUint32(offset, value >>> 0, true)

const concatBytes = (parts: Uint8Array[]): Uint8Array => {
  const total = parts.reduce((sum, part) => sum + part.byteLength, 0)
  const output = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    output.set(part, offset)
    offset += part.byteLength
  }
  return output
}

export const createAndroidProjectZip = (files: GeneratedAndroidFile[]): Blob => {
  const encoder = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let localOffset = 0
  const now = new Date()
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)
  const dosDate = ((Math.max(1980, now.getFullYear()) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()

  for (const file of files) {
    const name = encoder.encode(file.path.replace(/\\/g, '/'))
    const data = encoder.encode(file.content)
    const checksum = crc32(data)
    const localHeader = new Uint8Array(30 + name.length)
    const local = new DataView(localHeader.buffer)
    write32(local, 0, 0x04034b50)
    write16(local, 4, 20)
    write16(local, 6, 0x0800)
    write16(local, 8, 0)
    write16(local, 10, dosTime)
    write16(local, 12, dosDate)
    write32(local, 14, checksum)
    write32(local, 18, data.length)
    write32(local, 22, data.length)
    write16(local, 26, name.length)
    write16(local, 28, 0)
    localHeader.set(name, 30)
    localParts.push(localHeader, data)

    const centralHeader = new Uint8Array(46 + name.length)
    const central = new DataView(centralHeader.buffer)
    write32(central, 0, 0x02014b50)
    write16(central, 4, (3 << 8) | 20)
    write16(central, 6, 20)
    write16(central, 8, 0x0800)
    write16(central, 10, 0)
    write16(central, 12, dosTime)
    write16(central, 14, dosDate)
    write32(central, 16, checksum)
    write32(central, 20, data.length)
    write32(central, 24, data.length)
    write16(central, 28, name.length)
    write16(central, 30, 0)
    write16(central, 32, 0)
    write16(central, 34, 0)
    write16(central, 36, 0)
    const executable = file.path === 'gradlew' || file.path.endsWith('.sh')
    write32(central, 38, ((executable ? 0o100755 : 0o100644) << 16) >>> 0)
    write32(central, 42, localOffset)
    centralHeader.set(name, 46)
    centralParts.push(centralHeader)

    localOffset += localHeader.length + data.length
  }

  const centralDirectory = concatBytes(centralParts)
  const end = new Uint8Array(22)
  const endView = new DataView(end.buffer)
  write32(endView, 0, 0x06054b50)
  write16(endView, 4, 0)
  write16(endView, 6, 0)
  write16(endView, 8, files.length)
  write16(endView, 10, files.length)
  write32(endView, 12, centralDirectory.length)
  write32(endView, 16, localOffset)
  write16(endView, 20, 0)

  const zipBytes = concatBytes([...localParts, centralDirectory, end])
  const zipBuffer = new ArrayBuffer(zipBytes.byteLength)
  new Uint8Array(zipBuffer).set(zipBytes)
  return new Blob([zipBuffer], { type: 'application/zip' })
}
