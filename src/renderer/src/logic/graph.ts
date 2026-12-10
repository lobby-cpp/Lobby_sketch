export type LogicNodeType = 'event' | 'message' | 'navigate' | 'set-variable' | 'condition'
export type LogicConditionOperator = 'equals' | 'not-equals' | 'contains' | 'is-empty' | 'not-empty'
export type LogicEdgePort = 'next' | 'true' | 'false'

export interface LogicNodeDefinition {
  type: LogicNodeType
  label: string
  description: string
  category: 'trigger' | 'actions' | 'flow'
  outputs: readonly LogicEdgePort[]
}

export const logicNodeRegistry: readonly LogicNodeDefinition[] = [
  { type: 'event', label: 'Button Clicked', description: 'Starts when a button is pressed', category: 'trigger', outputs: ['next'] },
  { type: 'message', label: 'Show Message', description: 'Display a notice in the phone preview', category: 'actions', outputs: ['next'] },
  { type: 'navigate', label: 'Navigate', description: 'Open another screen in the project', category: 'actions', outputs: ['next'] },
  { type: 'set-variable', label: 'Set Variable', description: 'Store a value in project data', category: 'actions', outputs: ['next'] },
  { type: 'condition', label: 'If / Else', description: 'Choose a path based on a variable', category: 'flow', outputs: ['true', 'false'] }
]

export interface LogicNode {
  id: string
  type: LogicNodeType
  x: number
  y: number
  message: string
  targetScreenId: string
  variableName: string
  value: string
  conditionVariable: string
  conditionOperator: LogicConditionOperator
  conditionValue: string
}

export interface LogicEdge {
  id: string
  from: string
  to: string
  port: LogicEdgePort
}

export interface ScreenEvent {
  id: string
  componentId: string
  nodes: LogicNode[]
  edges: LogicEdge[]
}

type LegacyBlock = {
  id?: string
  type?: string
  message?: string
  targetScreenId?: string
  variableName?: string
  value?: string
  conditionVariable?: string
  conditionOperator?: string
  conditionValue?: string
  thenBlocks?: LegacyBlock[]
  elseBlocks?: LegacyBlock[]
}

const makeId = (prefix: string) =>
  prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)

const nodeTypes: LogicNodeType[] = logicNodeRegistry.map((definition) => definition.type)
const operators: LogicConditionOperator[] = ['equals', 'not-equals', 'contains', 'is-empty', 'not-empty']

export const createGraphNode = (
  type: LogicNodeType,
  x: number,
  y: number,
  targetScreenId = ''
): LogicNode => ({
  id: makeId('node'),
  type,
  x,
  y,
  message: 'Hello from LobbyDroid!',
  targetScreenId,
  variableName: 'myVariable',
  value: 'value',
  conditionVariable: 'myVariable',
  conditionOperator: 'equals',
  conditionValue: 'value'
})

export const createGraphEvent = (componentId: string): ScreenEvent => ({
  id: makeId('event'),
  componentId,
  nodes: [createGraphNode('event', 80, 110)],
  edges: []
})

const normalizeNode = (item: any): LogicNode | null => {
  if (!item || typeof item !== 'object' || !nodeTypes.includes(item.type)) return null
  return {
    id: typeof item.id === 'string' ? item.id : makeId('node'),
    type: item.type as LogicNodeType,
    x: Number.isFinite(item.x) ? Math.max(0, item.x) : 80,
    y: Number.isFinite(item.y) ? Math.max(0, item.y) : 100,
    message: typeof item.message === 'string' ? item.message : 'Hello from LobbyDroid!',
    targetScreenId: typeof item.targetScreenId === 'string' ? item.targetScreenId : '',
    variableName: typeof item.variableName === 'string' ? item.variableName : 'myVariable',
    value: typeof item.value === 'string' ? item.value : 'value',
    conditionVariable: typeof item.conditionVariable === 'string' ? item.conditionVariable : 'myVariable',
    conditionOperator: operators.includes(item.conditionOperator) ? item.conditionOperator : 'equals',
    conditionValue: typeof item.conditionValue === 'string' ? item.conditionValue : 'value'
  }
}

