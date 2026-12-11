export type BlockValueType = 'any' | 'void' | 'string' | 'number' | 'boolean' | 'component' | 'view' | 'list' | 'map'
import { androidExtraBlocks, androidExtraComponents, androidExtraEventGroups, androidExtraEvents, androidExtraPalettes } from './androidCatalog'
import type { LogicNode, ScreenEvent } from './eventRuntime'
export type BlockKind = 'statement' | 'value' | 'event'
export type BlockInputKind = 'field' | 'value' | 'statement'
export type EventOwnerKind = 'activity' | 'widget' | 'component' | 'custom'

export interface PaletteDefinition {
  id: string
  name: string
  description: string
  color: string
  order: number
  builtIn?: boolean
}

export interface BlockInputDefinition {
  id: string
  name: string
  label: string
  kind: BlockInputKind
  dataType: BlockValueType
  defaultValue?: string
  required?: boolean
  inputOnly?: boolean
  typeName?: string
  options?: string[]
}

export interface BlockDefinition {
  id: string
  opcode: string
  paletteId: string
  name: string
  description: string
  kind: BlockKind
  color: string
  spec: string
  inputs: BlockInputDefinition[]
  outputType?: BlockValueType
  typeName?: string
  sourceType?: string
  secondarySpec?: string
  requiredComponentIds?: string[]
  previousStatement: boolean
  nextStatement: boolean
  codeTemplate: string
  imports: string[]
  dependencies: string[]
  builtIn?: boolean
}

export interface BlockSpecToken {
  kind: 'text' | 'input'
  text: string
  placeholder?: string
  dataType?: BlockValueType
  typeName?: string
  inputOnly?: boolean
}

export interface ComponentDefinition {
  id: string
  name: string
  componentId: number
  icon: string
  variableTypeName: string
  typeName: string
  buildClass: string
  typeClass: string
  description: string
  documentUrl: string
  additionalVariables: string
  defineAdditionalVariables: string
  imports: string[]
  dependencies: string[]
  variableDeclaration: string
  initializationTemplate: string
  cleanupTemplate: string
  blockIds: string[]
  eventDefinitionIds: string[]
  permissions?: string[]
  builtIn?: boolean
}

export interface ActivityComponentInstance {
  id: string
  definitionId: string
  instanceName: string
  configuration: Record<string, string>
}

export interface EventParameterDefinition {
  id: string
  name: string
  dataType: BlockValueType
  description?: string
}

export interface EventGroupDefinition {
  id: string
  name: string
  description: string
  ownerKind: EventOwnerKind
  ownerType: string
  listenerTemplateId?: string
  eventDefinitionIds: string[]
  builtIn?: boolean
}

export interface EventDefinition {
  id: string
  groupId: string
  name: string
  description: string
  icon: string
  ownerType: string
  parameters: EventParameterDefinition[]
  spec: string
  codeTemplate: string
  imports: string[]
  dependencies?: string[]
  supportedComponentKinds?: string[]
  builtIn?: boolean
}

export interface EventInstance {
  id: string
  eventDefinitionId: string
  ownerId: string
  rootBlockId: string | null
}

export interface BlockInstance {
  id: string
  definitionId: string
  fields: Record<string, string>
  inputs: Record<string, string | null>
  nextId: string | null
  x: number
  y: number
  mutation: Record<string, string | number | boolean>
}

export interface CustomProcedureParameter {
  id: string
  name: string
  dataType: BlockValueType
  defaultValue?: string
}

export interface CustomProcedureDefinition {
  id: string
  name: string
  description: string
  parameters: CustomProcedureParameter[]
  returnType: BlockValueType
  rootBlockId: string | null
  blocks: Record<string, BlockInstance>
  createdAt: string
  updatedAt: string
}

export interface ActivityProgrammingState {
  activityId: string
  componentInstances: ActivityComponentInstance[]
  eventInstances: EventInstance[]
  blocks: Record<string, BlockInstance>
}

export interface ListenerTemplateDefinition {
  id: string
  name: string
  enabled: boolean
  codeTemplate: string
  imports: string[]
  builtIn?: boolean
}

export interface ProgrammingProjectModel {
  schemaVersion: 2
  palettes: PaletteDefinition[]
  blockDefinitions: BlockDefinition[]
  componentDefinitions: ComponentDefinition[]
  eventGroups: EventGroupDefinition[]
  eventDefinitions: EventDefinition[]
  listenerTemplates: ListenerTemplateDefinition[]
  activities: Record<string, ActivityProgrammingState>
  collections: CustomProcedureDefinition[]
}

export interface BlockValidationIssue {
  code: string
  message: string
  blockId?: string
  inputId?: string
}

export interface BlockCompilationResult {
  code: string
  imports: string[]
  errors: BlockValidationIssue[]
}

