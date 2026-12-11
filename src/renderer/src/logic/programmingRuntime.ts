import type {
  BlockDefinition,
  BlockInstance,
  EventInstance,
  ProgrammingProjectModel
} from './programmingModel'

export interface PreviewRuntimeComponent {
  id: string
  androidId?: string
  text?: string
  hint?: string
  visibility?: 'visible' | 'invisible' | 'gone'
  enabled?: boolean
  alpha?: number
}

export interface ProgrammingPreviewContext {
  variables: Record<string, string>
  componentText: Record<string, string>
  componentVisibility: Record<string, boolean>
  componentEnabled: Record<string, boolean>
  componentAlpha: Record<string, number>
  componentHints: Record<string, string>
  notice?: string
}

export interface ProgrammingPreviewResult extends ProgrammingPreviewContext {
  executedEvents: number
  executedBlocks: number
  variablesChanged: boolean
  unsupportedBlocks: string[]
}

const asText = (value: unknown): string => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'boolean' || typeof value === 'number') return String(value)
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

const asNumber = (value: unknown): number => {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

const asBoolean = (value: unknown): boolean => {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  const text = asText(value).trim().toLowerCase()
  return text === 'true' || text === '1' || text === 'yes'
}

const parseStoredList = (value: string | undefined): unknown[] => {
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const normalizedName = (value: string): string => value.replace(/[^a-zA-Z0-9_$]/g, '').toLowerCase()

const makeInitialContext = (context: Partial<ProgrammingPreviewContext>): ProgrammingPreviewContext => ({
  variables: { ...(context.variables ?? {}) },
  componentText: { ...(context.componentText ?? {}) },
  componentVisibility: { ...(context.componentVisibility ?? {}) },
  componentEnabled: { ...(context.componentEnabled ?? {}) },
  componentAlpha: { ...(context.componentAlpha ?? {}) },
  componentHints: { ...(context.componentHints ?? {}) },
  notice: context.notice
})

/**
 * Executes the safe, browser-preview subset of a typed event workspace.
 * Unknown/custom Java templates are deliberately not evaluated in the browser.
 */
export const executeProgrammingEvents = (
  programming: ProgrammingProjectModel | undefined,
  activityId: string,
  ownerId: string,
  eventName: string,
  components: readonly PreviewRuntimeComponent[],
  initialContext: Partial<ProgrammingPreviewContext> = {}
): ProgrammingPreviewResult => {
  const state = makeInitialContext(initialContext)
  const activity = programming?.activities?.[activityId]
  const definitions = programming?.blockDefinitions ?? []
  const definitionById = new Map(definitions.map((definition) => [definition.id, definition]))
  const eventDefinitionById = new Map((programming?.eventDefinitions ?? []).map((definition) => [definition.id, definition]))
  const blocks = activity?.blocks ?? {}
  const componentById = new Map(components.map((component) => [component.id, component]))
  const unsupported = new Set<string>()
  let executedBlocks = 0
  let remainingSteps = 1200
  let halted = false
  let variablesChanged = false

  const resolveComponent = (reference: unknown): PreviewRuntimeComponent | undefined => {
    const name = asText(reference)
    const normalized = normalizedName(name)
    return components.find((component) =>
      component.id === name ||
      component.androidId === name ||
      normalizedName(component.id) === normalized ||
      normalizedName(component.androidId ?? '') === normalized
    )
  }

  const fieldValue = (instance: BlockInstance, definition: BlockDefinition, inputId: string): unknown => {
    const inputDefinition = definition.inputs.find((item) => item.id === inputId)
    return instance.fields?.[inputId] ?? inputDefinition?.defaultValue ?? ''
  }

  const readInput = (
    instance: BlockInstance,
    definition: BlockDefinition,
    inputId: string,
    depth: number
  ): unknown => {
    const inputDefinition = definition.inputs.find((item) => item.id === inputId)
    const childId = instance.inputs?.[inputId]
    if (childId && inputDefinition?.kind !== 'statement') {
      return evaluateValue(childId, depth + 1)
    }
    return fieldValue(instance, definition, inputId)
  }

  const evaluateValue = (blockId: string, depth = 0, expressionPath = new Set<string>()): unknown => {
    if (depth > 40 || expressionPath.has(blockId) || remainingSteps <= 0) return null
    const instance = blocks[blockId]
    const definition = instance && definitionById.get(instance.definitionId)
    if (!instance || !definition) return null
    remainingSteps -= 1
    executedBlocks += 1
    const nextPath = new Set(expressionPath).add(blockId)
    const input = (id: string) => readInput(instance, definition, id, depth)

    switch (definition.id) {
      case 'text-literal':
        return asText(fieldValue(instance, definition, 'value'))
      case 'number-literal':
        return asNumber(fieldValue(instance, definition, 'value'))
      case 'boolean-literal':
        return asBoolean(fieldValue(instance, definition, 'value'))
      case 'variables-get':
        return state.variables[asText(fieldValue(instance, definition, 'name'))] ?? ''
      case 'view-set-text': {
        const component = resolveComponent(fieldValue(instance, definition, 'view'))
        return component ? (state.componentText[component.id] ?? component.text ?? '') : ''
      }
      case 'android-text-get': {
        const component = resolveComponent(fieldValue(instance, definition, 'view'))
        return component ? (state.componentText[component.id] ?? component.text ?? '') : ''
      }
      case 'android-text-length':
        return asText(input('text')).length
      case 'android-text-contains':
        return asText(input('text')).includes(asText(input('part')))
      case 'android-text-concat':
        return asText(input('first')) + asText(input('second'))
      case 'android-text-uppercase':
        return asText(input('text')).toLocaleUpperCase()
      case 'android-text-lowercase':
        return asText(input('text')).toLocaleLowerCase()
      case 'android-text-trim':
        return asText(input('text')).trim()
      case 'android-text-parse-int': {
        const parsed = Number.parseInt(asText(input('text')).trim(), 10)
        return Number.isFinite(parsed) ? parsed : 0
      }
      case 'android-math-add':
        return asNumber(input('first')) + asNumber(input('second'))
      case 'android-math-subtract':
        return asNumber(input('first')) - asNumber(input('second'))
      case 'android-math-multiply':
        return asNumber(input('first')) * asNumber(input('second'))
      case 'android-math-divide': {
        const denominator = asNumber(input('second'))
        return denominator === 0 ? 0 : asNumber(input('first')) / denominator
      }
      case 'android-math-modulo': {
        const denominator = asNumber(input('second'))
        return denominator === 0 ? 0 : asNumber(input('first')) % denominator
      }
      case 'android-math-equals':
        return asNumber(input('first')) === asNumber(input('second'))
      case 'android-math-greater':
        return asNumber(input('first')) > asNumber(input('second'))
      case 'android-view-is-visible': {
        const component = resolveComponent(fieldValue(instance, definition, 'view'))
        return component ? state.componentVisibility[component.id] !== false && component.visibility !== 'gone' : false
      }
      case 'android-view-get-width':
        unsupported.add(definition.name + ' (preview has no Android layout measurements)')
        return 0
      case 'android-list-create':
        return []
      case 'android-list-size':
        return parseStoredList(state.variables[asText(fieldValue(instance, definition, 'list'))]).length
      case 'android-preferences-get-string': {
        const key = asText(input('key'))
        const preferences = asText(fieldValue(instance, definition, 'preferences'))
        return state.variables['__preferences__' + preferences + ':' + key] ?? asText(input('default'))
      }
      case 'android-preferences-get-boolean': {
        const key = asText(input('key'))
        const preferences = asText(fieldValue(instance, definition, 'preferences'))
        const stored = state.variables['__preferences__' + preferences + ':' + key]
        return stored === undefined ? asBoolean(input('default')) : asBoolean(stored)
      }
      case 'android-clipboard-get-text':
        return state.variables.__clipboard__ ?? ''
      case 'android-calendar-year':
        return new Date().getFullYear()
      case 'android-calendar-month':
        return new Date().getMonth() + 1
      case 'android-calendar-day':
        return new Date().getDate()
      case 'android-media-player-is-playing':
        unsupported.add('MediaPlayer state (available in the exported APK)')
        return false
      default:
        unsupported.add(definition.name + ' (available in the exported APK)')
        return null
    }
  }

  const executeStack = (rootBlockId: string | null, depth = 0): void => {
    if (!rootBlockId || depth > 25 || halted) return
    const visited = new Set<string>()
    let currentId: string | null = rootBlockId
    while (currentId && !halted && remainingSteps > 0) {
      if (visited.has(currentId)) {
        unsupported.add('Cyclic block connection')
        return
      }
      visited.add(currentId)
      const instance: BlockInstance | undefined = blocks[currentId]
      const definition = instance && definitionById.get(instance.definitionId)
      if (!instance || !definition) return
      remainingSteps -= 1
      executedBlocks += 1
      const input = (id: string) => readInput(instance, definition, id, depth)
      const field = (id: string) => fieldValue(instance, definition, id)
      switch (definition.id) {
        case 'control-if':
          if (asBoolean(input('condition'))) executeStack(instance.inputs?.then ?? null, depth + 1)
          break
        case 'control-if-else':
          executeStack(asBoolean(input('condition')) ? (instance.inputs?.then ?? null) : (instance.inputs?.otherwise ?? null), depth + 1)
          break
        case 'control-repeat': {
          const repetitions = Math.max(0, Math.min(100, Math.floor(asNumber(input('times')))))
          for (let index = 0; index < repetitions && !halted && remainingSteps > 0; index += 1) {
            state.variables.__loopIndex = String(index)
            executeStack(instance.inputs?.body ?? null, depth + 1)
          }
          break
        }
        case 'control-while': {
          let iterations = 0
          while (asBoolean(input('condition')) && iterations < 100 && !halted && remainingSteps > 0) {
            executeStack(instance.inputs?.body ?? null, depth + 1)
            iterations += 1
          }
          if (iterations === 100 && asBoolean(input('condition'))) unsupported.add('While loop stopped after 100 preview iterations')
          break
        }
        case 'control-return':
          halted = true
          break
        case 'variables-set': {
          const name = asText(field('name')).trim()
          if (name) {
            state.variables[name] = asText(input('value'))
            variablesChanged = true
          }
          break
        }
        case 'text-show-message':
        case 'android-toast-show':
          state.notice = asText(input('message'))
          break
        case 'android-alert-dialog':
          state.notice = asText(input('title')) + ': ' + asText(input('message'))
          break
        case 'view-set-text': {
          const component = resolveComponent(field('view'))
          if (component) state.componentText[component.id] = asText(input('text'))
          else unsupported.add('View reference "' + asText(field('view')) + '" was not found in this screen')
          break
        }
        case 'android-view-set-visibility': {
          const component = resolveComponent(field('view'))
          if (!component) {
            unsupported.add('View reference "' + asText(field('view')) + '" was not found in this screen')
            break
          }
          const visibility = asText(field('visibility')).toLowerCase()
          state.componentVisibility[component.id] = !(visibility.endsWith('gone') || visibility.endsWith('invisible') || visibility === 'false')
          break
        }
        case 'android-view-set-enabled': {
          const component = resolveComponent(field('view'))
          if (component) state.componentEnabled[component.id] = asBoolean(input('enabled'))
          else unsupported.add('View reference "' + asText(field('view')) + '" was not found in this screen')
          break
        }
        case 'android-view-set-alpha': {
          const component = resolveComponent(field('view'))
          if (component) state.componentAlpha[component.id] = Math.max(0, Math.min(1, asNumber(input('alpha'))))
          else unsupported.add('View reference "' + asText(field('view')) + '" was not found in this screen')
          break
        }
        case 'android-text-set-hint': {
          const component = resolveComponent(field('input'))
          if (component) state.componentHints[component.id] = asText(input('hint'))
          else unsupported.add('Input reference "' + asText(field('input')) + '" was not found in this screen')
          break
        }
        case 'android-list-add': {
          const name = asText(field('list')).trim()
          if (name) {
            const list = parseStoredList(state.variables[name])
            list.push(input('value'))
            state.variables[name] = JSON.stringify(list)
            variablesChanged = true
          }
          break
        }
        case 'android-list-clear': {
          const name = asText(field('list')).trim()
          if (name) {
            state.variables[name] = '[]'
            variablesChanged = true
          }
          break
        }
        case 'android-preferences-put-string':
        case 'android-preferences-put-boolean': {
          const key = asText(input('key'))
          const preferences = asText(field('preferences'))
          state.variables['__preferences__' + preferences + ':' + key] = asText(input('value'))
          variablesChanged = true
          break
        }
        case 'android-clipboard-set-text':
          state.variables.__clipboard__ = asText(input('text'))
          variablesChanged = true
          break
        case 'android-intent-start':
          state.notice = 'Intent launched in the Android APK. Browser preview cannot open Android Activities.'
          unsupported.add('Android Intent launch')
          break
        case 'android-vibrator-pulse':
        case 'android-speech-speak':
        case 'android-timer-cancel':
        case 'android-handler-post-delayed':
        case 'android-handler-remove-all':
        case 'android-media-player-set-source':
        case 'android-media-player-prepare':
        case 'android-media-player-start':
        case 'android-media-player-pause':
        case 'android-media-player-stop':
          unsupported.add(definition.name + ' runs only in the exported Android APK')
          break
        default:
          unsupported.add(definition.name + ' is not simulated in browser preview')
          break
      }
      currentId = instance.nextId
    }
  }

  const matchingEvents: EventInstance[] = activity?.eventInstances.filter((instance) => {
    const definition = eventDefinitionById.get(instance.eventDefinitionId)
    return instance.ownerId === ownerId && definition?.name === eventName
  }) ?? []

  for (const event of matchingEvents) {
    if (remainingSteps <= 0) {
      unsupported.add('Event stopped at the preview execution limit')
      break
    }
    if (event.rootBlockId) executeStack(event.rootBlockId)
  }

  if (unsupported.size > 0) {
    const summary = [...unsupported].slice(0, 3).join('; ')
    state.notice = state.notice ? state.notice + ' · ' + summary : 'Preview note: ' + summary
  }

  return {
    ...state,
    executedEvents: matchingEvents.length,
    executedBlocks,
    variablesChanged,
    unsupportedBlocks: [...unsupported]
  }
}