const migrateLegacyEvent = (componentId: string, blocks: LegacyBlock[]): Pick<ScreenEvent, 'nodes' | 'edges'> => {
  const trigger = createGraphNode('event', 70, 100)
  const nodes: LogicNode[] = [trigger]
  const edges: LogicEdge[] = []

  const connect = (from: string, to: string, port: LogicEdgePort) => {
    edges.push({ id: makeId('edge'), from, to, port })
  }

  const makeChain = (items: LegacyBlock[], continuation: string | null, depth: number): string | null => {
    let next = continuation
    for (let index = items.length - 1; index >= 0; index -= 1) {
      const block = items[index]
      const type: LogicNodeType =
        block.type === 'navigate' || block.type === 'set-variable' || block.type === 'if'
          ? block.type === 'if' ? 'condition' : block.type
          : 'message'
      const node = createGraphNode(type, 330 + depth * 285, 75 + index * 150, block.targetScreenId ?? '')
      node.message = typeof block.message === 'string' ? block.message : node.message
      node.variableName = typeof block.variableName === 'string' ? block.variableName : node.variableName
      node.value = typeof block.value === 'string' ? block.value : node.value
      node.conditionVariable = typeof block.conditionVariable === 'string' ? block.conditionVariable : node.conditionVariable
      node.conditionOperator = operators.includes(block.conditionOperator as LogicConditionOperator)
        ? block.conditionOperator as LogicConditionOperator
        : 'equals'
      node.conditionValue = typeof block.conditionValue === 'string' ? block.conditionValue : ''
      nodes.push(node)

      if (type === 'condition') {
        const trueEntry = makeChain(Array.isArray(block.thenBlocks) ? block.thenBlocks : [], next, depth + 1)
        const falseEntry = makeChain(Array.isArray(block.elseBlocks) ? block.elseBlocks : [], next, depth + 1)
        if (trueEntry) connect(node.id, trueEntry, 'true')
        if (falseEntry) connect(node.id, falseEntry, 'false')
        if (!trueEntry && next) connect(node.id, next, 'true')
        if (!falseEntry && next) connect(node.id, next, 'false')
      } else if (next) {
        connect(node.id, next, 'next')
      }
      next = node.id
    }
    return next
  }

  const first = makeChain(blocks, null, 0)
  if (first) connect(trigger.id, first, 'next')
  return { nodes, edges }
}

export const normalizeEvents = (items: unknown): ScreenEvent[] => {
  if (!Array.isArray(items)) return []
  return items
    .filter((item: any) => item && typeof item.componentId === 'string')
    .map((item: any) => {
      const id = typeof item.id === 'string' ? item.id : makeId('event')
      if (Array.isArray(item.nodes)) {
        const normalizedNodes: Array<LogicNode | null> = (item.nodes as unknown[]).map((rawNode: unknown) => normalizeNode(rawNode))
        const nodes: LogicNode[] = normalizedNodes.filter((node): node is LogicNode => node !== null)
        if (!nodes.some((node: LogicNode) => node.type === 'event')) nodes.unshift(createGraphNode('event', 70, 100))
        const validIds = new Set(nodes.map((node: LogicNode) => node.id))
        const edges = Array.isArray(item.edges)
          ? item.edges
              .filter((edge: any) => edge && validIds.has(edge.from) && validIds.has(edge.to))
              .map((edge: any) => ({
                id: typeof edge.id === 'string' ? edge.id : makeId('edge'),
                from: edge.from as string,
                to: edge.to as string,
                port: (edge.port === 'true' || edge.port === 'false' ? edge.port : 'next') as LogicEdgePort
              }))
          : []
        return { id, componentId: item.componentId, nodes, edges }
      }
      const migrated = migrateLegacyEvent(item.componentId, Array.isArray(item.blocks) ? item.blocks : [])
      return { id, componentId: item.componentId, ...migrated }
    })
}