const makeId = (prefix: string) => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9)
const unique = (items: string[]) => [...new Set(items.map((item) => item.trim()).filter(Boolean))]

const palette = (id: string, name: string, color: string, order: number, description = ''): PaletteDefinition =>
  ({ id, name, color, order, description, builtIn: true })

const input = (
  id: string,
  label: string,
  kind: BlockInputKind,
  dataType: BlockValueType,
  defaultValue?: string,
  required = true
): BlockInputDefinition => ({ id, name: id, label, kind, dataType, defaultValue, required })

const block = (
  id: string,
  opcode: string,
  paletteId: string,
  name: string,
  kind: BlockKind,
  color: string,
  spec: string,
  inputs: BlockInputDefinition[],
  codeTemplate: string,
  outputType?: BlockValueType,
  imports: string[] = []
): BlockDefinition => ({
  id, opcode, paletteId, name, description: name, kind, color, spec, inputs, codeTemplate, outputType,
  previousStatement: kind === 'statement', nextStatement: kind === 'statement', imports, dependencies: [], builtIn: true
})

export const createDefaultProgrammingModel = (activityIds: Array<{ id: string; name?: string }> = []): ProgrammingProjectModel => {
  const palettes = [
    palette('control', 'Control', '#D99028', 0, 'Conditions and loops'),
    palette('text', 'Text', '#4C9BE8', 1, 'Text values and operations'),
    palette('number', 'Number', '#57A66B', 2, 'Numeric values'),
    palette('boolean', 'Boolean', '#D3A52B', 3, 'Boolean values'),
    palette('variables', 'Variables', '#E58A42', 4, 'Store and read values'),
    palette('view', 'View', '#12A88C', 5, 'Activity view operations'),
    palette('component', 'Component', '#8C63CB', 6, 'Operations provided by components'),
    palette('file', 'File', '#8B929E', 7, 'File and asset operations'),
    ...androidExtraPalettes
  ]
  const definitions: BlockDefinition[] = [
    block('control-if', 'control.if', 'control', 'if', 'statement', '#D99028', 'if %condition', [
      input('condition', 'Condition', 'value', 'boolean', 'true'),
      input('then', 'Do', 'statement', 'void', undefined, false)
    ], 'if ({{condition}}) {\n{{then}}\n}'),
    block('control-if-else', 'control.ifElse', 'control', 'if / else', 'statement', '#D99028', 'if %condition do %then else %otherwise', [
      input('condition', 'Condition', 'value', 'boolean', 'true'),
      input('then', 'Do', 'statement', 'void', undefined, false),
      input('otherwise', 'Else', 'statement', 'void', undefined, false)
    ], 'if ({{condition}}) {\n{{then}}\n} else {\n{{otherwise}}\n}'),
    block('control-repeat', 'control.repeat', 'control', 'repeat', 'statement', '#D99028', 'repeat %times times %body', [
      input('times', 'Times', 'value', 'number', '10'),
      input('body', 'Do', 'statement', 'void', undefined, false)
    ], 'for (int {{loopIndex}} = 0; {{loopIndex}} < {{times}}; {{loopIndex}}++) {\n{{body}}\n}'),
    block('control-while', 'control.while', 'control', 'while', 'statement', '#D99028', 'while %condition %body', [
      input('condition', 'Condition', 'value', 'boolean', 'true'),
      input('body', 'Do', 'statement', 'void', undefined, false)
    ], 'while ({{condition}}) {\n{{body}}\n}'),
    block('control-return', 'control.return', 'control', 'return', 'statement', '#D99028', 'return %value', [
      input('value', 'Value', 'value', 'any', 'null', false)
    ], 'return {{value}};'),
    block('text-literal', 'text.literal', 'text', 'text', 'value', '#4C9BE8', '%value', [
      input('value', 'Text', 'field', 'string', 'Hello')
    ], '{{value}}', 'string'),
    block('number-literal', 'number.literal', 'number', 'number', 'value', '#57A66B', '%value', [
      input('value', 'Number', 'field', 'number', '0')
    ], '{{value}}', 'number'),
    block('boolean-literal', 'boolean.literal', 'boolean', 'boolean', 'value', '#D3A52B', '%value', [
      input('value', 'Value', 'field', 'boolean', 'true')
    ], '{{value}}', 'boolean'),
    block('text-show-message', 'text.showMessage', 'text', 'show message', 'statement', '#4C9BE8', 'show message %message', [
      input('message', 'Message', 'value', 'string', 'Hello from LobbyDroid')
    ], 'android.widget.Toast.makeText(this, {{message}}, android.widget.Toast.LENGTH_SHORT).show();', undefined, ['android.widget.Toast']),
    block('variables-set', 'variables.set', 'variables', 'set variable', 'statement', '#E58A42', 'set %name to %value', [
      input('name', 'Variable name', 'field', 'any', 'myVariable'),
      input('value', 'Value', 'value', 'any', '""')
    ], '{{variableType}} {{name}} = {{value}};'),
    block('variables-get', 'variables.get', 'variables', 'get variable', 'value', '#E58A42', 'get %name', [
      input('name', 'Variable name', 'field', 'any', 'myVariable')
    ], '{{name}}', 'any'),
    block('view-set-text', 'view.setText', 'view', 'set text', 'statement', '#12A88C', 'set text of %view to %text', [
      input('view', 'View', 'field', 'view', 'textView1'),
      input('text', 'Text', 'value', 'string', 'Hello')
    ], '{{view}}.setText({{text}});'),
    block('component-call', 'component.call', 'component', 'component action', 'statement', '#8C63CB', 'call %component action %method', [
      input('component', 'Component', 'field', 'component', 'component1'),
      input('method', 'Method call', 'field', 'any', 'performAction()')
    ], '{{component}}.{{method}};'),
    ...androidExtraBlocks
  ]

  const eventGroups: EventGroupDefinition[] = [
    { id: 'events-activity', name: 'Activity events', description: 'Activity lifecycle and navigation callbacks', ownerKind: 'activity', ownerType: 'Activity', eventDefinitionIds: [], builtIn: true },
    { id: 'events-widget', name: 'Widget events', description: 'Events raised by standard Android views', ownerKind: 'widget', ownerType: 'View', eventDefinitionIds: [], builtIn: true },
    { id: 'events-component', name: 'Component events', description: 'Callbacks exposed by installed components', ownerKind: 'component', ownerType: 'Component', eventDefinitionIds: [], builtIn: true },
    ...androidExtraEventGroups
  ]
  const eventSpecs: Array<[string, string, string, string, string, EventOwnerKind, string, EventParameterDefinition[]]> = [
    ['activity-on-create', 'events-activity', 'onCreate', 'On activity create', 'protected void onCreate(android.os.Bundle savedInstanceState) {\n%s\n}', 'activity', 'Activity', [{ id: 'savedInstanceState', name: 'savedInstanceState', dataType: 'component' }]],
    ['activity-on-start', 'events-activity', 'onStart', 'On activity start', 'protected void onStart() {\n%s\n}', 'activity', 'Activity', []],
    ['activity-on-restart', 'events-activity', 'onRestart', 'On activity restart', 'protected void onRestart() {\n%s\n}', 'activity', 'Activity', []],
    ['activity-on-back-pressed', 'events-activity', 'onBackPressed', 'On back pressed', 'public void onBackPressed() {\n%s\n}', 'activity', 'Activity', []],
    ['activity-on-resume', 'events-activity', 'onResume', 'On activity resume', 'protected void onResume() {\n%s\n}', 'activity', 'Activity', []],
    ['activity-on-pause', 'events-activity', 'onPause', 'On activity pause', 'protected void onPause() {\n%s\n}', 'activity', 'Activity', []],
    ['activity-on-stop', 'events-activity', 'onStop', 'On activity stop', 'protected void onStop() {\n%s\n}', 'activity', 'Activity', []],
    ['activity-on-destroy', 'events-activity', 'onDestroy', 'On activity destroy', 'protected void onDestroy() {\n%s\n}', 'activity', 'Activity', []],
    ['widget-on-click', 'events-widget', 'onClick', 'On view click', '((android.view.View) {{owner}}).setOnClickListener(v -> {\n%s\n});', 'widget', 'View', [{ id: 'view', name: 'view', dataType: 'view' }]],
    ['widget-on-long-click', 'events-widget', 'onLongClick', 'On view long click', '((android.view.View) {{owner}}).setOnLongClickListener(v -> {\n%s\n    return true;\n});', 'widget', 'View', [{ id: 'view', name: 'view', dataType: 'view' }]],
    ['widget-on-touch', 'events-widget', 'onTouch', 'On view touch', '((android.view.View) {{owner}}).setOnTouchListener((v, event) -> {\n%s\n    return false;\n});', 'widget', 'View', [{ id: 'view', name: 'view', dataType: 'view' }]]
  ]
  const eventDefinitions: EventDefinition[] = [
    ...eventSpecs.map(([id, groupId, name, description, codeTemplate, ownerKind, ownerType, parameters]): EventDefinition => ({
      id, groupId, name, description, icon: ownerKind === 'activity' ? 'activity' : 'mouse-pointer-click', ownerType,
      parameters, spec: ownerKind === 'activity' ? '### ' + name.replace(/([A-Z])/g, ' $1').toLowerCase() : '### ' + name.toLowerCase(),
      codeTemplate, imports: [], builtIn: true
    })),
    ...androidExtraEvents
  ]
  eventGroups.forEach((group) => { group.eventDefinitionIds = eventDefinitions.filter((definition) => definition.groupId === group.id).map((definition) => definition.id) })
  const activities: Record<string, ActivityProgrammingState> = {}
  for (const item of activityIds) activities[item.id] = { activityId: item.id, componentInstances: [], eventInstances: [], blocks: {} }

  return {
    schemaVersion: 2,
    palettes,
    blockDefinitions: definitions,
    componentDefinitions: androidExtraComponents,
    eventGroups,
    eventDefinitions,
    listenerTemplates: [],
    activities,
    collections: []
  }
}

