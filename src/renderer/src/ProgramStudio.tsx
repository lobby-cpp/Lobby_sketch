import { Fragment, useEffect, useState, type ReactNode } from 'react'
import {
  Activity, ArrowDown, ArrowUp, Blocks, Braces, ChevronRight, Component as ComponentIcon,
  FileCode2, Layers3, Plus, Save, Trash2, Upload, Workflow, X
} from 'lucide-react'
import {
  compileBlockWorkspace, compileEventTemplate, createBlockInstance, parseBlockSpec,
  resolveComponentRequirements, validateBlockWorkspace,
  type ActivityComponentInstance, type ActivityProgrammingState, type BlockDefinition,
  type BlockInputDefinition, type BlockInstance, type BlockValueType, type ComponentDefinition,
  type CustomProcedureDefinition, type EventDefinition, type EventGroupDefinition,
  type EventOwnerKind, type EventInstance, type ProgrammingProjectModel
} from './logic/programmingModel'
import './programmingStudio.css'
import { importSketchwareCatalog } from './logic/sketchwareCatalog'

type StudioSection = 'palettes' | 'blocks' | 'components' | 'events' | 'collections' | 'workspace'

interface ScreenComponentRef {
  id: string
  androidId?: string
  kind: string
  text: string
}

interface ProgramStudioProps {
  model: ProgrammingProjectModel
  activityId: string
  activityName: string
  screenComponents: ScreenComponentRef[]
  onChange: (model: ProgrammingProjectModel) => void
  onOpenGeneratedCode: () => void
}

const emptyBlock = (paletteId: string, color: string): BlockDefinition => ({
  id: 'block-' + Date.now().toString(36),
  opcode: 'custom.block',
  paletteId,
  name: 'New block',
  description: '',
  kind: 'statement',
  color,
  spec: 'do something',
  inputs: [],
  previousStatement: true,
  nextStatement: true,
  codeTemplate: '',
  imports: [],
  dependencies: []
})

const emptyComponent = (): ComponentDefinition => ({
  id: 'component-' + Date.now().toString(36),
  name: 'New component',
  componentId: Date.now() % 100000,
  icon: '',
  variableTypeName: '',
  typeName: '',
  buildClass: '',
  typeClass: '',
  description: '',
  documentUrl: '',
  additionalVariables: '',
  defineAdditionalVariables: '',
  imports: [],
  dependencies: [],
  variableDeclaration: '',
  initializationTemplate: '',
  cleanupTemplate: '',
  blockIds: [],
  eventDefinitionIds: []
})

const emptyEvent = (groupId: string): EventDefinition => ({
  id: 'event-' + Date.now().toString(36),
  groupId,
  name: 'onCustomEvent',
  description: '',
  icon: 'radio',
  ownerType: 'Component',
  parameters: [],
  spec: '### on custom event',
  codeTemplate: 'public void onCustomEvent() {\n%s\n}',
  imports: []
})

const valueTypes: BlockValueType[] = ['any', 'string', 'number', 'boolean', 'component', 'view', 'list', 'map', 'void']

const splitLines = (value: string) => value.split('\n').map((item) => item.trim()).filter(Boolean)
const titleCase = (value: string) => value.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())
const fieldLabel = (label: string, value: string, onChange: (value: string) => void, multiline = false) => (
  <label className="ps-field"><span>{label}</span>{multiline
    ? <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={4} />
    : <input value={value} onChange={(event) => onChange(event.target.value)} />}</label>
)