export interface GraphExecutionResult {
  variables: Record<string, string>
  variablesChanged: boolean
  notice: string
  navigateTo: string | null
  steps: number
}

const readCondition = (node: LogicNode, variables: Record<string, string>) => {
  const actual = variables[node.conditionVariable] ?? ''
  if (node.conditionOperator === 'equals') return actual === node.conditionValue
  if (node.conditionOperator === 'not-equals') return actual !== node.conditionValue
  if (node.conditionOperator === 'contains') return actual.includes(node.conditionValue)
  if (node.conditionOperator === 'is-empty') return actual.trim().length === 0
  return actual.trim().length > 0
}

export const arrangeGraphNodes = (event: ScreenEvent): LogicNode[] => {
  const trigger = event.nodes.find((node) => node.type === 'event')
  if (!trigger) return event.nodes

  const outgoing = new Map<string, LogicEdge[]>()
  for (const edge of event.edges) outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge])

  const depthById = new Map<string, number>([[trigger.id, 0]])
  const queue = [trigger.id]
  while (queue.length > 0) {
    const currentId = queue.shift()!
    const currentDepth = depthById.get(currentId) ?? 0
    const nextEdges = [...(outgoing.get(currentId) ?? [])].sort((a, b) => {
      const order: LogicEdgePort[] = ['next', 'true', 'false']
      return order.indexOf(a.port) - order.indexOf(b.port)
    })
    for (const edge of nextEdges) {
      if (!depthById.has(edge.to)) {
        depthById.set(edge.to, currentDepth + 1)
        queue.push(edge.to)
      }
    }
  }

  let orphanDepth = Math.max(1, ...depthById.values()) + 1
  for (const node of event.nodes) {
    if (!depthById.has(node.id)) {
      depthById.set(node.id, orphanDepth)
      orphanDepth += 1
    }
  }

  const rowsByDepth = new Map<number, number>()
  return event.nodes.map((node) => {
    const depth = depthById.get(node.id) ?? 0
    const row = rowsByDepth.get(depth) ?? 0
    rowsByDepth.set(depth, row + 1)
    return { ...node, x: 70 + depth * 300, y: 75 + row * 185 }
  })
}

export const executeGraph = (
  event: ScreenEvent,
  initialVariables: Record<string, string>
): GraphExecutionResult => {
  const variables = { ...initialVariables }
  const nodes = new Map(event.nodes.map((node) => [node.id, node]))
  const outgoing = new Map<string, LogicEdge[]>()
  for (const edge of event.edges) outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge])

  let current = event.nodes.find((node) => node.type === 'event') ?? null
  let notice = ''
  let variablesChanged = false
  let navigateTo: string | null = null
  let steps = 0

  while (current && steps < 200) {
    steps += 1
    const edges = outgoing.get(current.id) ?? []
    let nextPort: LogicEdgePort = 'next'

    if (current.type === 'message') {
      notice = current.message.trim() || 'Button clicked!'
    } else if (current.type === 'set-variable') {
      const name = current.variableName.trim()
      if (name) {
        variables[name] = current.value
        variablesChanged = true
        notice = 'Set ' + name + ' = ' + current.value
      }
    } else if (current.type === 'condition') {
      nextPort = readCondition(current, variables) ? 'true' : 'false'
    } else if (current.type === 'navigate') {
      navigateTo = current.targetScreenId || null
      if (!navigateTo) notice = 'Choose a destination screen in the Logic tab.'
      break
    }

    const nextEdge = edges.find((edge) => edge.port === nextPort)
    current = nextEdge ? nodes.get(nextEdge.to) ?? null : null
  }

  if (steps >= 200) notice = 'Logic stopped after reaching the 200-step safety limit.'
  return { variables, variablesChanged, notice, navigateTo, steps }
}