export const parseBlockSpec = (spec: string): BlockSpecToken[] => {
  const tokens: BlockSpecToken[] = []
  const matcher = /%(s|d|b|m(?:\.([A-Za-z0-9_$<>.,]+))?)(\.inputOnly)?/g
  let cursor = 0
  let match: RegExpExecArray | null
  while ((match = matcher.exec(spec)) !== null) {
    if (match.index > cursor) tokens.push({ kind: 'text', text: spec.slice(cursor, match.index) })
    const code = match[1]
    tokens.push({
      kind: 'input',
      text: match[0],
      placeholder: match[0],
      dataType: code === 's' ? 'string' : code === 'd' ? 'number' : code === 'b' ? 'boolean' : 'component',
      typeName: match[2],
      inputOnly: Boolean(match[3])
    })
    cursor = match.index + match[0].length
  }
  if (cursor < spec.length) tokens.push({ kind: 'text', text: spec.slice(cursor) })
  return tokens
}

export const createBlockInstance = (definition: BlockDefinition): BlockInstance => ({
  id: makeId('block'),
  definitionId: definition.id,
  fields: Object.fromEntries(definition.inputs.filter((item) => item.kind === 'field' || item.kind === 'value').map((item) => [item.id, item.defaultValue ?? ''])),
  inputs: Object.fromEntries(definition.inputs.filter((item) => item.kind !== 'field').map((item) => [item.id, null])),
  nextId: null,
  x: 80,
  y: 80,
  mutation: {}
})