export default function ProgramStudio({ model, activityId, activityName, screenComponents, onChange, onOpenGeneratedCode }: ProgramStudioProps) {
  const [section, setSection] = useState<StudioSection>('workspace')
  const [selectedPaletteId, setSelectedPaletteId] = useState(model.palettes[0]?.id ?? '')
  const [workspaceBlockSearch, setWorkspaceBlockSearch] = useState('')
  const [selectedBlockId, setSelectedBlockId] = useState(model.blockDefinitions[0]?.id ?? '')
  const [blockDraft, setBlockDraft] = useState<BlockDefinition>(() => model.blockDefinitions[0] ?? emptyBlock(model.palettes[0]?.id ?? '', '#4C9BE8'))
  const [selectedComponentId, setSelectedComponentId] = useState(model.componentDefinitions[0]?.id ?? '')
  const [componentDraft, setComponentDraft] = useState<ComponentDefinition>(() => model.componentDefinitions[0] ?? emptyComponent())
  const [selectedGroupId, setSelectedGroupId] = useState(model.eventGroups[0]?.id ?? '')
  const [selectedEventDefinitionId, setSelectedEventDefinitionId] = useState(model.eventDefinitions[0]?.id ?? '')
  const [eventDraft, setEventDraft] = useState<EventDefinition>(() => model.eventDefinitions[0] ?? emptyEvent(model.eventGroups[0]?.id ?? ''))
  const [selectedProcedureId, setSelectedProcedureId] = useState(model.collections[0]?.id ?? '')
  const [procedureName, setProcedureName] = useState('')
  const [procedureDescription, setProcedureDescription] = useState('')
  const [procedureParameters, setProcedureParameters] = useState('')
  const [procedureReturnType, setProcedureReturnType] = useState<BlockValueType>('void')
  const [procedureBlockToAdd, setProcedureBlockToAdd] = useState('')
  const [newPaletteName, setNewPaletteName] = useState('')
  const [newPaletteColor, setNewPaletteColor] = useState('#8C63CB')
  const [componentToAdd, setComponentToAdd] = useState('')
  const [eventToAdd, setEventToAdd] = useState('')
  const [eventOwnerToAdd, setEventOwnerToAdd] = useState('')
  const [blockToAdd, setBlockToAdd] = useState('')
  const [notice, setNotice] = useState('')

  const activity: ActivityProgrammingState = model.activities[activityId] ?? {
    activityId, componentInstances: [], eventInstances: [], blocks: {}
  }
  useEffect(() => {
    if (!model.palettes.some((item) => item.id === selectedPaletteId)) {
      setSelectedPaletteId(model.palettes[0]?.id ?? '')
    }
  }, [model.palettes, selectedPaletteId])
  const selectedPalette = model.palettes.find((item) => item.id === selectedPaletteId) ?? model.palettes[0]
  const visibleWorkspacePalettes = model.palettes
    .filter((palette) => palette.id === selectedPaletteId)
    .slice()
    .sort((a, b) => a.order - b.order)
  const missingComponentNames = (definition: BlockDefinition) => {
    const providerIds = model.componentDefinitions.filter((component) => component.blockIds.includes(definition.id)).map((component) => component.id)
    const requiredIds = [...new Set([...(definition.requiredComponentIds ?? []), ...providerIds])]
    return requiredIds.filter((id) => !installedComponentIds.has(id)).map((id) => model.componentDefinitions.find((item) => item.id === id)?.name ?? id)
  }
  const blockUnavailableReason = (definition: BlockDefinition) => {
    const missing = missingComponentNames(definition)
    return missing.length ? 'Add component first: ' + missing.join(', ') : ''
  }
  const selectedBlock = model.blockDefinitions.find((item) => item.id === selectedBlockId)
  const selectedComponent = model.componentDefinitions.find((item) => item.id === selectedComponentId)
  const selectedGroup = model.eventGroups.find((item) => item.id === selectedGroupId) ?? model.eventGroups[0]
  const selectedEventDefinition = model.eventDefinitions.find((item) => item.id === selectedEventDefinitionId)
  const selectedProcedure = model.collections.find((item) => item.id === selectedProcedureId)
  const eventInstances = activity.eventInstances
  const [workspaceEventId, setWorkspaceEventId] = useState(eventInstances[0]?.id ?? '')
  const selectedEventInstance = eventInstances.find((item) => item.id === workspaceEventId) ?? eventInstances[0]
  const selectedEventDef = selectedEventInstance
    ? model.eventDefinitions.find((item) => item.id === selectedEventInstance.eventDefinitionId)
    : undefined
  const selectedEventOwnerName = selectedEventInstance
    ? (model.eventGroups.find((group) => group.id === selectedEventDef?.groupId)?.ownerKind === 'activity'
      ? activityName
      : screenComponents.find((item) => item.id === selectedEventInstance.ownerId)?.androidId
        || screenComponents.find((item) => item.id === selectedEventInstance.ownerId)?.text
        || activity.componentInstances.find((item) => item.id === selectedEventInstance.ownerId)?.instanceName
        || selectedEventInstance.ownerId)
    : activityName
  const resolvedEventSpec = selectedEventDef?.spec.replaceAll('###', selectedEventOwnerName) ?? ''
  const selectedEventBlocks = activity.blocks
  const compiled = compileBlockWorkspace(selectedEventInstance?.rootBlockId ?? null, selectedEventBlocks, model.blockDefinitions)
  const eventCode = selectedEventDef ? compileEventTemplate(selectedEventDef, compiled.code, selectedEventInstance?.ownerId ?? 'this') : ''
  const componentRequirements = resolveComponentRequirements(activity.componentInstances, model.componentDefinitions)
  const installedComponentIds = new Set(activity.componentInstances.map((instance) => instance.definitionId))
  const blockProviderIds = (blockId: string) => model.componentDefinitions.filter((component) => component.blockIds.includes(blockId)).map((component) => component.id)
  const availableBlockDefinitions = model.blockDefinitions.filter((definition) => {
    const required = [...new Set([...(definition.requiredComponentIds ?? []), ...blockProviderIds(definition.id)])]
    return required.length === 0 || required.every((componentId) => installedComponentIds.has(componentId))
  })

  const commit = (next: ProgrammingProjectModel) => onChange(next)
  const updateActivity = (updater: (current: ActivityProgrammingState) => ActivityProgrammingState) => {
    commit({ ...model, activities: { ...model.activities, [activityId]: updater(activity) } })
  }
  const updatePalette = (id: string, patch: Partial<ProgrammingProjectModel['palettes'][number]>) => {
    commit({ ...model, palettes: model.palettes.map((item) => item.id === id ? { ...item, ...patch } : item) })
  }
  const updateBlockDefinition = (id: string, patch: Partial<BlockDefinition>) => {
    commit({ ...model, blockDefinitions: model.blockDefinitions.map((item) => item.id === id ? { ...item, ...patch } : item) })
  }
  const selectBlock = (item: BlockDefinition) => {
    setSelectedBlockId(item.id)
    setBlockDraft({ ...item, inputs: item.inputs.map((input) => ({ ...input })) })
  }
  const startNewBlock = () => {
    const draft = emptyBlock(selectedPalette?.id ?? model.palettes[0]?.id ?? '', selectedPalette?.color ?? '#4C9BE8')
    setSelectedBlockId(draft.id)
    setBlockDraft(draft)
    setSection('blocks')
  }
  const saveBlock = () => {
    const name = blockDraft.name.trim()
    if (!name || !blockDraft.paletteId || !model.palettes.some((item) => item.id === blockDraft.paletteId)) {
      setNotice('Give the block a name and choose a palette.')
      return
    }
    const exists = model.blockDefinitions.some((item) => item.id === blockDraft.id)
    const saved = {
      ...blockDraft,
      name,
      opcode: blockDraft.opcode.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '.'),
      imports: splitLines(blockDraft.imports.join('\n')),
      dependencies: splitLines(blockDraft.dependencies.join('\n'))
    }
    commit({ ...model, blockDefinitions: exists
      ? model.blockDefinitions.map((item) => item.id === saved.id ? saved : item)
      : [...model.blockDefinitions, saved] })
    setSelectedBlockId(saved.id)
    setBlockDraft(saved)
    setNotice('Block definition saved.')
  }
  const addInputFromSpec = () => {
    const parsed = parseBlockSpec(blockDraft.spec).filter((token) => token.kind === 'input')
    const nextInputs = parsed.map((token, index): BlockInputDefinition => ({
      id: 'arg' + (index + 1),
      name: 'arg' + (index + 1),
      label: token.typeName ? titleCase(token.typeName) : token.dataType === 'number' ? 'Number' : token.dataType === 'boolean' ? 'Boolean' : 'Value',
      kind: token.inputOnly ? 'field' : 'value',
      dataType: token.dataType ?? 'any',
      typeName: token.typeName,
      inputOnly: token.inputOnly,
      defaultValue: '',
      required: false
    }))
    setBlockDraft({ ...blockDraft, inputs: nextInputs })
  }

  const addPalette = () => {
    const name = newPaletteName.trim()
    if (!name) return
    const id = 'palette-' + Date.now().toString(36)
    commit({ ...model, palettes: [...model.palettes, { id, name, description: '', color: newPaletteColor, order: model.palettes.length }] })
    setSelectedPaletteId(id)
    setNewPaletteName('')
    setNotice('Palette created.')
  }
  const selectComponent = (item: ComponentDefinition) => {
    setSelectedComponentId(item.id)
    setComponentDraft({ ...item })
  }
  const startNewComponent = () => {
    const draft = emptyComponent()
    setSelectedComponentId(draft.id)
    setComponentDraft(draft)
  }
  const saveComponent = () => {
    if (!componentDraft.name.trim()) {
      setNotice('Enter a component name.')
      return
    }
    const exists = model.componentDefinitions.some((item) => item.id === componentDraft.id)
    const saved = {
      ...componentDraft,
      name: componentDraft.name.trim(),
      imports: splitLines(componentDraft.imports.join('\n')),
      dependencies: splitLines(componentDraft.dependencies.join('\n')),
      blockIds: componentDraft.blockIds.filter((id) => model.blockDefinitions.some((block) => block.id === id)),
      eventDefinitionIds: componentDraft.eventDefinitionIds.filter((id) => model.eventDefinitions.some((event) => event.id === id))
    }
    commit({ ...model, componentDefinitions: exists
      ? model.componentDefinitions.map((item) => item.id === saved.id ? saved : item)
      : [...model.componentDefinitions, saved] })
    setSelectedComponentId(saved.id)
    setComponentDraft(saved)
    setNotice('Component definition saved.')
  }
  const addComponentInstance = () => {
    const definition = model.componentDefinitions.find((item) => item.id === componentToAdd)
    if (!definition) return
    const baseName = definition.name.charAt(0).toLowerCase() + definition.name.slice(1)
    const used = new Set(activity.componentInstances.map((item) => item.instanceName))
    let instanceName = baseName || 'component'
    let suffix = 2
    while (used.has(instanceName)) instanceName = baseName + suffix++
    const instance: ActivityComponentInstance = {
      id: 'component-instance-' + Date.now().toString(36),
      definitionId: definition.id,
      instanceName,
      configuration: {}
    }
    updateActivity((current) => ({ ...current, componentInstances: [...current.componentInstances, instance] }))
    setNotice(instanceName + ' added to ' + activityName + '.')
  }
  const selectEventDefinition = (item: EventDefinition) => {
    setSelectedEventDefinitionId(item.id)
    setEventDraft({ ...item, parameters: item.parameters.map((parameter) => ({ ...parameter })) })
  }
  const startNewEvent = () => {
    const groupId = selectedGroup?.id ?? model.eventGroups[0]?.id ?? ''
    const draft = emptyEvent(groupId)
    setSelectedEventDefinitionId(draft.id)
    setEventDraft(draft)
    setSection('events')
  }
  const saveEventDefinition = () => {
    if (!eventDraft.name.trim() || !model.eventGroups.some((group) => group.id === eventDraft.groupId)) {
      setNotice('Enter an event name and choose an event group.')
      return
    }
    const exists = model.eventDefinitions.some((item) => item.id === eventDraft.id)
    const saved = { ...eventDraft, name: eventDraft.name.trim(), imports: splitLines(eventDraft.imports.join('\n')) }
    const groups = model.eventGroups.map((group) => ({
      ...group,
      eventDefinitionIds: saved.groupId === group.id
        ? [...new Set([...group.eventDefinitionIds.filter((id) => id !== saved.id), saved.id])]
        : group.eventDefinitionIds.filter((id) => id !== saved.id)
    }))
    commit({
      ...model,
      eventGroups: groups,
      eventDefinitions: exists
        ? model.eventDefinitions.map((item) => item.id === saved.id ? saved : item)
        : [...model.eventDefinitions, saved]
    })
    setSelectedEventDefinitionId(saved.id)
    setEventDraft(saved)
    setNotice('Event definition saved.')
  }
  const addEventGroup = () => {
    const group: EventGroupDefinition = {
      id: 'event-group-' + Date.now().toString(36),
      name: 'New event group',
      description: '',
      ownerKind: 'component',
      ownerType: 'Component',
      eventDefinitionIds: []
    }
    commit({ ...model, eventGroups: [...model.eventGroups, group] })
    setSelectedGroupId(group.id)
  }
  const addEventInstance = () => {
    const definition = model.eventDefinitions.find((item) => item.id === eventToAdd)
    if (!definition) return
    const group = model.eventGroups.find((item) => item.id === definition.groupId)
    let ownerId = activityId
    if (group?.ownerKind === 'widget') {
      const allowedKinds = definition.supportedComponentKinds ?? []
      ownerId = screenComponents.some((item) => item.id === eventOwnerToAdd && (!allowedKinds.length || allowedKinds.includes(item.kind))) ? eventOwnerToAdd : ''
    } else if (group?.ownerKind === 'component' || group?.ownerKind === 'custom') {
      ownerId = activity.componentInstances.some((item) => item.id === eventOwnerToAdd) ? eventOwnerToAdd : ''
    }
    if (!ownerId) {
      setNotice('Choose an installed widget or component that owns this event.')
      return
    }
    const instance: EventInstance = {
      id: 'event-instance-' + Date.now().toString(36),
      eventDefinitionId: definition.id,
      ownerId,
      rootBlockId: null
    }
    updateActivity((current) => ({ ...current, eventInstances: [...current.eventInstances, instance] }))
    setWorkspaceEventId(instance.id)
    setNotice(definition.name + ' added to ' + activityName + '.')
  }
  const createProcedure = () => {
    const name = procedureName.trim()
    if (!name) {
      setNotice('Enter a custom block name.')
      return
    }
    const id = 'procedure-' + Date.now().toString(36)
    const parameters = procedureParameters.split(',').map((raw, index) => {
      const [parameterName, typeName] = raw.trim().split(':')
      return parameterName ? { id: 'parameter-' + index, name: parameterName.trim(), dataType: (valueTypes.includes((typeName ?? 'string').trim() as BlockValueType) ? (typeName ?? 'string').trim() : 'string') as BlockValueType } : null
    }).filter((item): item is NonNullable<typeof item> => item !== null)
    const procedure: CustomProcedureDefinition = {
      id, name, description: procedureDescription.trim(), parameters,
      returnType: procedureReturnType, rootBlockId: null, blocks: {},
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    }
    const customPaletteId = model.palettes.find((item) => item.id === 'custom-collections')?.id ?? 'custom-collections'
    const callInputs = parameters.map((item) => ({
      id: item.id, name: item.name, label: item.name, kind: 'value' as const, dataType: item.dataType, required: false
    }))
    const callBlock: BlockDefinition = {
      id: 'call-' + id,
      opcode: 'procedure.' + id,
      paletteId: customPaletteId,
      name,
      description: procedure.description,
      kind: procedureReturnType === 'void' ? 'statement' : 'value',
      color: '#8C63CB',
      spec: name + (parameters.length ? ' ' + parameters.map(() => '%s').join(' ') : ''),
      inputs: callInputs,
      outputType: procedureReturnType === 'void' ? undefined : procedureReturnType,
      previousStatement: procedureReturnType === 'void',
      nextStatement: procedureReturnType === 'void',
      codeTemplate: name.replace(/[^A-Za-z0-9_$]/g, '_') + '(' + parameters.map((item) => '{{' + item.id + '}}').join(', ') + ')' + (procedureReturnType === 'void' ? ';' : ''),
      imports: [], dependencies: []
    }
    const palettes = model.palettes.some((item) => item.id === customPaletteId)
      ? model.palettes
      : [...model.palettes, { id: customPaletteId, name: 'My Blocks', description: 'Custom reusable procedures', color: '#8C63CB', order: model.palettes.length }]
    commit({ ...model, palettes, collections: [...model.collections, procedure], blockDefinitions: [...model.blockDefinitions, callBlock] })
    setSelectedProcedureId(id)
    setProcedureName('')
    setProcedureDescription('')
    setProcedureParameters('')
    setProcedureReturnType('void')
    setNotice('Custom block saved to project collections.')
  }
  const addBlockToStack = (definitionId: string, parentId?: string, inputId?: string) => {
    const definition = model.blockDefinitions.find((item) => item.id === definitionId)
    if (!definition) return
    if (definition.kind === 'event') {
      setNotice('Event blocks are created through the event manager.')
      return
    }
    const instance = createBlockInstance(definition)
    updateActivity((current) => {
      const blocks = { ...current.blocks, [instance.id]: instance }
      let nextEventInstances = current.eventInstances
      if (parentId && inputId) {
        const parent = blocks[parentId]
        if (!parent) return current
        blocks[parentId] = { ...parent, inputs: { ...parent.inputs, [inputId]: instance.id } }
      } else if (selectedEventInstance) {
        const activeInstance = current.eventInstances.find((item) => item.id === selectedEventInstance.id)
        if (activeInstance && !activeInstance.rootBlockId) {
          nextEventInstances = current.eventInstances.map((item) => item.id === activeInstance.id ? { ...item, rootBlockId: instance.id } : item)
        } else if (activeInstance) {
          let tailId = activeInstance.rootBlockId
          const seen = new Set<string>()
          while (tailId && blocks[tailId]?.nextId && !seen.has(tailId)) {
            seen.add(tailId)
            tailId = blocks[tailId].nextId
          }
          if (tailId && blocks[tailId]) blocks[tailId] = { ...blocks[tailId], nextId: instance.id }
        }
      }
      return { ...current, blocks, eventInstances: nextEventInstances }
    })
  }
  const addPaletteBlock = (definitionId: string) => {
    const definition = availableBlockDefinitions.find((item) => item.id === definitionId)
    if (!definition) return
    const unavailable = blockUnavailableReason(definition)
    if (unavailable) { setNotice(unavailable); return }
    if (definition.kind === 'statement') {
      if (!selectedEventInstance) {
        setNotice('Attach or select an event workspace before adding statement blocks.')
        return
      }
      addBlockToStack(definitionId)
      return
    }
    if (definition.kind === 'event') {
      setNotice('This is an event definition. Attach it from the Event Workspaces panel.')
      return
    }
    if (!selectedEventInstance?.rootBlockId) {
      setNotice('Add a statement block first, then connect this value block to one of its value inputs.')
      return
    }
    const compatible = (type: BlockValueType) => type === 'any' || !definition.outputType || definition.outputType === 'any' || definition.outputType === type
    const findSocket = (blockId: string | null, visited = new Set<string>()): { parentId: string; inputId: string } | null => {
      if (!blockId || visited.has(blockId)) return null
      visited.add(blockId)
      const instance = activity.blocks[blockId]
      const parentDefinition = instance && model.blockDefinitions.find((item) => item.id === instance.definitionId)
      if (!instance || !parentDefinition) return null
      for (const input of parentDefinition.inputs) {
        if (input.kind === 'value' && !instance.inputs[input.id] && compatible(input.dataType)) return { parentId: instance.id, inputId: input.id }
      }
      for (const input of parentDefinition.inputs) {
        if (input.kind === 'statement') {
          const nested = findSocket(instance.inputs[input.id] ?? null, visited)
          if (nested) return nested
        }
      }
      return findSocket(instance.nextId, visited)
    }
    const socket = findSocket(selectedEventInstance.rootBlockId)
    if (!socket) {
      setNotice('No empty compatible value input was found. Select a block with a matching value socket first.')
      return
    }
    const instance = createBlockInstance(definition)
    updateActivity((current) => {
      const parent = current.blocks[socket.parentId]
      if (!parent || parent.inputs[socket.inputId]) return current
      return {
        ...current,
        blocks: {
          ...current.blocks,
          [instance.id]: instance,
          [socket.parentId]: { ...parent, inputs: { ...parent.inputs, [socket.inputId]: instance.id } }
        }
      }
    })
    setNotice(definition.name + ' connected to the next compatible value input.')
  }

  const removeBlockStoreEntry = (blockId: string, source: Record<string, BlockInstance>) => {
    const target = source[blockId]
    if (!target) return { blocks: source, replacementId: null as string | null }
    const targetDefinition = model.blockDefinitions.find((item) => item.id === target.definitionId)
    const replacementId = targetDefinition?.kind === 'statement' && target.nextId !== blockId ? target.nextId : null
    const removedIds = new Set<string>()
    const collectBranch = (id: string | null) => {
      if (!id || id === blockId || removedIds.has(id)) return
      removedIds.add(id)
      const instance = source[id]
      if (!instance) return
      Object.values(instance.inputs).forEach(collectBranch)
      collectBranch(instance.nextId)
    }
    Object.values(target.inputs).forEach(collectBranch)
    removedIds.add(blockId)

    const blocks = { ...source }
    for (const [id, instance] of Object.entries(source)) {
      if (removedIds.has(id)) {
        delete blocks[id]
        continue
      }
      const nextId = instance.nextId === blockId ? replacementId : instance.nextId
      const ownerDefinition = model.blockDefinitions.find((item) => item.id === instance.definitionId)
      const inputs = { ...instance.inputs }
      let changed = nextId !== instance.nextId
      for (const [inputId, childId] of Object.entries(instance.inputs)) {
        let replacementChild = childId
        if (childId === blockId) {
          const socketKind = ownerDefinition?.inputs.find((item) => item.id === inputId)?.kind
          replacementChild = socketKind === 'statement' ? replacementId : null
        } else if (childId && removedIds.has(childId)) {
          replacementChild = null
        }
        if (replacementChild !== childId) {
          inputs[inputId] = replacementChild
          changed = true
        }
      }
      if (changed) blocks[id] = { ...instance, nextId, inputs }
    }
    return { blocks, replacementId }
  }

  const removeProcedureBlock = (procedureId: string, blockId: string) => {
    commit({
      ...model,
      collections: model.collections.map((procedure) => {
        if (procedure.id !== procedureId) return procedure
        const result = removeBlockStoreEntry(blockId, procedure.blocks)
        return {
          ...procedure,
          rootBlockId: procedure.rootBlockId === blockId ? result.replacementId : procedure.rootBlockId,
          blocks: result.blocks,
          updatedAt: new Date().toISOString()
        }
      })
    })
    setNotice('Block removed from the custom procedure.')
  }

  const addProcedureStatement = (procedureId: string, definitionId: string) => {
    const definition = model.blockDefinitions.find((item) => item.id === definitionId)
    const procedure = model.collections.find((item) => item.id === procedureId)
    if (!definition || !procedure || definition.kind !== 'statement') return
    const instance = createBlockInstance(definition)
    const blocks = { ...procedure.blocks, [instance.id]: instance }
    let rootBlockId = procedure.rootBlockId
    if (!rootBlockId) rootBlockId = instance.id
    else {
      let tailId = rootBlockId
      const seen = new Set<string>()
      while (blocks[tailId]?.nextId && !seen.has(tailId)) {
        seen.add(tailId)
        tailId = blocks[tailId].nextId!
      }
      if (blocks[tailId]) blocks[tailId] = { ...blocks[tailId], nextId: instance.id }
    }
    commit({ ...model, collections: model.collections.map((item) => item.id === procedureId
      ? { ...item, rootBlockId, blocks, updatedAt: new Date().toISOString() }
      : item) })
    setNotice(definition.name + ' added to ' + procedure.name + '.')
  }
  const updateProcedureBlock = (procedureId: string, blockId: string, patch: Partial<BlockInstance>) => {
    commit({ ...model, collections: model.collections.map((item) => item.id !== procedureId ? item : ({
      ...item, blocks: { ...item.blocks, [blockId]: { ...item.blocks[blockId], ...patch } }, updatedAt: new Date().toISOString()
    })) })
  }
  const renderProcedureStack = (procedure: CustomProcedureDefinition, rootId: string | null, visited = new Set<string>()): ReactNode => {
    if (!rootId) return null
    if (visited.has(rootId)) return <div className="ps-error">Procedure body contains a connection cycle.</div>
    const nextVisited = new Set(visited).add(rootId)
    const instance = procedure.blocks[rootId]
    const definition = instance && model.blockDefinitions.find((item) => item.id === instance.definitionId)
    if (!instance || !definition) return <div className="ps-error">Missing block in procedure body.</div>
    return <Fragment key={rootId}>
      <article className="ps-instance" style={{ borderLeftColor: definition.color }}>
        <header><strong>{definition.name}</strong><code>{definition.opcode}</code><button type="button" className="ps-instance-remove" title="Remove block" aria-label={"Remove " + definition.name} onClick={() => removeProcedureBlock(procedure.id, rootId)}><Trash2 size={12} /></button></header>
        {definition.inputs.filter((item) => item.kind === 'field').map((item) => <label className="ps-instance-input" key={item.id}>
          <span>{item.label}</span><input value={instance.fields[item.id] ?? item.defaultValue ?? ''} onChange={(event) => updateProcedureBlock(procedure.id, rootId, { fields: { ...instance.fields, [item.id]: event.target.value } })} />
        </label>)}
        {definition.inputs.filter((item) => item.kind === 'value').map((item) => {
          const childId = instance.inputs[item.id]
          const child = childId ? procedure.blocks[childId] : undefined
          const childDefinition = child ? model.blockDefinitions.find((candidate) => candidate.id === child.definitionId) : undefined
          const candidates = model.blockDefinitions.filter((candidate) => candidate.kind === 'value' && (item.dataType === 'any' || candidate.outputType === item.dataType || candidate.outputType === 'any'))
          return <div className="ps-connected-input ps-typed-input" key={item.id}>
            <span>{item.label}<small>{item.dataType}</small></span>
            <div className="ps-value-controls">
              <input type={item.dataType === 'number' ? 'number' : 'text'} value={instance.fields[item.id] ?? item.defaultValue ?? ''} placeholder="Literal value or connected block" onChange={(event) => updateProcedureBlock(procedure.id, rootId, { fields: { ...instance.fields, [item.id]: event.target.value } })}/>
              <div className="ps-value-connection">
                {childDefinition && child
                  ? <div className="ps-connected-block"><b>{childDefinition.name}</b><button onClick={() => updateProcedureBlock(procedure.id, rootId, { inputs: { ...instance.inputs, [item.id]: null } })}><X size={12}/></button></div>
                  : <select value="" onChange={(event) => {
                    const candidate = model.blockDefinitions.find((definitionItem) => definitionItem.id === event.target.value)
                    if (!candidate) return
                    const valueInstance = createBlockInstance(candidate)
                    commit({ ...model, collections: model.collections.map((item) => item.id !== procedure.id ? item : ({
                      ...item, blocks: { ...item.blocks, [valueInstance.id]: valueInstance, [rootId]: { ...item.blocks[rootId], inputs: { ...item.blocks[rootId].inputs, [item.id]: valueInstance.id } } }, updatedAt: new Date().toISOString()
                    })) })
                  }}><option value="">Connect value…</option>{candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}</select>}
              </div>
            </div>
            {childDefinition && child && childDefinition.inputs.filter((inputItem) => inputItem.kind === 'field' || inputItem.kind === 'value').map((field) => <label className="ps-instance-input" key={field.id}><span>{field.label}</span><input value={child.fields[field.id] ?? field.defaultValue ?? ''} onChange={(event) => {
              const updatedChild = { ...child, fields: { ...child.fields, [field.id]: event.target.value } }
              commit({ ...model, collections: model.collections.map((item) => item.id !== procedure.id ? item : ({ ...item, blocks: { ...item.blocks, [child.id]: updatedChild } })) })
            }}/></label>)}
          </div>
        })}
        {definition.inputs.filter((item) => item.kind === 'statement').map((item) => <div className="ps-nested-input" key={item.id}><div><span>{item.label}</span><small>nested statement stack</small></div><select value="" onChange={(event) => {
          const candidate = model.blockDefinitions.find((definitionItem) => definitionItem.id === event.target.value && definitionItem.kind === 'statement')
          if (!candidate) return
          const nested = createBlockInstance(candidate)
          commit({ ...model, collections: model.collections.map((item) => item.id !== procedure.id ? item : ({
            ...item, blocks: { ...item.blocks, [nested.id]: nested, [rootId]: { ...item.blocks[rootId], inputs: { ...item.blocks[rootId].inputs, [item.id]: nested.id } } }
          })) })
        }}><option value="">Add nested block…</option>{model.blockDefinitions.filter((candidate) => candidate.kind === 'statement').map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}</select>
          {instance.inputs[item.id] && renderProcedureStack(procedure, instance.inputs[item.id], nextVisited)}
        </div>)}
      </article>
      {instance.nextId && renderProcedureStack(procedure, instance.nextId, nextVisited)}
    </Fragment>
  }

  const removeWorkspaceBlock = (blockId: string) => {
    updateActivity((current) => {
      const result = removeBlockStoreEntry(blockId, current.blocks)
      if (result.blocks === current.blocks) return current
      return {
        ...current,
        blocks: result.blocks,
        eventInstances: current.eventInstances.map((instance) => instance.rootBlockId === blockId
          ? { ...instance, rootBlockId: result.replacementId }
          : instance)
      }
    })
    setNotice('Block removed from the event workspace.')
  }

  const updateBlockInstance = (blockId: string, patch: Partial<BlockInstance>) => {
    updateActivity((current) => ({ ...current, blocks: { ...current.blocks, [blockId]: { ...current.blocks[blockId], ...patch } } }))
  }
  const attachInputBlock = (parentId: string, inputId: string, definitionId: string) => {
    const parent = activity.blocks[parentId]
    if (!parent) return
    const instance = createBlockInstance(model.blockDefinitions.find((item) => item.id === definitionId)!)
    updateActivity((current) => ({
      ...current,
      blocks: {
        ...current.blocks,
        [instance.id]: instance,
        [parentId]: { ...current.blocks[parentId], inputs: { ...current.blocks[parentId].inputs, [inputId]: instance.id } }
      }
    }))
  }
  const removeInputBlock = (parentId: string, inputId: string) => {
    const childId = activity.blocks[parentId]?.inputs[inputId]
    updateActivity((current) => {
      const blocks = { ...current.blocks }
      if (childId) delete blocks[childId]
      blocks[parentId] = { ...blocks[parentId], inputs: { ...blocks[parentId].inputs, [inputId]: null } }
      return { ...current, blocks }
    })
  }
  const importCatalogFiles = async (fileList: FileList | null) => {
    const files = Array.from(fileList ?? [])
    if (!files.length) return
    try {
      const parsed = await Promise.all(files.map(async (file) => ({
        name: file.name.toLowerCase(),
        value: JSON.parse(await file.text()) as unknown
      })))
      const findFile = (name: string, predicate: (value: unknown) => boolean) =>
        parsed.find((item) => item.name === name)?.value ?? parsed.find((item) => predicate(item.value))?.value
      const blockData = findFile('block.json', (value) => Array.isArray(value) && value.some((row) => row && typeof row === 'object' && 'palette' in row && 'spec' in row && 'code' in row))
      const paletteData = findFile('palette.json', (value) => Array.isArray(value) && value.length > 0 && value.every((row) => row && typeof row === 'object' && 'color' in row && 'name' in row && !('spec' in row)))
      const componentData = findFile('component.json', (value) => Array.isArray(value) && value.some((row) => row && typeof row === 'object' && 'buildClass' in row && 'typeName' in row))
      const eventData = findFile('events.json', (value) => Array.isArray(value) && value.some((row) => row && typeof row === 'object' && 'headerSpec' in row && 'listener' in row))
      const listenerData = findFile('listeners.json', (value) => Array.isArray(value) && value.some((row) => row && typeof row === 'object' && 'code' in row && 's' in row && 'name' in row))
      const imported = importSketchwareCatalog({
        blocks: blockData,
        palettes: paletteData,
        components: componentData,
        events: eventData,
        listeners: listenerData
      }, model)
      const next: ProgrammingProjectModel = {
        ...model,
        palettes: imported.palettes,
        blockDefinitions: imported.blockDefinitions,
        componentDefinitions: imported.componentDefinitions,
        eventGroups: imported.eventGroups,
        eventDefinitions: imported.eventDefinitions,
        listenerTemplates: imported.listenerTemplates
      }
      commit(next)
      const firstImportedPalette = imported.palettes.find((item) => item.id.startsWith('sketchware-palette-')) ?? imported.palettes[0]
      setSelectedPaletteId(firstImportedPalette?.id ?? '')
      setWorkspacePaletteSearch('')
      setWorkspaceBlockSearch('')
      setSelectedBlockId(imported.blockDefinitions.find((item) => item.id.startsWith('sketchware-block-'))?.id ?? imported.blockDefinitions[0]?.id ?? '')
      setSelectedGroupId(imported.eventGroups.find((item) => item.id.startsWith('sketchware-event-group-'))?.id ?? imported.eventGroups[0]?.id ?? '')
      setSelectedEventDefinitionId(imported.eventDefinitions.find((item) => item.id.startsWith('sketchware-event-'))?.id ?? imported.eventDefinitions[0]?.id ?? '')
      setSection('workspace')
      const importedPaletteCount = imported.palettes.filter((item) => item.id.startsWith('sketchware-palette-')).length
      const importedBlockCount = imported.blockDefinitions.filter((item) => item.id.startsWith('sketchware-block-')).length
      const importedComponentCount = imported.componentDefinitions.filter((item) => item.id.startsWith('sketchware-component-')).length
      const importedEventCount = imported.eventDefinitions.filter((item) => item.id.startsWith('sketchware-event-')).length
      const importedListenerCount = imported.listenerTemplates.filter((item) => item.id.startsWith('sketchware-listener-')).length
      setNotice('Imported ' + importedPaletteCount + ' palettes, ' + importedBlockCount + ' blocks, ' +
        importedComponentCount + ' components, ' + importedEventCount + ' events and ' +
        importedListenerCount + ' listener templates.' +
        (imported.warnings.length ? ' ' + imported.warnings.length + ' catalog warnings were reported.' : ''))
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not import the Sketchware JSON files.')
    }
  }

  const deleteEventInstance = (id: string) => {
    updateActivity((current) => ({ ...current, eventInstances: current.eventInstances.filter((item) => item.id !== id) }))
    if (workspaceEventId === id) setWorkspaceEventId(eventInstances.find((item) => item.id !== id)?.id ?? '')
  }

  const tabs: Array<{ id: StudioSection; label: string; icon: ReactNode }> = [
    { id: 'palettes', label: 'Palettes', icon: <Layers3 size={15} /> },
    { id: 'blocks', label: 'Blocks', icon: <Blocks size={15} /> },
    { id: 'components', label: 'Components', icon: <ComponentIcon size={15} /> },
    { id: 'events', label: 'Events', icon: <Activity size={15} /> },
    { id: 'collections', label: 'Collections', icon: <Braces size={15} /> },
    { id: 'workspace', label: 'Workspace', icon: <Workflow size={15} /> }
  ]

  const renderStack = (rootId: string | null, depth = 0, visited = new Set<string>()): ReactNode => {
    if (!rootId) return null
    if (visited.has(rootId)) return <div className="ps-error">Connection cycle detected.</div>
    const nextVisited = new Set(visited).add(rootId)
    const instance = activity.blocks[rootId]
    const definition = instance && model.blockDefinitions.find((item) => item.id === instance.definitionId)
    if (!instance || !definition) return <div className="ps-error">Missing block definition or instance.</div>
    return (
      <Fragment key={rootId}>
        <article className="ps-instance" style={{ marginLeft: depth * 13, borderLeftColor: definition.color }}>
          <header><strong>{definition.name}</strong><code>{definition.opcode}</code><button type="button" className="ps-instance-remove" title="Remove block" aria-label={"Remove " + definition.name} onClick={() => removeWorkspaceBlock(rootId)}><Trash2 size={12} /></button></header>
          {definition.inputs.map((input) => {
            const childId = instance.inputs[input.id] ?? null
            const child = childId ? activity.blocks[childId] : null
            const childDef = child ? model.blockDefinitions.find((item) => item.id === child.definitionId) : undefined
            const candidates = availableBlockDefinitions.filter((item) => input.kind === 'statement'
              ? item.kind === 'statement'
              : item.kind === 'value' && (input.dataType === 'any' || item.outputType === input.dataType || item.outputType === 'any'))
            if (input.kind === 'field') {
              const value = instance.fields[input.id] ?? input.defaultValue ?? ''
              if (input.dataType === 'component' || input.dataType === 'view') {
                const options = input.dataType === 'view'
                  ? screenComponents.map((item) => ({ id: item.androidId || item.id, name: item.androidId || item.text || item.kind }))
                  : input.typeName?.toLowerCase() === 'activity'
                    ? [{ id: 'this', name: activityName }]
                    : activity.componentInstances.filter((item) => {
                      if (!input.typeName) return true
                      const definition = model.componentDefinitions.find((candidate) => candidate.id === item.definitionId)
                      return Boolean(definition && [definition.name, definition.typeName, definition.variableTypeName, definition.buildClass].some((value) => value.toLowerCase() === input.typeName!.toLowerCase()))
                    }).map((item) => ({ id: item.instanceName, name: item.instanceName }))
                return <label className="ps-instance-input" key={input.id}><span>{input.label}</span><select value={value} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })}><option value="">Select {input.label.toLowerCase()}</option>{options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
              }
              if (input.dataType === 'boolean') {
                return <label className="ps-instance-input" key={input.id}><span>{input.label}</span><select value={value === 'false' ? 'false' : 'true'} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })}><option value="true">true</option><option value="false">false</option></select></label>
              }
              if (input.inputOnly) {
                return <label className="ps-instance-input" key={input.id}><span>{input.label}<small>Java expression</small></span><textarea rows={2} value={value} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })} /></label>
              }
              return <label className="ps-instance-input" key={input.id}><span>{input.label}</span><input type={input.dataType === 'number' ? 'number' : 'text'} value={value} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })} /></label>
            }
            if (input.kind === 'value') {
              const value = instance.fields[input.id] ?? input.defaultValue ?? ''
              const viewType = input.typeName?.toLowerCase() ?? 'view'
              const viewKindMap: Record<string, string[]> = {
                textview: ['text'], button: ['button'], edittext: ['input'], imageview: ['image'],
                switch: ['switch'], checkbox: ['checkbox'], spinner: ['spinner'], seekbar: ['seekbar'],
                progressbar: ['progress'], layout: ['container', 'row', 'column'], cardview: ['container'],
                recyclerview: ['container'], listview: ['container'], gridview: ['container']
              }
              const allowedViewKinds = viewKindMap[viewType]
              const fieldOptions = input.dataType === 'view'
                ? screenComponents.filter((item) => !allowedViewKinds || allowedViewKinds.includes(item.kind)).map((item) => ({ id: item.androidId || item.id, name: item.androidId || item.text || item.kind }))
                : input.typeName?.toLowerCase() === 'activity'
                  ? [{ id: 'this', name: activityName }]
                  : activity.componentInstances.filter((item) => {
                    if (!input.typeName) return true
                    const component = model.componentDefinitions.find((candidate) => candidate.id === item.definitionId)
                    return Boolean(component && [component.name, component.typeName, component.variableTypeName, component.buildClass].some((name) => name.toLowerCase() === input.typeName!.toLowerCase()))
                  }).map((item) => ({ id: item.instanceName, name: item.instanceName }))
              const fallbackField = input.dataType === 'component' || input.dataType === 'view'
                ? fieldOptions.length > 0
                  ? <select value={value} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })}><option value="">Choose {input.typeName || input.label}…</option>{fieldOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select>
                  : <input type="text" value={value} placeholder={'Enter ' + (input.typeName || input.label) + ' variable'} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })} />
                : input.dataType === 'boolean'
                  ? <select value={value === 'false' ? 'false' : 'true'} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })}><option value="true">true</option><option value="false">false</option></select>
                  : input.dataType === 'number'
                    ? <input type="number" value={value} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })} />
                    : <input type="text" value={value} placeholder={input.inputOnly ? 'Java expression' : 'Literal value or connect a block'} onChange={(event) => updateBlockInstance(rootId, { fields: { ...instance.fields, [input.id]: event.target.value } })} />
              return <div className="ps-connected-input ps-typed-input" key={input.id}>
                <span>{input.label}<small>{input.dataType}{input.typeName ? ' · ' + input.typeName : ''}</small></span>
                <div className="ps-value-controls">
                  {fallbackField}
                  <div className="ps-value-connection">
                    {childDef ? <div className="ps-connected-block"><b>{childDef.name}</b><button onClick={() => removeInputBlock(rootId, input.id)} title="Disconnect"><X size={12} /></button></div> : <select value="" onChange={(event) => event.target.value && attachInputBlock(rootId, input.id, event.target.value)}><option value="">Connect compatible block…</option>{candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}</select>}
                  </div>
                  {childDef && renderStack(childId, depth + 1, nextVisited)}
                </div>
              </div>
            }
            return <div className="ps-nested-input" key={input.id}><div><span>{input.label}</span><small>statement stack</small></div>{childDef ? <button className="ps-text-button" onClick={() => removeInputBlock(rootId, input.id)}>Disconnect stack</button> : <select value="" onChange={(event) => event.target.value && attachInputBlock(rootId, input.id, event.target.value)}><option value="">Add nested block…</option>{candidates.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}</select>}{childDef && renderStack(childId, depth + 1, nextVisited)}</div>
          })}
        </article>
        {instance.nextId && renderStack(instance.nextId, depth, nextVisited)}
      </Fragment>
    )
  }

  const selectedEventOwnerOptions = selectedEventDefinition
    ? (() => {
      const group = model.eventGroups.find((item) => item.id === selectedEventDefinition.groupId)
      if (group?.ownerKind === 'activity') return [{ id: activityId, name: activityName }]
      if (group?.ownerKind === 'widget') {
        const allowedKinds = selectedEventDefinition.supportedComponentKinds ?? []
        return screenComponents
          .filter((item) => !allowedKinds.length || allowedKinds.includes(item.kind))
          .map((item) => ({ id: item.id, name: item.androidId || item.text || item.kind }))
      }
      return activity.componentInstances.map((item) => ({ id: item.id, name: item.instanceName }))
    })()
    : []

  return (
    <section className="program-studio page-enter">
      <div className="ps-heading">
        <div><div className="eyebrow"><span className="status-dot" /> PROJECT PROGRAMMING MODEL</div><h2>Sketchware Logic Builder</h2><p>Attach events, add typed blocks, and compile them into this Activity's Java callbacks.</p></div>
        <div className="ps-heading-actions">
          <div className="ps-heading-meta"><span>{model.palettes.length} palettes</span><span>{model.blockDefinitions.length} blocks</span><span>{model.componentDefinitions.length} components</span></div>
          <div className="ps-heading-actions-row"><button className="ps-primary" onClick={onOpenGeneratedCode}><FileCode2 size={14}/> View generated Java</button><label className="ps-import-button"><Upload size={14}/> Import Sketchware catalog<input type="file" accept=".json,application/json" multiple onChange={(event) => { void importCatalogFiles(event.target.files); event.currentTarget.value = '' }}/></label></div>
        </div>
      </div>
      <nav className="ps-tabs">{tabs.map((tab) => <button key={tab.id} className={section === tab.id ? 'active' : ''} onClick={() => setSection(tab.id)}>{tab.icon}{tab.label}</button>)}</nav>
      {notice && <div className="ps-notice">{notice}<button onClick={() => setNotice('')}><X size={13} /></button></div>}

      {section === 'palettes' && <div className="ps-manager-grid">
        <aside className="ps-list-panel">
          <div className="ps-panel-heading">PALETTES <small>{model.palettes.length}</small></div>
          {model.palettes.slice().sort((a, b) => a.order - b.order).map((item) => <button key={item.id} className={selectedPaletteId === item.id ? 'ps-list-item selected' : 'ps-list-item'} onClick={() => setSelectedPaletteId(item.id)}><i style={{ background: item.color }} /><span><b>{item.name}</b><small>{model.blockDefinitions.filter((block) => block.paletteId === item.id).length} blocks</small></span></button>)}
          <div className="ps-create-inline"><input value={newPaletteName} onChange={(event) => setNewPaletteName(event.target.value)} placeholder="New palette name" /><input type="color" value={newPaletteColor} onChange={(event) => setNewPaletteColor(event.target.value)} /><button onClick={addPalette} title="Create palette"><Plus size={15} /></button></div>
        </aside>
        <div className="ps-detail-panel">
          {selectedPalette ? <><div className="ps-detail-heading"><div><h3>{selectedPalette.name}</h3><p>{selectedPalette.description || 'A group of related programming blocks.'}</p></div><button className="ps-primary" onClick={startNewBlock}><Plus size={14} /> New block</button></div>
            <div className="ps-palette-edit"><label>Name<input value={selectedPalette.name} onChange={(event) => updatePalette(selectedPalette.id, { name: event.target.value })} /></label><label>Description<input value={selectedPalette.description} onChange={(event) => updatePalette(selectedPalette.id, { description: event.target.value })} /></label><label>Color<input type="color" value={selectedPalette.color} onChange={(event) => updatePalette(selectedPalette.id, { color: event.target.value })} /></label></div>
            <div className="ps-block-catalog">{model.blockDefinitions.filter((item) => item.paletteId === selectedPalette.id).map((item) => <button key={item.id} className="ps-block-chip" style={{ background: item.color }} onClick={() => { selectBlock(item); setSection('blocks') }}><span>{item.spec || item.name}</span><small>{item.kind}</small></button>)}</div>
          </> : <div className="ps-empty">Create a palette to organize blocks.</div>}
        </div>
      </div>}

      {section === 'blocks' && <div className="ps-manager-grid">
        <aside className="ps-list-panel ps-block-definition-list"><div className="ps-panel-heading">BLOCK DEFINITIONS <small>{model.blockDefinitions.length}</small></div>
          <p className="ps-list-hint">Open a category to browse and edit its blocks.</p>
          {model.palettes.slice().sort((a, b) => a.order - b.order).map((palette) => {
            const definitions = model.blockDefinitions.filter((item) => item.paletteId === palette.id)
            return <details className="ps-block-accordion" key={palette.id} open={palette.id === selectedPaletteId}>
              <summary onClick={() => setSelectedPaletteId(palette.id)}>
                <i style={{ background: palette.color }} />
                <span>{palette.name}</span>
                <small>{definitions.length}</small>
                <ChevronRight size={13} className="ps-accordion-chevron" />
              </summary>
              <div className="ps-block-accordion-content">
                {definitions.map((item) => <button key={item.id} className={selectedBlockId === item.id ? 'ps-list-item selected' : 'ps-list-item'} onClick={() => { selectBlock(item); setSelectedPaletteId(palette.id) }}>
                  <i style={{ background: item.color }} />
                  <span><b>{item.name}</b><small>{item.kind} · {item.opcode}</small></span>
                </button>)}
                {definitions.length === 0 && <div className="ps-empty-note">No blocks in this category yet.</div>}
                <button className="ps-accordion-add" onClick={() => { setSelectedPaletteId(palette.id); const draft = emptyBlock(palette.id, palette.color); setSelectedBlockId(draft.id); setBlockDraft(draft) }}><Plus size={12} /> Add to {palette.name}</button>
              </div>
            </details>
          })}
          <button className="ps-outline-action" onClick={startNewBlock}><Plus size={14} /> Create block definition</button>
        </aside>
        <div className="ps-detail-panel">
          <div className="ps-detail-heading"><div><h3>{selectedBlock ? 'Edit block definition' : 'New block definition'}</h3><p>The spec controls the visual shape; the template controls generated Java.</p></div><button className="ps-primary" onClick={saveBlock}><Save size={14} /> Save block</button></div>
          <div className="ps-form-grid">
            {fieldLabel('Name', blockDraft.name, (value) => setBlockDraft({ ...blockDraft, name: value }))}
            {fieldLabel('Opcode', blockDraft.opcode, (value) => setBlockDraft({ ...blockDraft, opcode: value }))}
            <label className="ps-field"><span>Palette</span><select value={blockDraft.paletteId} onChange={(event) => setBlockDraft({ ...blockDraft, paletteId: event.target.value })}>{model.palettes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="ps-field"><span>Block kind</span><select value={blockDraft.kind} onChange={(event) => setBlockDraft({ ...blockDraft, kind: event.target.value as BlockDefinition['kind'], previousStatement: event.target.value === 'statement', nextStatement: event.target.value === 'statement' })}><option value="statement">Statement</option><option value="value">Value</option><option value="event">Event</option></select></label>
            <label className="ps-field"><span>Output type</span><select value={blockDraft.outputType ?? 'void'} onChange={(event) => setBlockDraft({ ...blockDraft, outputType: event.target.value === 'void' ? undefined : event.target.value as BlockValueType })}>{valueTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
            <label className="ps-field"><span>Color</span><input type="color" value={blockDraft.color} onChange={(event) => setBlockDraft({ ...blockDraft, color: event.target.value })} /></label>
            {fieldLabel('Description', blockDraft.description, (value) => setBlockDraft({ ...blockDraft, description: value }))}
            {fieldLabel('Type name', blockDraft.typeName ?? '', (value) => setBlockDraft({ ...blockDraft, typeName: value }))}
            {fieldLabel('Spec', blockDraft.spec, (value) => setBlockDraft({ ...blockDraft, spec: value }))}
            <div className="ps-spec-preview"><span>BLOCK PREVIEW</span><div style={{ background: blockDraft.color }}>{parseBlockSpec(blockDraft.spec).map((token, index) => token.kind === 'text' ? <span key={index}>{token.text}</span> : <i key={index}>{token.placeholder}</i>)}</div><button onClick={addInputFromSpec}>Rebuild inputs from spec placeholders</button></div>
            <div className="ps-full"><div className="ps-subheading">PARAMETERS / INPUT SOCKETS</div>{blockDraft.inputs.map((item, index) => <div className="ps-input-editor" key={item.id}><input aria-label="Input name" value={item.label} onChange={(event) => setBlockDraft({ ...blockDraft, inputs: blockDraft.inputs.map((input, i) => i === index ? { ...input, label: event.target.value, name: event.target.value } : input) })} /><select aria-label="Input kind" value={item.kind} onChange={(event) => setBlockDraft({ ...blockDraft, inputs: blockDraft.inputs.map((input, i) => i === index ? { ...input, kind: event.target.value as BlockInputDefinition['kind'] } : input) })}><option value="field">Field</option><option value="value">Value socket</option><option value="statement">Statement stack</option></select><select aria-label="Input data type" value={item.dataType} onChange={(event) => setBlockDraft({ ...blockDraft, inputs: blockDraft.inputs.map((input, i) => i === index ? { ...input, dataType: event.target.value as BlockValueType } : input) })}>{valueTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select><label className="ps-input-only"><input type="checkbox" checked={Boolean(item.inputOnly)} onChange={(event) => setBlockDraft({ ...blockDraft, inputs: blockDraft.inputs.map((input, i) => i === index ? { ...input, inputOnly: event.target.checked } : input) })}/> inputOnly</label><button onClick={() => setBlockDraft({ ...blockDraft, inputs: blockDraft.inputs.filter((_, i) => i !== index) })} title="Remove input"><Trash2 size={13} /></button></div>)}<button className="ps-text-button" onClick={() => setBlockDraft({ ...blockDraft, inputs: [...blockDraft.inputs, { id: 'input-' + Date.now().toString(36), name: 'input', label: 'Input', kind: 'field', dataType: 'string', defaultValue: '', required: false }] })}><Plus size={13} /> Add parameter</button></div>
            {fieldLabel('Embedded code template (use {{inputId}} placeholders)', blockDraft.codeTemplate, (value) => setBlockDraft({ ...blockDraft, codeTemplate: value }), true)}
            {fieldLabel('Java imports (one per line)', blockDraft.imports.join('\n'), (value) => setBlockDraft({ ...blockDraft, imports: splitLines(value) }), true)}
            {fieldLabel('Dependencies (one per line)', blockDraft.dependencies.join('\n'), (value) => setBlockDraft({ ...blockDraft, dependencies: splitLines(value) }), true)}
            <div className="ps-full"><div className="ps-subheading">REQUIRED COMPONENTS</div><div className="ps-check-grid">{model.componentDefinitions.map((component) => <label key={component.id}><input type="checkbox" checked={(blockDraft.requiredComponentIds ?? []).includes(component.id)} onChange={(event) => setBlockDraft({ ...blockDraft, requiredComponentIds: event.target.checked ? [...(blockDraft.requiredComponentIds ?? []), component.id] : (blockDraft.requiredComponentIds ?? []).filter((id) => id !== component.id) })}/><span>{component.name}</span></label>)}</div></div>
          </div>
        </div>
      </div>}

      {section === 'components' && <div className="ps-manager-grid">
        <aside className="ps-list-panel"><div className="ps-panel-heading">COMPONENT DEFINITIONS <small>{model.componentDefinitions.length}</small></div>
          {model.componentDefinitions.map((item) => <button key={item.id} className={selectedComponentId === item.id ? 'ps-list-item selected' : 'ps-list-item'} onClick={() => selectComponent(item)}><i className="ps-component-dot" /><span><b>{item.name}</b><small>{item.variableTypeName || item.typeClass || 'Custom Android component'}</small></span></button>)}
          <button className="ps-outline-action" onClick={startNewComponent}><Plus size={14} /> Add component definition</button>
          <div className="ps-divider" /><div className="ps-panel-heading">THIS ACTIVITY <small>{activity.componentInstances.length}</small></div>
          {activity.componentInstances.map((item) => <div className="ps-instance-row" key={item.id}><input aria-label="Component instance name" value={item.instanceName} onChange={(event) => updateActivity((current) => ({ ...current, componentInstances: current.componentInstances.map((instance) => instance.id === item.id ? { ...instance, instanceName: event.target.value } : instance) }))}/><small>{model.componentDefinitions.find((definition) => definition.id === item.definitionId)?.name}</small><button onClick={() => updateActivity((current) => ({ ...current, componentInstances: current.componentInstances.filter((instance) => instance.id !== item.id), eventInstances: current.eventInstances.filter((instance) => instance.ownerId !== item.id) }))} title="Remove component instance"><Trash2 size={12}/></button></div>)}
          <div className="ps-create-inline"><select value={componentToAdd} onChange={(event) => setComponentToAdd(event.target.value)}><option value="">Choose component…</option>{model.componentDefinitions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button onClick={addComponentInstance} disabled={!componentToAdd}><Plus size={14} /> Add</button></div>
        </aside>
        <div className="ps-detail-panel"><div className="ps-detail-heading"><div><h3>{selectedComponent ? 'Edit component definition' : 'Add new component'}</h3><p>Component definitions describe imports, declarations, initialization and dependencies. Instances are named per activity.</p></div><button className="ps-primary" onClick={saveComponent}><Save size={14} /> Save</button></div>
          <div className="ps-form-grid">
            {fieldLabel('Component name', componentDraft.name, (value) => setComponentDraft({ ...componentDraft, name: value }))}
            {fieldLabel('Component ID', String(componentDraft.componentId), (value) => setComponentDraft({ ...componentDraft, componentId: Number(value) || 0 }))}
            {fieldLabel('Component icon', componentDraft.icon, (value) => setComponentDraft({ ...componentDraft, icon: value }))}
            {fieldLabel('Variable type name', componentDraft.variableTypeName, (value) => setComponentDraft({ ...componentDraft, variableTypeName: value }))}
            {fieldLabel('Type name', componentDraft.typeName, (value) => setComponentDraft({ ...componentDraft, typeName: value }))}
            {fieldLabel('Build class', componentDraft.buildClass, (value) => setComponentDraft({ ...componentDraft, buildClass: value }))}
            {fieldLabel('Type class', componentDraft.typeClass, (value) => setComponentDraft({ ...componentDraft, typeClass: value }))}
            {fieldLabel('Description', componentDraft.description, (value) => setComponentDraft({ ...componentDraft, description: value }))}
            {fieldLabel('Documentation URL', componentDraft.documentUrl, (value) => setComponentDraft({ ...componentDraft, documentUrl: value }))}
            {fieldLabel('Additional variables', componentDraft.additionalVariables, (value) => setComponentDraft({ ...componentDraft, additionalVariables: value }), true)}
            {fieldLabel('Define additional variables', componentDraft.defineAdditionalVariables, (value) => setComponentDraft({ ...componentDraft, defineAdditionalVariables: value }), true)}
            {fieldLabel('Variable declaration template', componentDraft.variableDeclaration, (value) => setComponentDraft({ ...componentDraft, variableDeclaration: value }), true)}
            {fieldLabel('Initialization template', componentDraft.initializationTemplate, (value) => setComponentDraft({ ...componentDraft, initializationTemplate: value }), true)}
            {fieldLabel('Cleanup template', componentDraft.cleanupTemplate, (value) => setComponentDraft({ ...componentDraft, cleanupTemplate: value }), true)}
            {fieldLabel('Imports (one per line)', componentDraft.imports.join('\n'), (value) => setComponentDraft({ ...componentDraft, imports: splitLines(value) }), true)}
            {fieldLabel('Dependencies (one per line)', componentDraft.dependencies.join('\n'), (value) => setComponentDraft({ ...componentDraft, dependencies: splitLines(value) }), true)}
            <div className="ps-full"><div className="ps-subheading">BLOCKS PROVIDED BY THIS COMPONENT</div><div className="ps-check-grid">{model.blockDefinitions.map((definition) => <label key={definition.id}><input type="checkbox" checked={componentDraft.blockIds.includes(definition.id)} onChange={(event) => setComponentDraft({ ...componentDraft, blockIds: event.target.checked ? [...componentDraft.blockIds, definition.id] : componentDraft.blockIds.filter((id) => id !== definition.id) })}/><span>{definition.name}</span></label>)}</div></div>
            <div className="ps-full"><div className="ps-subheading">EVENTS PROVIDED BY THIS COMPONENT</div><div className="ps-check-grid">{model.eventDefinitions.map((definition) => <label key={definition.id}><input type="checkbox" checked={componentDraft.eventDefinitionIds.includes(definition.id)} onChange={(event) => setComponentDraft({ ...componentDraft, eventDefinitionIds: event.target.checked ? [...componentDraft.eventDefinitionIds, definition.id] : componentDraft.eventDefinitionIds.filter((id) => id !== definition.id) })}/><span>{definition.name}</span></label>)}</div></div>
          </div>
          <div className="ps-code-summary"><b>Resolved requirements for this activity</b><small>{componentRequirements.imports.length} imports · {componentRequirements.dependencies.length} dependencies · {componentRequirements.declarations.length} declarations</small></div>
        </div>
      </div>}

      {section === 'events' && <div className="ps-manager-grid">
        <aside className="ps-list-panel"><div className="ps-panel-heading">EVENT GROUPS <small>{model.eventGroups.length}</small></div>
          {model.eventGroups.map((group) => <button key={group.id} className={selectedGroupId === group.id ? 'ps-list-item selected' : 'ps-list-item'} onClick={() => setSelectedGroupId(group.id)}><i className="ps-event-dot" /><span><b>{group.name}</b><small>{group.eventDefinitionIds.length} events · {group.ownerKind}</small></span></button>)}
          <button className="ps-outline-action" onClick={addEventGroup}><Plus size={14} /> New event group</button>
          <div className="ps-divider" /><div className="ps-panel-heading">EVENT DEFINITIONS</div>
          {model.eventDefinitions.filter((item) => !selectedGroup || item.groupId === selectedGroup.id).map((item) => <button key={item.id} className={selectedEventDefinitionId === item.id ? 'ps-list-item selected' : 'ps-list-item'} onClick={() => selectEventDefinition(item)}><i className="ps-event-dot" /><span><b>{item.name}</b><small>{item.ownerType} callback</small></span></button>)}
          <button className="ps-outline-action" onClick={startNewEvent}><Plus size={14} /> Add event definition</button>
        </aside>
        <div className="ps-detail-panel"><div className="ps-detail-heading"><div><h3>{selectedEventDefinition ? 'Event definition' : 'New event definition'}</h3><p>Each event has a group, owner type, parameters, visual spec and a code template with a block insertion point.</p></div><button className="ps-primary" onClick={saveEventDefinition}><Save size={14} /> Save event</button></div>
          {selectedGroup && <div className="ps-group-editor"><label>Group name<input value={selectedGroup.name} onChange={(event) => commit({ ...model, eventGroups: model.eventGroups.map((item) => item.id === selectedGroup.id ? { ...item, name: event.target.value } : item) })} /></label><label>Owner kind<select value={selectedGroup.ownerKind} onChange={(event) => commit({ ...model, eventGroups: model.eventGroups.map((item) => item.id === selectedGroup.id ? { ...item, ownerKind: event.target.value as EventOwnerKind } : item) })}><option value="activity">Activity</option><option value="widget">Widget</option><option value="component">Component</option><option value="custom">Custom</option></select></label><label>Owner type<input value={selectedGroup.ownerType} onChange={(event) => commit({ ...model, eventGroups: model.eventGroups.map((item) => item.id === selectedGroup.id ? { ...item, ownerType: event.target.value } : item) })} /></label><label>Listener template<select value={selectedGroup.listenerTemplateId ?? ''} onChange={(event) => commit({ ...model, eventGroups: model.eventGroups.map((item) => item.id === selectedGroup.id ? { ...item, listenerTemplateId: event.target.value || undefined } : item) })}><option value="">No listener wrapper</option>{model.listenerTemplates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>}
          <div className="ps-form-grid">
            {fieldLabel('Event name', eventDraft.name, (value) => setEventDraft({ ...eventDraft, name: value }))}
            <label className="ps-field"><span>Event group</span><select value={eventDraft.groupId} onChange={(event) => setEventDraft({ ...eventDraft, groupId: event.target.value })}>{model.eventGroups.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            {fieldLabel('Owner type', eventDraft.ownerType, (value) => setEventDraft({ ...eventDraft, ownerType: value }))}
            {fieldLabel('Description', eventDraft.description, (value) => setEventDraft({ ...eventDraft, description: value }))}
            {fieldLabel('Event spec', eventDraft.spec, (value) => setEventDraft({ ...eventDraft, spec: value }))}
            {fieldLabel('Event icon', eventDraft.icon, (value) => setEventDraft({ ...eventDraft, icon: value }))}
            {fieldLabel('Parameters (name:type, comma-separated)', eventDraft.parameters.map((parameter) => parameter.name + ':' + parameter.dataType).join(', '), (value) => setEventDraft({ ...eventDraft, parameters: value.split(',').map((raw, index) => { const [name, rawType] = raw.trim().split(':'); const dataType = valueTypes.includes((rawType ?? 'any').trim() as BlockValueType) ? (rawType ?? 'any').trim() as BlockValueType : 'any'; return name ? { id: 'parameter-' + index, name: name.trim(), dataType } : null }).filter((item): item is NonNullable<typeof item> => item !== null) }))}
            {fieldLabel('Event code template (%s is replaced by generated block code)', eventDraft.codeTemplate, (value) => setEventDraft({ ...eventDraft, codeTemplate: value }), true)}
            {fieldLabel('Imports (one per line)', eventDraft.imports.join('\n'), (value) => setEventDraft({ ...eventDraft, imports: splitLines(value) }), true)}
          </div>
          <div className="ps-attach-row"><label>Attach event to activity<select value={eventToAdd} onChange={(event) => { setEventToAdd(event.target.value); setEventOwnerToAdd(''); const definition = model.eventDefinitions.find((item) => item.id === event.target.value); if (definition) selectEventDefinition(definition) }}><option value="">Choose an event definition…</option>{model.eventDefinitions.map((item) => <option key={item.id} value={item.id}>{item.name} · {model.eventGroups.find((group) => group.id === item.groupId)?.name}</option>)}</select></label><label>Owner<select value={eventOwnerToAdd} onChange={(event) => setEventOwnerToAdd(event.target.value)}><option value="">Automatic / choose…</option>{selectedEventOwnerOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}{screenComponents.map((item) => <option key={item.id} value={item.id}>{item.androidId || item.text || item.kind}</option>)}</select></label><button className="ps-primary" onClick={addEventInstance} disabled={!eventToAdd}><Plus size={14} /> Attach</button></div>
          <div className="ps-code-summary"><b>Events attached to {activityName}</b>{eventInstances.map((item) => <div key={item.id}><span>{model.eventDefinitions.find((definition) => definition.id === item.eventDefinitionId)?.name ?? 'Unknown event'}</span><button onClick={() => deleteEventInstance(item.id)} title="Remove event"><Trash2 size={13} /></button></div>)}</div>
        </div>
      </div>}

      {section === 'collections' && <div className="ps-manager-grid">
        <aside className="ps-list-panel"><div className="ps-panel-heading">PROJECT COLLECTIONS <small>{model.collections.length}</small></div>
          {model.collections.map((item) => <button key={item.id} className={selectedProcedureId === item.id ? 'ps-list-item selected' : 'ps-list-item'} onClick={() => setSelectedProcedureId(item.id)}><i className="ps-component-dot" /><span><b>{item.name}</b><small>{item.parameters.length} parameters · returns {item.returnType}</small></span></button>)}
          <div className="ps-empty-note">Custom blocks are stored once in this project and can be called from any activity.</div>
        </aside>
        <div className="ps-detail-panel"><div className="ps-detail-heading"><div><h3>Create reusable custom block</h3><p>Collections are project-wide procedures. Calls are added to the My Blocks palette automatically.</p></div><button className="ps-primary" onClick={createProcedure}><Plus size={14} /> Save to collection</button></div>
          <div className="ps-form-grid">
            {fieldLabel('Name', procedureName, setProcedureName)}
            <label className="ps-field"><span>Return type</span><select value={procedureReturnType} onChange={(event) => setProcedureReturnType(event.target.value as BlockValueType)}>{valueTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
            {fieldLabel('Description', procedureDescription, setProcedureDescription)}
            {fieldLabel('Parameters (comma-separated name:type, e.g. path:string, count:number)', procedureParameters, setProcedureParameters)}
          </div>
          {selectedProcedure && <div className="ps-code-summary"><b>Selected collection block: {selectedProcedure.name}</b><small>{selectedProcedure.description || 'No description'} · {selectedProcedure.parameters.map((item) => item.name + ': ' + item.dataType).join(', ') || 'No parameters'}</small><small>Its call block is in the “My Blocks” palette and is available in every activity workspace.</small></div>}
          {selectedProcedure && <div className="ps-procedure-body">
            <div className="ps-detail-heading"><div><h3>Procedure body</h3><p>These statements are compiled into the reusable Java method.</p></div></div>
            <div className="ps-procedure-add"><select value={procedureBlockToAdd} onChange={(event) => setProcedureBlockToAdd(event.target.value)}><option value="">Choose statement…</option>{availableBlockDefinitions.filter((item) => item.kind === 'statement').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className="ps-primary" onClick={() => { if (procedureBlockToAdd) addProcedureStatement(selectedProcedure.id, procedureBlockToAdd) }} disabled={!procedureBlockToAdd}><Plus size={13}/> Add statement</button></div>
            <div className="ps-workspace-canvas">{selectedProcedure.rootBlockId ? renderProcedureStack(selectedProcedure, selectedProcedure.rootBlockId) : <div className="ps-empty">This custom block has no body yet. Add statement blocks above.</div>}</div>
          </div>}
          <div className="ps-subheading">PROJECT COLLECTIONS</div>{model.collections.length === 0 ? <div className="ps-empty">No custom blocks have been saved yet.</div> : model.collections.map((item) => <div className="ps-procedure-row" key={item.id}><div><b>{item.name}</b><small>{item.parameters.length} input(s) · {item.returnType} return</small></div><button onClick={() => { const def = model.blockDefinitions.find((block) => block.id === 'call-' + item.id); if (def) { selectBlock(def); setSection('blocks') } }}><ChevronRight size={14} /> Edit call block</button></div>)}
        </div>
      </div>}

      {section === 'workspace' && <div className="ps-workspace">
        <aside className="ps-workspace-sidebar">
          <div className="ps-divider" />
          <div className="ps-panel-heading">PALETTES <small>{model.palettes.length}</small></div>
          {model.palettes.length < 100 && <div className="ps-catalog-prompt"><b>Full Sketchware catalog not loaded</b><span>Import block.json, palette.json, component.json, events.json and listeners.json using the button above to load the full palette and block library.</span></div>}
          <label className="ps-workspace-palette-select"><span>SELECT PALETTE</span><select aria-label="Select palette to work with" value={selectedPaletteId} onChange={(event) => setSelectedPaletteId(event.target.value)}><option value="" disabled>Choose a palette…</option>{model.palettes.slice().sort((a, b) => a.order - b.order).map((palette) => <option key={palette.id} value={palette.id}>{palette.name}</option>)}</select></label>
          <input className="ps-palette-search" aria-label="Search blocks" placeholder="Search blocks…" value={workspaceBlockSearch} onChange={(event) => setWorkspaceBlockSearch(event.target.value)} />
          <div className="ps-workspace-accordion-list">
            {visibleWorkspacePalettes.map((palette) => {
              const definitions = model.blockDefinitions.filter((item) => item.paletteId === palette.id
                && (item.name + ' ' + item.spec + ' ' + item.opcode).toLowerCase().includes(workspaceBlockSearch.toLowerCase()))
              const total = model.blockDefinitions.filter((item) => item.paletteId === palette.id).length
              return <details className="ps-workspace-palette-group" key={palette.id} open={palette.id === selectedPaletteId}>
                <summary onClick={() => setSelectedPaletteId(palette.id)}>
                  <i style={{ background: palette.color }} />
                  <span>{palette.name}</span>
                  <small>{workspaceBlockSearch ? definitions.length + ' / ' + total : total}</small>
                  <ChevronRight size={12} className="ps-accordion-chevron" />
                </summary>
                <div className="ps-workspace-block-list">
                  {definitions.map((definition) => <button key={definition.id} className={'ps-workspace-block ' + definition.kind} style={{ background: definition.color }} onClick={() => addPaletteBlock(definition.id)} disabled={definition.kind === 'statement' && !selectedEventInstance} title={definition.spec || definition.description}>
                    <span>{definition.spec || definition.name}</span>
                    <small>{blockUnavailableReason(definition) || (definition.kind + (definition.outputType ? ' · ' + definition.outputType : ''))}</small>
                  </button>)}
                  {definitions.length === 0 && <div className="ps-empty-note">No matching blocks in this category.</div>}
                </div>
              </details>
            })}
            {visibleWorkspacePalettes.length === 0 && <div className="ps-empty-note">No matching categories.</div>}
          </div>
          <div className="ps-divider" />
          <div className="ps-panel-heading">EVENT WORKSPACES <small>{eventInstances.length}</small></div>
          {eventInstances.map((instance) => <button className={selectedEventInstance?.id === instance.id ? 'ps-workspace-event active' : 'ps-workspace-event'} key={instance.id} onClick={() => setWorkspaceEventId(instance.id)}>
            <b>{model.eventDefinitions.find((item) => item.id === instance.eventDefinitionId)?.name ?? 'Unknown event'}</b>
            <small>{instance.ownerId}</small>
            <span className="ps-event-remove" onClick={(event) => { event.stopPropagation(); deleteEventInstance(instance.id) }} title="Remove event"><Trash2 size={12} /></span>
          </button>)}
          <div className="ps-attach-row vertical">
            <select value={eventToAdd} onChange={(event) => { setEventToAdd(event.target.value); setEventOwnerToAdd(''); const definition = model.eventDefinitions.find((item) => item.id === event.target.value); if (definition) selectEventDefinition(definition) }}>
              <option value="">Choose event definition…</option>
              {model.eventDefinitions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            {selectedEventOwnerOptions.length > 0 && <select value={eventOwnerToAdd} onChange={(event) => setEventOwnerToAdd(event.target.value)}>
              <option value="">Choose event owner…</option>
              {selectedEventOwnerOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>}
            <button className="ps-primary" onClick={addEventInstance} disabled={!eventToAdd}><Plus size={14} /> Add event workspace</button>
          </div>
          <div className="ps-empty-note">Choose a palette, then click a block to add it to the selected event. Statement blocks append to the stack; value blocks attach to the next compatible empty input.</div>
        </aside>
        <main className="ps-workspace-main">
          <div className="ps-detail-heading">
            <div><h3>{selectedEventDef?.name ?? 'Select an event'}</h3><p>{selectedEventDef ? selectedEventDef.description : 'Attach an event definition to this activity to begin.'}</p></div>
            <span className="ps-owner-tag">{activityName}</span>
          </div>
          {selectedEventDef && <div className="ps-event-spec-preview">{resolvedEventSpec}</div>}
          {selectedEventInstance ? <div className="ps-workspace-canvas">
            {selectedEventInstance.rootBlockId ? renderStack(selectedEventInstance.rootBlockId) : <div className="ps-empty">This event has no blocks yet. Choose a palette on the left and add a statement block.</div>}
          </div> : <div className="ps-empty">No event workspace is attached to {activityName}. Add one from the left panel or the Events manager.</div>}
          {selectedEventInstance && <div className="ps-compile-panel">
            <div><b>Generated event code</b><span>{compiled.imports.length} imports · {compiled.errors.length} validation issue(s)</span></div>
            <pre>{eventCode || '// Add blocks to this event to generate code.'}</pre>
            {compiled.errors.length > 0 && <ul>{compiled.errors.map((issue, index) => <li key={index}>{issue.message}</li>)}</ul>}
          </div>}
          <div className="ps-requirements"><b>Component requirements</b><span>{componentRequirements.imports.length} imports</span><span>{componentRequirements.declarations.length} declarations</span><span>{componentRequirements.initialization.length} initializers</span><small>{componentRequirements.imports.join(' · ') || 'No component imports required by the attached instances.'}</small></div>
        </main>
      </div>}
    </section>
  )
}
