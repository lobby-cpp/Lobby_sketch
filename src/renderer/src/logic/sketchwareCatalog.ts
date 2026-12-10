import type {
  BlockDefinition, BlockInputDefinition, BlockValueType, ComponentDefinition,
  EventDefinition, EventGroupDefinition, EventOwnerKind, ListenerTemplateDefinition,
  PaletteDefinition, ProgrammingProjectModel
} from './programmingModel'

export interface SketchwareCatalogFiles {
  blocks: unknown
  palettes: unknown
  components?: unknown
  events?: unknown
  listeners?: unknown
}

export interface SketchwareCatalogImportResult {
  palettes: PaletteDefinition[]
  blockDefinitions: BlockDefinition[]
  componentDefinitions: ComponentDefinition[]
  eventGroups: EventGroupDefinition[]
  eventDefinitions: EventDefinition[]
  listenerTemplates: ListenerTemplateDefinition[]
  warnings: string[]
}

type JsonRecord = Record<string, unknown>

const records = (value: unknown): JsonRecord[] =>
  Array.isArray(value) ? value.filter((item): item is JsonRecord => Boolean(item && typeof item === 'object' && !Array.isArray(item))) : []

const str = (value: unknown, fallback = ''): string => typeof value === 'string' ? value : value == null ? fallback : String(value)
const lines = (value: unknown): string[] => str(value).split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean)
const safeId = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item'
const color = (value: unknown, fallback: string): string => {
  const raw = str(value, fallback).trim()
  if (/^#[0-9a-f]{8}$/i.test(raw)) return '#' + raw.slice(3)
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw
  return fallback
}

const typeFromSketchware = (typeName: string, typeCode: string): BlockValueType => {
  if (typeCode === 's') return 'string'
  if (typeCode === 'd') return 'number'
  if (typeCode === 'b') return 'boolean'
  const normalized = typeName.toLowerCase()
  if (normalized === 'string' || normalized === 'charsequence') return 'string'
  if (['int', 'integer', 'long', 'float', 'double', 'short', 'byte'].includes(normalized)) return 'number'
  if (normalized === 'boolean') return 'boolean'
  const viewTypes = new Set([
    'view', 'layout', 'textview', 'button', 'edittext', 'imageview', 'recyclerview',
    'listview', 'gridview', 'cardview', 'viewpager', 'webview', 'videoview',
    'progressbar', 'seekbar', 'switch', 'checkbox', 'spinner', 'tablayout',
    'bottomnavigation', 'adview', 'swiperefreshlayout', 'textinputlayout',
    'ratingbar', 'datepicker', 'otpview', 'lottie', 'badgeview', 'codeview',
    'patternview', 'signinbutton', 'youtubeview'
  ])
  if (viewTypes.has(normalized) || normalized.endsWith('view')) return 'view'
  if (normalized === 'list' || normalized.startsWith('list<') || normalized === 'arraylist') return 'list'
  if (normalized === 'map' || normalized.startsWith('map<') || normalized === 'hashmap') return 'map'
  if (normalized === 'color' || normalized === 'colour' || normalized === 'char') return 'string'
  if (normalized === 'intent') return 'component'
  return typeName ? 'component' : 'any'
}

interface ParsedPlaceholder {
  id: string
  placeholder: string
  label: string
  dataType: BlockValueType
  typeName?: string
  inputOnly: boolean
}

const parseInputs = (spec: string, code: string, typeCode: string): BlockInputDefinition[] => {
  const parsed: ParsedPlaceholder[] = []
  const matcher = /%(s|d|b|m(?:\.([A-Za-z0-9_$<>.,]+))?)(\.inputOnly)?/g
  let match: RegExpExecArray | null
  while ((match = matcher.exec(spec)) !== null) {
    const token = match[1]
    const typeName = match[2] ?? ''
    const inputOnly = Boolean(match[3])
    const dataType: BlockValueType = token === 'd' ? 'number' : token === 'b' ? 'boolean' : token === 's' ? (inputOnly ? 'any' : 'string') : typeFromSketchware(typeName, '')
    parsed.push({
      id: 'arg' + (parsed.length + 1),
      placeholder: match[0],
      label: typeName || (token === 's' ? 'Value' : token === 'd' ? 'Number' : token === 'b' ? 'Boolean' : 'Input'),
      dataType,
      typeName: typeName || undefined,
      inputOnly
    })
  }
  const inputs: BlockInputDefinition[] = parsed.map((item) => ({
    id: item.id,
    name: item.id,
    label: item.label,
    kind: item.inputOnly ? 'field' : 'value',
    dataType: item.dataType,
    typeName: item.typeName,
    required: false,
    inputOnly: item.inputOnly
  }))
  const positions = [...code.matchAll(/%(\d+)\$s/g)].map((item) => Number(item[1]))
  const highest = positions.length ? Math.max(...positions) : 0
  for (let position = parsed.length + 1; position <= highest; position++) {
    inputs.push({
      id: 'stack' + (position - parsed.length),
      name: 'stack' + (position - parsed.length),
      label: 'Do ' + (position - parsed.length),
      kind: 'statement',
      dataType: 'void',
      required: false
    })
  }
  return inputs
}

const parseBlockType = (type: string, typeName: string): { kind: 'statement' | 'value'; outputType?: BlockValueType } => {
  if (['s', 'd', 'b', 'v', 'p'].includes(type)) {
    return { kind: 'value', outputType: typeFromSketchware(typeName, type) }
  }
  return { kind: 'statement' }
}

export const importSketchwareCatalog = (
  source: SketchwareCatalogFiles,
  current: ProgrammingProjectModel
): SketchwareCatalogImportResult => {
  const warnings: string[] = []
  const paletteRows = records(source.palettes)
  const blockRows = records(source.blocks)
  if (!paletteRows.length || !blockRows.length) throw new Error('Choose both palette.json and block.json to import the Sketchware block catalog.')

  const palettes: PaletteDefinition[] = paletteRows.map((item, index) => ({
    id: 'sketchware-palette-' + index,
    name: str(item.name, 'Palette ' + (index + 1)),
    description: 'Imported from the Sketchware block catalog.',
    color: color(item.color, '#69758A'),
    order: index,
    builtIn: true
  }))
  const paletteByOriginalIndex = new Map(palettes.map((item, index) => [String(index), item.id]))
  const referencedPaletteIndexes = [...new Set(blockRows.map((item) => str(item.palette, '0')))]
  for (const paletteIndex of referencedPaletteIndexes) {
    if (paletteByOriginalIndex.has(paletteIndex)) continue
    const order = Number(paletteIndex)
    const id = 'sketchware-palette-' + paletteIndex
    const placeholder: PaletteDefinition = {
      id,
      name: 'Uncatalogued palette ' + paletteIndex,
      description: 'This palette index is referenced by block.json but has no matching entry in palette.json.',
      color: '#69758A',
      order: Number.isFinite(order) ? order : palettes.length,
      builtIn: true
    }
    palettes.push(placeholder)
    paletteByOriginalIndex.set(paletteIndex, id)
    warnings.push('Palette index ' + paletteIndex + ' is missing from palette.json; a placeholder category was created so its blocks are not discarded.')
  }
  const componentRows = records(source.components)
  const importedComponents: ComponentDefinition[] = componentRows.map((item, index) => {
    const variableTypeName = str(item.varName, str(item.typeName)).trim()
    const additionalVariables = str(item.additionalVar)
    const validJavaType = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:<[^;{}]+>)?(?:\[\])?$/.test(variableTypeName)
    return {
      id: 'sketchware-component-' + safeId(str(item.name, 'component-' + index)) + '-' + index,
      name: str(item.name, 'Component ' + (index + 1)),
      componentId: Number(item.id) || index + 1,
      icon: str(item.icon),
      variableTypeName,
      typeName: str(item.typeName),
      buildClass: str(item.buildClass, str(item.class)),
      typeClass: str(item.class),
      description: str(item.description),
      documentUrl: str(item.url),
      additionalVariables,
      defineAdditionalVariables: '',
      imports: lines(item.imports),
      dependencies: [],
      variableDeclaration: validJavaType && !additionalVariables.includes('###') ? variableTypeName + ' ###;' : '',
      initializationTemplate: str(item.defineAdditionalVar),
      cleanupTemplate: '',
      blockIds: [],
      eventDefinitionIds: [],
      builtIn: true
    }
  })
  const components: ComponentDefinition[] = source.components === undefined ? current.componentDefinitions : importedComponents
  const componentByType = new Map<string, ComponentDefinition>()
  for (const component of components) {
    for (const key of [component.name, component.typeName, component.variableTypeName, component.buildClass]) {
      if (key) componentByType.set(key.toLowerCase(), component)
    }
  }

  const blockDefinitions: BlockDefinition[] = []
  blockRows.forEach((item, index) => {
    const type = str(item.type, ' ')
    if (type === 'h' || (!str(item.spec).trim() && !str(item.code).trim()) || (!type.trim() && !str(item.code).trim())) return
    const spec = str(item.spec)
    const code = str(item.code)
    const paletteIndex = str(item.palette, '0')
    const paletteId = paletteByOriginalIndex.get(paletteIndex)
    if (!paletteId) {
      warnings.push('Skipped block ' + str(item.name, String(index)) + ': palette index ' + paletteIndex + ' was not found.')
      return
    }
    const palette = palettes.find((entry) => entry.id === paletteId)!
    const parsedType = parseBlockType(type, str(item.typeName))
    const id = 'sketchware-block-' + safeId(str(item.name, 'block-' + index)) + '-' + index
    const inputs = parseInputs(spec, code, type)
    for (const input of inputs) {
      if (input.typeName && componentByType.has(input.typeName.toLowerCase())) input.dataType = 'component'
    }
    const requiredComponentIds = [...new Set(inputs
      .map((input) => input.typeName ? componentByType.get(input.typeName.toLowerCase())?.id : undefined)
      .filter((value): value is string => Boolean(value)))]
    const definition: BlockDefinition = {
      id,
      opcode: 'sketchware.' + safeId(str(item.name, 'block-' + index)) + '.' + index,
      paletteId,
      name: str(item.name, 'Block ' + (index + 1)),
      description: str(item.name),
      kind: parsedType.kind,
      color: color(item.color, palette.color),
      spec,
      inputs,
      outputType: parsedType.outputType,
      typeName: str(item.typeName) || undefined,
      sourceType: type,
      secondarySpec: str(item.spec2) || undefined,
      requiredComponentIds,
      previousStatement: parsedType.kind === 'statement',
      nextStatement: parsedType.kind === 'statement',
      codeTemplate: code,
      imports: [],
      dependencies: [],
      builtIn: true
    }
    blockDefinitions.push(definition)
  })
  for (const component of components) {
    component.blockIds = blockDefinitions.filter((definition) =>
      definition.inputs.some((input) => input.typeName && [component.name, component.typeName, component.variableTypeName].some((value) => value && input.typeName!.toLowerCase() === value.toLowerCase()))
    ).map((definition) => definition.id)
  }

  const eventRows = records(source.events)
  const groupMap = new Map<string, EventGroupDefinition>()
  const eventDefinitions: EventDefinition[] = []
  eventRows.forEach((item, index) => {
    const rawListener = str(item.listener).trim()
    const variable = str(item.var).trim()
    const listener = rawListener || variable || 'Custom'
    const component = componentByType.get(listener.toLowerCase()) ?? componentByType.get(variable.toLowerCase())
    const knownActivity = (!rawListener && (!variable || variable.toLowerCase().includes('activity'))) || ['activity', 'android.app.activity', 'actionbar'].includes(listener.toLowerCase())
    const knownWidget = ['view', 'scroll', 'touch', 'clickable', 'actionbar'].some((part) => listener.toLowerCase().includes(part))
    const ownerKind: EventOwnerKind = knownActivity ? 'activity' : knownWidget ? 'widget' : component || listener ? 'component' : 'custom'
    const groupId = 'sketchware-event-group-' + safeId(listener || 'custom')
    if (!groupMap.has(groupId)) {
      groupMap.set(groupId, {
        id: groupId,
        name: listener || 'Custom listeners',
        description: 'Imported event group from Sketchware.',
        ownerKind,
        ownerType: listener || variable || 'Custom',
        eventDefinitionIds: [],
        builtIn: true
      })
    }
    const id = 'sketchware-event-' + safeId(str(item.name, 'event-' + index)) + '-' + index
    const parameters = str(item.parameters).match(/%[sdb](?:\.[A-Za-z0-9_$]+)?/g) ?? []
    const definition: EventDefinition = {
      id,
      groupId,
      name: str(item.name, 'Event ' + (index + 1)),
      description: str(item.description),
      icon: str(item.icon),
      ownerType: variable || listener,
      parameters: parameters.map((parameter, parameterIndex) => ({
        id: 'parameter-' + parameterIndex,
        name: 'arg' + (parameterIndex + 1),
        dataType: parameter.startsWith('%d') ? 'number' : parameter.startsWith('%b') ? 'boolean' : 'string'
      })),
      spec: str(item.headerSpec),
      codeTemplate: str(item.code),
      imports: [],
      builtIn: true
    }
    eventDefinitions.push(definition)
    groupMap.get(groupId)!.eventDefinitionIds.push(id)
  })
  const importedEventGroups = [...groupMap.values()]
  const importedEventDefinitions = eventDefinitions
  const finalEventDefinitions = source.events === undefined ? current.eventDefinitions : importedEventDefinitions
  const eventGroups = source.events === undefined ? current.eventGroups : importedEventGroups
  for (const component of components) {
    component.eventDefinitionIds = finalEventDefinitions.filter((definition) =>
      definition.ownerType.toLowerCase() === component.name.toLowerCase()
      || definition.ownerType.toLowerCase() === component.typeName.toLowerCase()
      || definition.ownerType.toLowerCase() === component.variableTypeName.toLowerCase()
    ).map((definition) => definition.id)
  }

  const importedListenerTemplates: ListenerTemplateDefinition[] = records(source.listeners).map((item, index) => ({
    id: 'sketchware-listener-' + safeId(str(item.name, 'listener-' + index)) + '-' + index,
    name: str(item.name, 'Listener ' + (index + 1)),
    enabled: str(item.s, 'true') !== 'false',
    codeTemplate: str(item.code),
    imports: lines(item.imports),
    builtIn: true
  }))

  for (const group of eventGroups) {
    const listener = importedListenerTemplates.find((item) => item.name.toLowerCase() === group.name.toLowerCase())
    if (listener) group.listenerTemplateId = listener.id
  }

  const existingCustom = <T extends { id: string; builtIn?: boolean }>(items: T[]): T[] =>
    items.filter((item) => !item.id.startsWith('sketchware-') && !item.builtIn)
  const existingNonSketchware = <T extends { id: string }>(items: T[]): T[] =>
    items.filter((item) => !item.id.startsWith('sketchware-'))
  const customBlockDefinitions = existingCustom(current.blockDefinitions)
  const customBlockPaletteIds = new Set(customBlockDefinitions.map((definition) => definition.paletteId))
  const retainedPalettes = current.palettes.filter((item) =>
    !item.id.startsWith('sketchware-') && (!item.builtIn || customBlockPaletteIds.has(item.id))
  )
  const finalComponents = source.components === undefined
    ? current.componentDefinitions
    : [...existingCustom(current.componentDefinitions), ...importedComponents]
  const finalGroups = source.events === undefined
    ? current.eventGroups
    : [...existingNonSketchware(current.eventGroups), ...eventGroups]
  const finalEvents = source.events === undefined
    ? current.eventDefinitions
    : [...existingNonSketchware(current.eventDefinitions), ...finalEventDefinitions]
  const finalListenerTemplates = source.listeners === undefined
    ? current.listenerTemplates ?? []
    : [...existingCustom(current.listenerTemplates ?? []), ...importedListenerTemplates]
  return {
    palettes: [...retainedPalettes, ...palettes],
    blockDefinitions: [...customBlockDefinitions, ...blockDefinitions],
    componentDefinitions: finalComponents,
    eventGroups: finalGroups,
    eventDefinitions: finalEvents,
    listenerTemplates: finalListenerTemplates,
    warnings
  }
}