const blockDefinition = (model: ProgrammingProjectModel, id: string): BlockDefinition | undefined =>
  model.blockDefinitions.find((definition) => definition.id === id)

const literalBlock = (model: ProgrammingProjectModel, value: string, type: 'string' | 'number' | 'boolean' = 'string'): BlockInstance | null => {
  const id = type === 'number' ? 'number-literal' : type === 'boolean' ? 'boolean-literal' : 'text-literal'
  const definition = blockDefinition(model, id)
  if (!definition) return null
  const instance = createBlockInstance(definition)
  instance.fields.value = value
  return instance
}

const attachValue = (model: ProgrammingProjectModel, instance: BlockInstance, inputId: string, value: string, type: 'string' | 'number' | 'boolean' = 'string', blocks: Record<string, BlockInstance> = {}) => {
  const literal = literalBlock(model, value, type)
  if (literal) {
    blocks[literal.id] = literal
    instance.inputs[inputId] = literal.id
  }
  return literal
}

const nodeToBlock = (model: ProgrammingProjectModel, node: LogicNode, blocks: Record<string, BlockInstance>): BlockInstance | null => {
  const numeric = (value: string) => /^-?\d+(?:\.\d+)?$/.test(value.trim())
  if (node.type === 'message') {
    const definition = blockDefinition(model, 'text-show-message')
    const instance = definition ? createBlockInstance(definition) : null
    if (instance) attachValue(model, instance, 'message', node.message || 'Button clicked!', 'string', blocks)
    return instance
  }
  if (node.type === 'set-variable') {
    const definition = blockDefinition(model, 'variables-set')
    const instance = definition ? createBlockInstance(definition) : null
    if (instance) {
      instance.fields.name = node.variableName || 'myVariable'
      attachValue(model, instance, 'value', node.value, numeric(node.value) ? 'number' : 'string', blocks)
    }
    return instance
  }
  if (node.type === 'set-text') {
    const definition = blockDefinition(model, 'view-set-text')
    const instance = definition ? createBlockInstance(definition) : null
    if (instance) {
      instance.fields.view = node.targetComponentId
      attachValue(model, instance, 'text', node.value, 'string', blocks)
    }
    return instance
  }
  if (node.type === 'set-visibility') {
    const definition = blockDefinition(model, 'android-view-set-visibility')
    const instance = definition ? createBlockInstance(definition) : null
    if (instance) {
      instance.fields.view = node.targetComponentId
      instance.fields.visibility = node.value === 'gone' ? 'View.GONE' : 'View.VISIBLE'
    }
    return instance
  }
  if (node.type === 'set-enabled') {
    const definition = blockDefinition(model, 'android-view-set-enabled')
    const instance = definition ? createBlockInstance(definition) : null
    if (instance) {
      instance.fields.view = node.targetComponentId
      attachValue(model, instance, 'enabled', node.value !== 'false' ? 'true' : 'false', 'boolean', blocks)
    }
    return instance
  }
  if (node.type === 'condition') {
    const definition = blockDefinition(model, 'control-if-else')
    const instance = definition ? createBlockInstance(definition) : null
    if (instance) attachValue(model, instance, 'condition', 'true', 'boolean', blocks)
    return instance
  }
  return null
}

const buildBlockChain = (
  model: ProgrammingProjectModel,
  event: ScreenEvent,
  nodeIds: string[],
  blocks: Record<string, BlockInstance>
): { headId: string | null; tailId: string | null } => {
  let headId: string | null = null
  let tailId: string | null = null
  const nodeBlockIds = new Map<string, string>()
  for (const nodeId of nodeIds) {
    const node = event.nodes.find((item) => item.id === nodeId)
    if (!node || node.type === 'event' || nodeBlockIds.has(nodeId)) continue
    let instance = nodeToBlock(model, node, blocks)
    if (!instance) continue
    if (node.type === 'condition') {
      const trueTarget = event.edges.find((edge) => edge.from === node.id && edge.port === 'true')?.to
      const falseTarget = event.edges.find((edge) => edge.from === node.id && edge.port === 'false')?.to
      const trueId = trueTarget ? (nodeBlockIds.get(trueTarget) ?? buildBlockChain(model, event, [trueTarget], blocks).headId) : null
      const falseId = falseTarget ? (nodeBlockIds.get(falseTarget) ?? buildBlockChain(model, event, [falseTarget], blocks).headId) : null
      if (trueId) {
        instance.inputs.then = trueId
        if (trueTarget) nodeBlockIds.set(trueTarget, trueId)
      }
      if (falseId) {
        instance.inputs.otherwise = falseId
        if (falseTarget) nodeBlockIds.set(falseTarget, falseId)
      }
    }
    blocks[instance.id] = instance
    nodeBlockIds.set(node.id, instance.id)
    if (!headId) headId = instance.id
    if (tailId) blocks[tailId].nextId = instance.id
    tailId = instance.id
  }
  return { headId, tailId }
}

export const migrateLegacyScreenEvents = (
  model: ProgrammingProjectModel,
  screenId: string,
  events: ScreenEvent[]
): ProgrammingProjectModel => {
  const activity = model.activities[screenId]
  if (!activity || activity.eventInstances.length > 0 || events.length === 0) return model
  const blocks: Record<string, BlockInstance> = { ...activity.blocks }
  const eventInstances: EventInstance[] = [...activity.eventInstances]
  for (const event of events) {
    const definition = model.eventDefinitions.find((item) => item.name === event.trigger)
      ?? (event.componentId ? model.eventDefinitions.find((item) => item.id === 'widget-on-click') : model.eventDefinitions.find((item) => item.id === 'activity-on-create'))
    if (!definition) continue
    const chain = buildBlockChain(model, event, event.nodes.filter((node) => node.type !== 'event').map((node) => node.id), blocks)
    let rootId = chain.headId
    if (!rootId) {
      const fallbackDefinition = blockDefinition(model, 'text-show-message')
      const fallback = fallbackDefinition ? createBlockInstance(fallbackDefinition) : null
      if (fallback) {
        attachValue(model, fallback, 'message', 'Legacy event migrated to blocks.', 'string', blocks)
        blocks[fallback.id] = fallback
        rootId = fallback.id
      }
    }
    if (rootId) eventInstances.push({ id: makeId('event-instance'), eventDefinitionId: definition.id, ownerId: event.componentId || screenId, rootBlockId: rootId })
  }
  if (eventInstances.length === activity.eventInstances.length) return model
  return { ...model, activities: { ...model.activities, [screenId]: { ...activity, eventInstances, blocks } } }
}

const normalizeStringArray = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

export const normalizeProgrammingModel = (
  value: unknown,
  activityIds: Array<{ id: string; name?: string }> = []
): ProgrammingProjectModel => {
  const defaults = createDefaultProgrammingModel(activityIds)
  if (!value || typeof value !== 'object') return defaults
  const raw = value as Partial<ProgrammingProjectModel>
  const byId = <T extends { id: string }>(items: unknown, fallback: T[]): T[] => {
    if (!Array.isArray(items)) return fallback
    const valid = items.filter((item): item is T => Boolean(item && typeof item === 'object' && typeof (item as T).id === 'string'))
    const rawById = new Map(valid.map((item) => [item.id, item]))
    const defaultsMerged = fallback.map((item) => ({ ...item, ...(rawById.get(item.id) ?? {}) }))
    const defaultIds = new Set(fallback.map((item) => item.id))
    return [...defaultsMerged, ...valid.filter((item) => !defaultIds.has(item.id))]
  }
  const normalizedActivities: Record<string, ActivityProgrammingState> = {}
  const rawActivities = raw.activities && typeof raw.activities === 'object' ? raw.activities : {}
  for (const item of activityIds) {
    const existing = (rawActivities as Record<string, any>)[item.id]
    normalizedActivities[item.id] = {
      activityId: item.id,
      componentInstances: Array.isArray(existing?.componentInstances) ? existing.componentInstances.filter((instance: any) => instance && typeof instance.id === 'string' && typeof instance.definitionId === 'string' && typeof instance.instanceName === 'string') : [],
      eventInstances: Array.isArray(existing?.eventInstances) ? existing.eventInstances.filter((instance: any) => instance && typeof instance.id === 'string' && typeof instance.eventDefinitionId === 'string' && typeof instance.ownerId === 'string').map((instance: any) => ({ ...instance, rootBlockId: typeof instance.rootBlockId === 'string' ? instance.rootBlockId : null })) : [],
      blocks: existing?.blocks && typeof existing.blocks === 'object' && !Array.isArray(existing.blocks) ? existing.blocks as Record<string, BlockInstance> : {}
    }
  }
  const componentDefinitions = byId(raw.componentDefinitions, defaults.componentDefinitions)
  const eventDefinitions = byId(raw.eventDefinitions, defaults.eventDefinitions)
  const eventGroups = byId(raw.eventGroups, defaults.eventGroups).map((group) => ({ ...group, eventDefinitionIds: normalizeStringArray(group.eventDefinitionIds) }))
  const knownEventIds = new Set(eventDefinitions.map((event) => event.id))
  for (const group of eventGroups) group.eventDefinitionIds = group.eventDefinitionIds.filter((id) => knownEventIds.has(id))
  const rawPaletteEntries = Array.isArray(raw.palettes) ? raw.palettes : []
  const hasSketchwareCatalog = rawPaletteEntries.some((item: any) => item && typeof item.id === 'string' && item.id.startsWith('sketchware-palette-'))
  const palettes = byId(raw.palettes, hasSketchwareCatalog ? [] : defaults.palettes)
  const paletteIds = new Set(palettes.map((item) => item.id))
  const blockDefinitions = byId(raw.blockDefinitions, hasSketchwareCatalog ? [] : defaults.blockDefinitions)
    .filter((item) => paletteIds.has(item.paletteId))
    .map((item) => ({ ...item, inputs: Array.isArray(item.inputs) ? item.inputs : [], imports: normalizeStringArray(item.imports), dependencies: normalizeStringArray(item.dependencies), requiredComponentIds: normalizeStringArray(item.requiredComponentIds) }))
  const listenerTemplates = byId(raw.listenerTemplates, defaults.listenerTemplates).map((item) => ({ ...item, imports: normalizeStringArray(item.imports) }))
  const collections = Array.isArray(raw.collections) ? raw.collections.filter((item: any) => item && typeof item.id === 'string' && typeof item.name === 'string').map((item: any) => ({
    ...item,
    parameters: Array.isArray(item.parameters) ? item.parameters : [],
    blocks: item.blocks && typeof item.blocks === 'object' ? item.blocks : {},
    rootBlockId: typeof item.rootBlockId === 'string' ? item.rootBlockId : null
  })) : []
  return {
    schemaVersion: 2,
    palettes,
    blockDefinitions,
    componentDefinitions,
    eventGroups,
    eventDefinitions,
    listenerTemplates,
    activities: normalizedActivities,
    collections
  }
}

export const validateBlockWorkspace = (
  rootBlockId: string | null,
  blocks: Record<string, BlockInstance>,
  definitions: BlockDefinition[]
): BlockValidationIssue[] => {
  const issues: BlockValidationIssue[] = []
  const definitionById = new Map(definitions.map((item) => [item.id, item]))
  const parentByChild = new Map<string, string>()
  const visiting = new Set<string>()
  const visited = new Set<string>()

  const visit = (blockId: string, parentId?: string, expectedType?: BlockValueType, expectedKind?: BlockInputKind) => {
    const instance = blocks[blockId]
    if (!instance) {
      issues.push({ code: 'missing-block', message: 'A connection points to a block that does not exist.', blockId: parentId })
      return
    }
    if (parentId) {
      const previous = parentByChild.get(blockId)
      if (previous && previous !== parentId) issues.push({ code: 'multiple-parents', message: 'A block cannot be connected to more than one input.', blockId })
      parentByChild.set(blockId, parentId)
    }
    if (visiting.has(blockId)) {
      issues.push({ code: 'cycle', message: 'A connection cycle was found. Use a loop block instead of connecting a block back to itself.', blockId })
      return
    }
    if (visited.has(blockId)) return
    visiting.add(blockId)
    const definition = definitionById.get(instance.definitionId)
    if (!definition) {
      issues.push({ code: 'unknown-definition', message: 'This block uses a definition that no longer exists.', blockId })
      visiting.delete(blockId)
      return
    }
    if (expectedKind === 'statement' && definition.kind !== 'statement') issues.push({ code: 'wrong-kind', message: 'A value block cannot be connected to a statement input.', blockId, inputId: parentId })
    if (expectedKind === 'value' && definition.kind !== 'value') issues.push({ code: 'wrong-kind', message: 'A statement block cannot be connected to a value input.', blockId, inputId: parentId })
    if (expectedType && expectedType !== 'any' && definition.outputType && definition.outputType !== expectedType && definition.outputType !== 'any') {
      issues.push({ code: 'type-mismatch', message: 'Expected ' + expectedType + ' but received ' + definition.outputType + '.', blockId, inputId: parentId })
    }
    for (const inputDefinition of definition.inputs) {
      const childId = instance.inputs[inputDefinition.id]
      if (inputDefinition.kind !== 'field' && inputDefinition.required && !childId && !inputDefinition.defaultValue) issues.push({ code: 'missing-input', message: 'Connect a value or statement to "' + inputDefinition.label + '".', blockId, inputId: inputDefinition.id })
      if (childId) visit(childId, blockId, inputDefinition.dataType, inputDefinition.kind)
    }
    if (instance.nextId) {
      if (!definition.nextStatement) issues.push({ code: 'no-next-connection', message: 'This block does not accept a following statement.', blockId })
      else visit(instance.nextId, blockId, 'void', 'statement')
    }
    visiting.delete(blockId)
    visited.add(blockId)
  }

  if (rootBlockId) visit(rootBlockId)
  return issues
}

const javaString = (value: string) => '"' + value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t') + '"'
const javaIdentifier = (value: string, fallback = 'value') => {
  const cleaned = value.replace(/[^A-Za-z0-9_$]/g, '_')
  return /^[A-Za-z_$]/.test(cleaned) ? cleaned : fallback
}

export const compileBlockWorkspace = (
  rootBlockId: string | null,
  blocks: Record<string, BlockInstance>,
  definitions: BlockDefinition[]
): BlockCompilationResult => {
  const errors = validateBlockWorkspace(rootBlockId, blocks, definitions)
  const imports = new Set<string>()
  const definitionById = new Map(definitions.map((item) => [item.id, item]))
  const compiling = new Set<string>()
  const compileExpression = (blockId: string): string => {
    if (compiling.has(blockId)) return '/* cyclic expression */ null'
    const instance = blocks[blockId]
    const definition = instance && definitionById.get(instance.definitionId)
    if (!instance || !definition) return 'null'
    compiling.add(blockId)
    definition.imports.forEach((item) => imports.add(item))
    const values: Record<string, string> = {}
    for (const item of definition.inputs) {
      const childId = instance.inputs[item.id]
      if (item.kind === 'value' && childId) values[item.id] = compileExpression(childId)
      else values[item.id] = compileField(item, instance.fields[item.id] ?? item.defaultValue ?? '')
    }
    const output = applyTemplate(definition.codeTemplate, values, definition.inputs.map((item) => values[item.id] ?? ''))
    compiling.delete(blockId)
    return output.trim() || 'null'
  }
  const compileStack = (rootId: string | null, depth = 0): string => {
    if (!rootId || depth > 100) return ''
    const lines: string[] = []
    const chainSeen = new Set<string>()
    let currentId: string | null = rootId
    while (currentId) {
      if (chainSeen.has(currentId)) {
        errors.push({ code: 'cycle', message: 'A statement chain contains a cycle.', blockId: currentId })
        break
      }
      chainSeen.add(currentId)
      const instance: BlockInstance | undefined = blocks[currentId]
      const definition: BlockDefinition | undefined = instance ? definitionById.get(instance.definitionId) : undefined
      if (!instance || !definition) break
      definition.imports.forEach((item) => imports.add(item))
      const values: Record<string, string> = {}
      for (const item of definition.inputs) {
        const childId = instance.inputs[item.id]
        if (item.kind === 'statement') values[item.id] = compileStack(childId, depth + 1)
        else if (item.kind === 'value' && childId) values[item.id] = compileExpression(childId)
        else values[item.id] = compileField(item, instance.fields[item.id] ?? item.defaultValue ?? '')
      }
      values.loopIndex = javaIdentifier('repeatIndex_' + instance.id.replace(/[^a-zA-Z0-9]/g, '_'))
      values.variableType = 'Object'
      lines.push(applyTemplate(definition.codeTemplate, values, definition.inputs.map((item) => values[item.id] ?? '')))
      currentId = instance.nextId
    }
    return lines.filter(Boolean).map((line) => line.split('\n').map((part) => '  '.repeat(depth + 1) + part).join('\n')).join('\n')
  }
  const code = compileStack(rootBlockId).trim()
  return { code, imports: [...imports].sort(), errors }
}

const compileField = (definition: BlockInputDefinition, value: string): string => {
  if (definition.dataType === 'string') return javaString(value)
  if (definition.dataType === 'number') return /^-?\d+(?:\.\d+)?$/.test(value.trim()) ? value.trim() : '0'
  if (definition.dataType === 'boolean') return value === 'false' ? 'false' : 'true'
  if (definition.dataType === 'component' || definition.dataType === 'view') return javaIdentifier(value)
  return value || 'null'
}

export const applyCodeTemplate = (
  template: string,
  values: Record<string, string>,
  positionalValues: string[] = []
): string => {
  let result = template
  for (const [key, value] of Object.entries(values)) result = result.replaceAll('{{' + key + '}}', value)
  // Sketchware-compatible positional placeholders: %1$s, %2$s, ...
  result = result.replace(/%(\d+)\$s/g, (placeholder, indexText: string) => {
    const index = Number(indexText) - 1
    return Number.isInteger(index) && index >= 0 && index < positionalValues.length
      ? positionalValues[index]
      : placeholder
  })
  let sequentialIndex = 0
  result = result.replace(/%s/g, (placeholder) => {
    if (sequentialIndex >= positionalValues.length) return placeholder
    return positionalValues[sequentialIndex++]
  })
  return result
}

const applyTemplate = applyCodeTemplate

export const compileEventTemplate = (definition: EventDefinition, body: string, owner = 'this'): string => {
  let template = definition.codeTemplate
  if (template.includes('{{owner}}')) template = template.replaceAll('{{owner}}', owner)
  template = template.replaceAll('###', owner)
  if (template.includes('{{body}}')) return template.replaceAll('{{body}}', body)
  return template.replace(/%S|%s/, body)
}

export interface ResolvedComponentRequirements {
  imports: string[]
  dependencies: string[]
  declarations: string[]
  initialization: string[]
  cleanup: string[]
  permissions: string[]
}

export const resolveComponentRequirements = (
  instances: ActivityComponentInstance[],
  definitions: ComponentDefinition[]
): ResolvedComponentRequirements => {
  const byId = new Map(definitions.map((item) => [item.id, item]))
  const imports = new Set<string>()
  const dependencies = new Set<string>()
  const permissions = new Set<string>()
  const declarations: string[] = []
  const initialization: string[] = []
  const cleanup: string[] = []
  for (const instance of instances) {
    const definition = byId.get(instance.definitionId)
    if (!definition) continue
    definition.imports.forEach((item) => imports.add(item))
    definition.dependencies.forEach((item) => dependencies.add(item))
    ;(definition.permissions ?? []).forEach((item) => permissions.add(item))
    const rawVariableType = definition.variableTypeName.split('<')[0].trim()
    if (/^[a-z][A-Za-z0-9_$]*(\.[A-Za-z_$][A-Za-z0-9_$]*)+$/.test(rawVariableType) && !rawVariableType.startsWith('java.lang.')) {
      imports.add(rawVariableType)
    }
    const values = { instanceName: javaIdentifier(instance.instanceName), variableTypeName: definition.variableTypeName, typeName: definition.typeName, buildClass: definition.buildClass, ...instance.configuration }
    const positional = [values.instanceName, values.variableTypeName, values.typeName, values.buildClass, ...Object.values(instance.configuration)]
    if (definition.variableDeclaration.trim()) declarations.push(applyTemplate(definition.variableDeclaration, values, positional).replaceAll('###', values.instanceName))
    if (definition.additionalVariables.trim()) declarations.push(applyTemplate(definition.additionalVariables, values, positional).replaceAll('###', values.instanceName))
    if (definition.defineAdditionalVariables.trim()) declarations.push(applyTemplate(definition.defineAdditionalVariables, values, positional).replaceAll('###', values.instanceName))
    if (definition.initializationTemplate.trim()) initialization.push(applyTemplate(definition.initializationTemplate, values, positional).replaceAll('###', values.instanceName))
    if (definition.cleanupTemplate.trim()) cleanup.push(applyTemplate(definition.cleanupTemplate, values, positional).replaceAll('###', values.instanceName))
  }
  return { imports: [...imports].sort(), dependencies: [...dependencies].sort(), permissions: [...permissions].sort(), declarations, initialization, cleanup }
}
