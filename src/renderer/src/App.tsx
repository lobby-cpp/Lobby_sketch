import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react'
import {
  Blocks, Box, Braces, ChevronDown, ChevronRight, CircleHelp, Code2,
  Command, Copy, Folder, FolderOpen, Grid2X2, Image as ImageIcon,
  LayoutDashboard, Layers3, Plus, Search, Settings2, Smartphone,
  Sparkles, Terminal, Trash2, WandSparkles, Workflow, Zap,
  ArrowUp, ArrowDown, Download, Upload, Pencil, FilePlus2, X, ArrowLeft, MousePointerClick
} from 'lucide-react'

type View = 'overview' | 'designer' | 'logic' | 'code'
type ComponentKind = 'text' | 'button' | 'input' | 'image' | 'container' | 'row' | 'column' | 'switch' | 'spacer'

interface ScreenComponent {
  id: string
  kind: ComponentKind
  text: string
  hint: string
  fontSize: number
  textColor: string
  background: string
  align: 'left' | 'center' | 'right'
  width: string
  parentId: string | null
  onClickAction?: 'none' | 'navigate' | 'message'
  targetScreenId?: string
  clickMessage?: string
}

const componentGroups: { title: string; items: { kind: ComponentKind; label: string }[] }[] = [
  { title: 'LAYOUT', items: [{ kind: 'container', label: 'Container' }, { kind: 'row', label: 'Row' }, { kind: 'column', label: 'Column' }, { kind: 'spacer', label: 'Spacer' }] },
  { title: 'BASIC', items: [{ kind: 'text', label: 'Text' }, { kind: 'button', label: 'Button' }, { kind: 'input', label: 'Input' }, { kind: 'image', label: 'Image' }, { kind: 'switch', label: 'Switch' }] }
]

const initialScreenComponents: ScreenComponent[] = [
  { id: 'welcome-title', kind: 'text', text: 'Hello, world!', hint: '', fontSize: 20, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%', parentId: null },
  { id: 'welcome-subtitle', kind: 'text', text: 'Your app starts here.', hint: '', fontSize: 11, textColor: '#858091', background: 'transparent', align: 'left', width: '100%', parentId: null },
  { id: 'welcome-button', kind: 'button', text: 'Get started', hint: '', fontSize: 10, textColor: '#ffffff', background: '#795bd3', align: 'center', width: '100%', parentId: null }
]

const makeComponent = (kind: ComponentKind): ScreenComponent => {
  const defaults: Record<ComponentKind, Pick<ScreenComponent, 'text' | 'hint' | 'fontSize' | 'textColor' | 'background' | 'align' | 'width'>> = {
    text: { text: 'New text', hint: '', fontSize: 14, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    button: { text: 'Button', hint: '', fontSize: 10, textColor: '#ffffff', background: '#795bd3', align: 'center', width: '100%' },
    input: { text: '', hint: 'Enter text...', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    image: { text: 'Add image', hint: '', fontSize: 10, textColor: '#74698e', background: '#eee9fa', align: 'center', width: '100%' },
    container: { text: 'Container', hint: '', fontSize: 10, textColor: '#74698e', background: '#f0edf8', align: 'center', width: '100%' },
    row: { text: 'Row', hint: '', fontSize: 10, textColor: '#74698e', background: '#f0edf8', align: 'center', width: '100%' },
    column: { text: 'Column', hint: '', fontSize: 10, textColor: '#74698e', background: '#f0edf8', align: 'center', width: '100%' },
    switch: { text: 'Enable notifications', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    spacer: { text: 'Spacer', hint: '', fontSize: 10, textColor: '#74698e', background: 'transparent', align: 'center', width: '100%' }
  }
  return { id: kind + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), kind, ...defaults[kind], parentId: null }
}

type LogicBlockType = 'message' | 'navigate' | 'set-variable' | 'if'
type LogicConditionOperator = 'equals' | 'not-equals' | 'contains' | 'is-empty' | 'not-empty'

interface LogicBlock {
  id: string
  type: LogicBlockType
  message: string
  targetScreenId: string
  variableName: string
  value: string
  conditionVariable: string
  conditionOperator: LogicConditionOperator
  conditionValue: string
  thenBlocks: LogicBlock[]
  elseBlocks: LogicBlock[]
}

interface ScreenEvent {
  id: string
  componentId: string
  blocks: LogicBlock[]
}

interface ProjectScreen {
  id: string
  name: string
  components: ScreenComponent[]
  events: ScreenEvent[]
}

interface LobbyProject {
  id: string
  name: string
  packageName: string
  screens: ProjectScreen[]
  variables: Record<string, string>
  updatedAt: string
}

interface WorkspaceSnapshot {
  projects: LobbyProject[]
  activeProjectId: string
  activeScreenId: string
}

const makeId = (prefix: string) => prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)

const makeLogicBlock = (type: LogicBlockType, targetScreenId = ''): LogicBlock => ({
  id: makeId('block'),
  type,
  message: 'Hello from LobbyDroid!',
  targetScreenId,
  variableName: 'myVariable',
  value: 'value',
  conditionVariable: 'myVariable',
  conditionOperator: 'equals',
  conditionValue: 'value',
  thenBlocks: [],
  elseBlocks: []
})

const normalizeLogicBlocks = (items: unknown): LogicBlock[] => {
  if (!Array.isArray(items)) return []
  return items.filter((item: any) => item && typeof item === 'object').map((item: any) => ({
    ...makeLogicBlock(item.type === 'navigate' || item.type === 'set-variable' || item.type === 'if' ? item.type : 'message'),
    ...item,
    id: typeof item.id === 'string' ? item.id : makeId('block'),
    type: (['message', 'navigate', 'set-variable', 'if'].includes(item.type) ? item.type : 'message') as LogicBlockType,
    message: typeof item.message === 'string' ? item.message : 'Hello from LobbyDroid!',
    targetScreenId: typeof item.targetScreenId === 'string' ? item.targetScreenId : '',
    variableName: typeof item.variableName === 'string' ? item.variableName : 'myVariable',
    value: typeof item.value === 'string' ? item.value : 'value',
    conditionVariable: typeof item.conditionVariable === 'string' ? item.conditionVariable : 'myVariable',
    conditionOperator: (['equals', 'not-equals', 'contains', 'is-empty', 'not-empty'].includes(item.conditionOperator) ? item.conditionOperator : 'equals') as LogicConditionOperator,
    conditionValue: typeof item.conditionValue === 'string' ? item.conditionValue : 'value',
    thenBlocks: normalizeLogicBlocks(item.thenBlocks),
    elseBlocks: normalizeLogicBlocks(item.elseBlocks)
  }))
}

const normalizeEvents = (items: unknown): ScreenEvent[] => {
  if (!Array.isArray(items)) return []
  return items.filter((item: any) => item && typeof item.componentId === 'string').map((item: any) => ({
    id: typeof item.id === 'string' ? item.id : makeId('event'),
    componentId: item.componentId,
    blocks: normalizeLogicBlocks(item.blocks)
  }))
}

const normalizeComponents = (items: unknown): ScreenComponent[] => {
  if (!Array.isArray(items)) return []
  return items.map((item: any) => ({ ...item, parentId: item.parentId ?? null, onClickAction: item.onClickAction ?? 'none', targetScreenId: item.targetScreenId ?? '', clickMessage: item.clickMessage ?? '' })) as ScreenComponent[]
}

const makeProject = (name: string, components: ScreenComponent[] = []): LobbyProject => {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'myapp'
  return {
    id: makeId('project'),
    name,
    packageName: 'com.example.' + slug,
    updatedAt: new Date().toISOString(),
    screens: [{ id: makeId('screen'), name: 'MainActivity', components, events: [] }],
    variables: {}
  }
}

const loadWorkspace = (): WorkspaceSnapshot => {
  try {
    const saved = localStorage.getItem('lobbydroid-workspace-v1')
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<WorkspaceSnapshot>
      if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        const projects: LobbyProject[] = parsed.projects
          .filter((project: any) => project && typeof project.id === 'string' && typeof project.name === 'string' && Array.isArray(project.screens))
          .map((project: any) => ({
            ...project,
            variables: project.variables && typeof project.variables === 'object' && !Array.isArray(project.variables) ? project.variables : {},
            screens: project.screens
              .filter((screen: any) => screen && typeof screen.id === 'string' && typeof screen.name === 'string')
              .map((screen: any) => ({ ...screen, components: normalizeComponents(screen.components), events: normalizeEvents(screen.events) }))
          }))
          .filter((project: LobbyProject) => project.screens.length > 0)
        if (projects.length > 0) {
          const activeProjectId = projects.some((project) => project.id === parsed.activeProjectId) ? parsed.activeProjectId! : projects[0].id
          const activeProject = projects.find((project) => project.id === activeProjectId) ?? projects[0]
          const activeScreenId = activeProject.screens.some((screen: ProjectScreen) => screen.id === parsed.activeScreenId) ? parsed.activeScreenId! : activeProject.screens[0].id
          return { projects, activeProjectId, activeScreenId }
        }
      }
    }
  } catch {
    // Fall through to a one-time migration from the old single-screen editor.
  }

  let migratedComponents = initialScreenComponents
  try {
    const legacy = localStorage.getItem('lobbydroid-screen-components')
    if (legacy) migratedComponents = normalizeComponents(JSON.parse(legacy))
  } catch {
    migratedComponents = initialScreenComponents
  }

  const projects = [
    makeProject('My First App', migratedComponents),
    makeProject('Habit Tracker'),
    makeProject('Campus Connect')
  ]
  return {
    projects,
    activeProjectId: projects[0].id,
    activeScreenId: projects[0].screens[0].id
  }
}

const formatUpdated = (isoDate: string) => {
  const days = Math.floor((Date.now() - new Date(isoDate).getTime()) / 86400000)
  if (!Number.isFinite(days) || days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return new Date(isoDate).toLocaleDateString()
}
function App() {
  const [view, setView] = useState<View>('overview')
  const [initialWorkspace] = useState<WorkspaceSnapshot>(() => loadWorkspace())
  const [projects, setProjects] = useState<LobbyProject[]>(initialWorkspace.projects)
  const [activeProjectId, setActiveProjectId] = useState(initialWorkspace.activeProjectId)
  const [activeScreenId, setActiveScreenId] = useState(initialWorkspace.activeScreenId)
  const [showNewProject, setShowNewProject] = useState(false)
  const [projectName, setProjectName] = useState('Untitled App')
  const [showNewScreen, setShowNewScreen] = useState(false)
  const [screenName, setScreenName] = useState('NewScreen')
  const [components, setComponents] = useState<ScreenComponent[]>(() => {
    const project = initialWorkspace.projects.find((item) => item.id === initialWorkspace.activeProjectId)
    return project?.screens.find((screen) => screen.id === initialWorkspace.activeScreenId)?.components ?? []
  })
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(() => components[0]?.id ?? null)
  const [componentSearch, setComponentSearch] = useState('')
  const [importError, setImportError] = useState('')
  const [previewHistory, setPreviewHistory] = useState<string[]>([])
  const [previewNotice, setPreviewNotice] = useState('')
  const [logicComponentId, setLogicComponentId] = useState<string>(() => components.find((item) => item.kind === 'button')?.id ?? '')
  const [newLogicBlockType, setNewLogicBlockType] = useState<LogicBlockType>('message')
  const activeProjectRecord = projects.find((project) => project.id === activeProjectId) ?? projects[0]
  const activeProject = activeProjectRecord?.name ?? 'No project selected'
  const activeScreen = activeProjectRecord?.screens.find((screen) => screen.id === activeScreenId) ?? activeProjectRecord?.screens[0]
  const selectedComponent = components.find((item) => item.id === selectedComponentId) ?? null
  const logicButtons = components.filter((item) => item.kind === 'button')
  const selectedLogicEvent = activeScreen?.events?.find((event) => event.componentId === logicComponentId) ?? null
  const logicVariables = activeProjectRecord?.variables ?? {}

  useEffect(() => {
    try {
      localStorage.setItem('lobbydroid-workspace-v1', JSON.stringify({ projects, activeProjectId, activeScreenId }))
    } catch {
      setImportError('Browser storage is full. Export your project and clear some browser data.')
    }
  }, [projects, activeProjectId, activeScreenId])

  useEffect(() => {
    if (!previewNotice) return
    const timeout = window.setTimeout(() => setPreviewNotice(''), 2400)
    return () => window.clearTimeout(timeout)
  }, [previewNotice])

  useEffect(() => {
    if (!activeProjectId || !activeScreenId) return
    setProjects((items) => items.map((project) => project.id !== activeProjectId ? project : ({
      ...project,
      updatedAt: new Date().toISOString(),
      screens: project.screens.map((screen) => screen.id === activeScreenId
        ? { ...screen, components, events: (screen.events ?? []).filter((event) => components.some((item) => item.id === event.componentId)) }
        : screen)
    })))
  }, [components, activeProjectId, activeScreenId])

  const getDescendantIds = (componentId: string) => {
    const descendants: string[] = []
    const pending = [componentId]
    while (pending.length > 0) {
      const currentId = pending.pop()!
      const children = components.filter((item) => item.parentId === currentId)
      for (const child of children) {
        descendants.push(child.id)
        pending.push(child.id)
      }
    }
    return descendants
  }

  const allowedParentComponents = selectedComponent
    ? components.filter((item) =>
        ['container', 'row', 'column'].includes(item.kind) &&
        item.id !== selectedComponent.id &&
        !getDescendantIds(selectedComponent.id).includes(item.id)
      )
    : []

  const addComponent = (kind: ComponentKind, parentId: string | null = null) => {
    const next = { ...makeComponent(kind), parentId }
    setComponents((items) => [...items, next])
    setSelectedComponentId(next.id)
  }

  const updateSelectedComponent = (patch: Partial<ScreenComponent>) => {
    if (!selectedComponentId) return
    setComponents((items) => items.map((item) => item.id === selectedComponentId ? { ...item, ...patch } : item))
  }

  const deleteSelectedComponent = () => {
    if (!selectedComponentId) return
    const idsToDelete = [selectedComponentId, ...getDescendantIds(selectedComponentId)]
    setComponents((items) => items.filter((item) => !idsToDelete.includes(item.id)))
    setSelectedComponentId(null)
  }

  const moveSelectedComponent = (direction: -1 | 1) => {
    if (!selectedComponent) return
    setComponents((items) => {
      const siblings = items.filter((item) => item.parentId === selectedComponent.parentId)
      const siblingIndex = siblings.findIndex((item) => item.id === selectedComponent.id)
      const targetSibling = siblings[siblingIndex + direction]
      if (siblingIndex < 0 || !targetSibling) return items
      const from = items.findIndex((item) => item.id === selectedComponent.id)
      const to = items.findIndex((item) => item.id === targetSibling.id)
      const next = [...items]
      ;[next[from], next[to]] = [next[to], next[from]]
      return next
    })
  }

  const duplicateSelectedComponent = () => {
    if (!selectedComponent) return
    const clones: ScreenComponent[] = []
    const cloneBranch = (source: ScreenComponent, parentId: string | null): ScreenComponent => {
      const clone = { ...source, id: makeComponent(source.kind).id, parentId }
      clones.push(clone)
      components.filter((item) => item.parentId === source.id).forEach((child) => cloneBranch(child, clone.id))
      return clone
    }
    const duplicateRoot = cloneBranch(selectedComponent, selectedComponent.parentId)
    setComponents((items) => {
      const index = items.findIndex((item) => item.id === selectedComponent.id)
      const next = [...items]
      next.splice(index + 1, 0, ...clones)
      return next
    })
    setSelectedComponentId(duplicateRoot.id)
  }

  const handleCanvasDrop = (event: DragEvent<HTMLDivElement>, parentId: string | null = null) => {
    event.preventDefault()
    event.stopPropagation()
    const kind = event.dataTransfer.getData('application/lobby-component') as ComponentKind
    if (componentGroups.some((group) => group.items.some((item) => item.kind === kind))) addComponent(kind, parentId)
  }

  const renderOutline = (component: ScreenComponent, depth = 0): ReactNode => {
    const children = components.filter((item) => item.parentId === component.id)
    const label = component.text || component.hint || component.kind
    return (
      <div key={component.id}>
        <button className={selectedComponentId === component.id ? 'outline-item active' : 'outline-item'} style={{ paddingLeft: 7 + depth * 13 }} onClick={() => setSelectedComponentId(component.id)}>
          <span className="outline-kind">{component.kind.slice(0, 1).toUpperCase()}</span><span className="outline-name">{label}</span>
        </button>
        {children.map((child) => renderOutline(child, depth + 1))}
      </div>
    )
  }

  const updateScreenEvents = (updater: (events: ScreenEvent[]) => ScreenEvent[]) => {
    setProjects((items) => items.map((project) => project.id !== activeProjectId ? project : ({
      ...project,
      updatedAt: new Date().toISOString(),
      screens: project.screens.map((screen) => screen.id !== activeScreenId ? screen : ({
        ...screen,
        events: updater(screen.events ?? [])
      }))
    })))
  }

  const addLogicEvent = () => {
    const button = logicButtons.find((item) => item.id === logicComponentId) ?? logicButtons[0]
    if (!button) return
    const existing = activeScreen?.events?.find((event) => event.componentId === button.id)
    setLogicComponentId(button.id)
    if (existing) return
    updateScreenEvents((events) => [...events, { id: makeId('event'), componentId: button.id, blocks: [] }])
  }

  const addLogicBlock = (type: LogicBlockType, parentId?: string, branch?: 'thenBlocks' | 'elseBlocks') => {
    if (!selectedLogicEvent) return
    const firstDestination = activeProjectRecord?.screens.find((screen) => screen.id !== activeScreenId)?.id ?? ''
    const nextBlock = makeLogicBlock(type, firstDestination)
    updateScreenEvents((events) => events.map((event) => {
      if (event.id !== selectedLogicEvent.id) return event
      if (!parentId || !branch) return { ...event, blocks: [...event.blocks, nextBlock] }
      const append = (blocks: LogicBlock[]): LogicBlock[] => blocks.map((block) => {
        if (block.id === parentId) return { ...block, [branch]: [...block[branch], nextBlock] }
        return { ...block, thenBlocks: append(block.thenBlocks), elseBlocks: append(block.elseBlocks) }
      })
      return { ...event, blocks: append(event.blocks) }
    }))
  }

  const updateLogicBlock = (blockId: string, patch: Partial<LogicBlock>) => {
    if (!selectedLogicEvent) return
    const update = (blocks: LogicBlock[]): LogicBlock[] => blocks.map((block) => ({
      ...block,
      ...(block.id === blockId ? patch : {}),
      thenBlocks: update(block.thenBlocks),
      elseBlocks: update(block.elseBlocks)
    }))
    updateScreenEvents((events) => events.map((event) => event.id === selectedLogicEvent.id ? { ...event, blocks: update(event.blocks) } : event))
  }

  const deleteLogicBlock = (blockId: string) => {
    if (!selectedLogicEvent) return
    const remove = (blocks: LogicBlock[]): LogicBlock[] => blocks
      .filter((block) => block.id !== blockId)
      .map((block) => ({ ...block, thenBlocks: remove(block.thenBlocks), elseBlocks: remove(block.elseBlocks) }))
    updateScreenEvents((events) => events.map((event) => event.id === selectedLogicEvent.id ? { ...event, blocks: remove(event.blocks) } : event))
  }

  const deleteLogicEvent = () => {
    if (!selectedLogicEvent) return
    updateScreenEvents((events) => events.filter((event) => event.id !== selectedLogicEvent.id))
  }

  const navigatePreviewToScreen = (screenId: string) => {
    const destination = activeProjectRecord?.screens.find((screen) => screen.id === screenId)
    if (!destination || destination.id === activeScreenId) {
      setPreviewNotice(destination ? 'You are already on this screen.' : 'Choose a valid destination screen in the button properties.')
      return
    }
    setPreviewHistory((history) => [...history, activeScreenId])
    setActiveScreenId(destination.id)
    setComponents(destination.components)
    setSelectedComponentId(destination.components[0]?.id ?? null)
    setPreviewNotice('Opened ' + destination.name)
  }

  const goBackInPreview = () => {
    const previousScreenId = previewHistory[previewHistory.length - 1]
    const previousScreen = activeProjectRecord?.screens.find((screen) => screen.id === previousScreenId)
    if (!previousScreen) {
      setPreviewHistory([])
      setPreviewNotice('There is no previous screen in this preview.')
      return
    }
    setPreviewHistory((history) => history.slice(0, -1))
    setActiveScreenId(previousScreen.id)
    setComponents(previousScreen.components)
    setSelectedComponentId(previousScreen.components[0]?.id ?? null)
    setPreviewNotice('Returned to ' + previousScreen.name)
  }

  const handlePreviewComponentClick = (component: ScreenComponent) => {
    if (component.kind !== 'button') return
    const screenEvent = activeScreen?.events?.find((event) => event.componentId === component.id)
    if (screenEvent) {
      const runtimeVariables: Record<string, string> = { ...(activeProjectRecord?.variables ?? {}) }
      let variablesChanged = false
      let notice = ''
      const matchesCondition = (block: LogicBlock) => {
        const actual = runtimeVariables[block.conditionVariable] ?? ''
        if (block.conditionOperator === 'equals') return actual === block.conditionValue
        if (block.conditionOperator === 'not-equals') return actual !== block.conditionValue
        if (block.conditionOperator === 'contains') return actual.includes(block.conditionValue)
        if (block.conditionOperator === 'is-empty') return actual.trim().length === 0
        return actual.trim().length > 0
      }
      const runBlocks = (blocks: LogicBlock[]): boolean => {
        for (const block of blocks) {
          if (block.type === 'message') notice = block.message.trim() || 'Button clicked!'
          if (block.type === 'set-variable') {
            const name = block.variableName.trim()
            if (name) {
              runtimeVariables[name] = block.value
              variablesChanged = true
              notice = 'Set ' + name + ' = ' + block.value
            }
          }
          if (block.type === 'if') {
            if (runBlocks(matchesCondition(block) ? block.thenBlocks : block.elseBlocks)) return true
          }
          if (block.type === 'navigate') {
            if (block.targetScreenId) navigatePreviewToScreen(block.targetScreenId)
            else setPreviewNotice('Choose a destination screen in the Logic tab.')
            return true
          }
        }
        return false
      }
      const navigated = runBlocks(screenEvent.blocks)
      if (variablesChanged && activeProjectRecord) {
        setProjects((items) => items.map((project) => project.id === activeProjectRecord.id
          ? { ...project, variables: runtimeVariables, updatedAt: new Date().toISOString() }
          : project))
      }
      if (!navigated && notice) setPreviewNotice(notice)
      return
    }
    if (component.onClickAction === 'navigate') {
      if (!component.targetScreenId) {
        setPreviewNotice('Choose a destination screen in the button properties.')
        return
      }
      navigatePreviewToScreen(component.targetScreenId)
    } else if (component.onClickAction === 'message') {
      setPreviewNotice(component.clickMessage?.trim() || 'Button clicked!')
    }
  }

  const renderScreenComponent = (component: ScreenComponent): ReactNode => {
    const children = components.filter((item) => item.parentId === component.id)
    const isLayout = component.kind === 'container' || component.kind === 'row' || component.kind === 'column'
    const isSelected = selectedComponentId === component.id
    return (
      <div
        key={component.id}
        className={'screen-element' + (isSelected ? ' is-selected' : '') + (isLayout ? ' accepts-children' : '')}
        style={{ width: component.width === 'fit' ? 'fit-content' : component.width, textAlign: component.align }}
        onClick={(event) => { event.stopPropagation(); setSelectedComponentId(component.id) }}
        onDragOver={isLayout ? (event) => { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'copy' } : undefined}
        onDrop={isLayout ? (event) => handleCanvasDrop(event, component.id) : undefined}
      >
        {component.kind === 'text' && <div className="screen-text" style={{ color: component.textColor, fontSize: component.fontSize, background: component.background }}>{component.text}</div>}
        {component.kind === 'button' && <button className="screen-button-component" style={{ color: component.textColor, background: component.background, fontSize: component.fontSize }} onClick={(event) => { event.stopPropagation(); setSelectedComponentId(component.id); handlePreviewComponentClick(component) }}>{component.text}</button>}
        {component.kind === 'input' && <input className="screen-input-component" placeholder={component.hint || 'Enter text...'} readOnly style={{ color: component.textColor, background: component.background, fontSize: component.fontSize }} />}
        {component.kind === 'image' && <div className="screen-image-placeholder" style={{ color: component.textColor, background: component.background }}><ImageIcon size={18} /> {component.text}</div>}
        {component.kind === 'container' && <div className="screen-layout-placeholder container-placeholder" style={{ color: component.textColor, background: component.background }}><strong>{component.text || 'Container'}</strong><div className="nested-children">{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop components inside</span>}</div></div>}
        {component.kind === 'row' && <div className="screen-layout-placeholder row-placeholder" style={{ color: component.textColor, background: component.background }}>{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop into row</span>}</div>}
        {component.kind === 'column' && <div className="screen-layout-placeholder column-placeholder" style={{ color: component.textColor, background: component.background }}>{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop into column</span>}</div>}
        {component.kind === 'switch' && <div className="screen-switch" style={{ color: component.textColor, background: component.background }}><span>{component.text}</span><i /></div>}
        {component.kind === 'spacer' && <div className="screen-spacer">SPACER · 24 DP</div>}
      </div>
    )
  }

  const filteredGroups = useMemo(() => componentGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.label.toLowerCase().includes(componentSearch.toLowerCase()))
  })).filter((group) => group.items.length > 0), [componentSearch])

  const openProject = (projectId: string) => {
    const project = projects.find((item) => item.id === projectId)
    if (!project) return
    const screen = project.screens[0]
    setActiveProjectId(project.id)
    setActiveScreenId(screen.id)
    setPreviewHistory([])
    setComponents(screen.components)
    setSelectedComponentId(screen.components[0]?.id ?? null)
    setView('designer')
    setImportError('')
  }

  const switchScreen = (screenId: string) => {
    const screen = activeProjectRecord?.screens.find((item) => item.id === screenId)
    if (!screen) return
    setPreviewHistory([])
    setPreviewNotice('')
    setActiveScreenId(screen.id)
    setComponents(screen.components)
    setSelectedComponentId(screen.components[0]?.id ?? null)
  }

  const createProject = () => {
    const cleanName = projectName.trim()
    if (!cleanName) return
    if (projects.some((project) => project.name.toLowerCase() === cleanName.toLowerCase())) {
      setImportError('A project with that name already exists.')
      return
    }
    const project = makeProject(cleanName)
    setProjects((items) => [project, ...items])
    setActiveProjectId(project.id)
    setPreviewHistory([])
    setActiveScreenId(project.screens[0].id)
    setComponents([])
    setSelectedComponentId(null)
    setShowNewProject(false)
    setProjectName('Untitled App')
    setView('designer')
    setImportError('')
  }

  const createScreen = () => {
    const cleanName = screenName.trim().replace(/\.xml$/i, '')
    if (!cleanName || !activeProjectRecord) return
    if (activeProjectRecord.screens.some((screen) => screen.name.toLowerCase() === cleanName.toLowerCase())) {
      setImportError('That screen name already exists in this project.')
      return
    }
    const screen: ProjectScreen = { id: makeId('screen'), name: cleanName, components: [], events: [] }
    setProjects((items) => items.map((project) => project.id === activeProjectId ? { ...project, screens: [...project.screens, screen] } : project))
    setActiveScreenId(screen.id)
    setPreviewHistory([])
    setComponents([])
    setSelectedComponentId(null)
    setShowNewScreen(false)
    setScreenName('NewScreen')
    setView('designer')
    setImportError('')
  }

  const renameActiveScreen = () => {
    if (!activeScreen || !activeProjectRecord) return
    const answer = window.prompt('Rename screen', activeScreen.name)
    const cleanName = answer?.trim().replace(/\.xml$/i, '')
    if (!cleanName || cleanName === activeScreen.name) return
    if (activeProjectRecord.screens.some((screen) => screen.id !== activeScreen.id && screen.name.toLowerCase() === cleanName.toLowerCase())) {
      window.alert('A screen with that name already exists.')
      return
    }
    setProjects((items) => items.map((project) => project.id !== activeProjectId ? project : ({
      ...project, screens: project.screens.map((screen) => screen.id === activeScreen.id ? { ...screen, name: cleanName } : screen)
    })))
  }

  const deleteActiveScreen = () => {
    if (!activeProjectRecord || !activeScreen) return
    if (activeProjectRecord.screens.length <= 1) {
      window.alert('Every project needs at least one screen.')
      return
    }
    if (!window.confirm('Delete ' + activeScreen.name + ' and all of its components?')) return
    const remaining = activeProjectRecord.screens.filter((screen) => screen.id !== activeScreen.id)
    const next = remaining[0]
    setProjects((items) => items.map((project) => project.id === activeProjectId ? { ...project, screens: remaining } : project))
    setActiveScreenId(next.id)
    setComponents(next.components)
    setSelectedComponentId(next.components[0]?.id ?? null)
  }

  const renameActiveProject = () => {
    if (!activeProjectRecord) return
    const answer = window.prompt('Rename project', activeProjectRecord.name)
    const cleanName = answer?.trim()
    if (!cleanName || cleanName === activeProjectRecord.name) return
    if (projects.some((project) => project.id !== activeProjectId && project.name.toLowerCase() === cleanName.toLowerCase())) {
      window.alert('A project with that name already exists.')
      return
    }
    setProjects((items) => items.map((project) => project.id === activeProjectId ? { ...project, name: cleanName } : project))
  }

  const deleteActiveProject = () => {
    if (!activeProjectRecord) return
    if (projects.length <= 1) {
      window.alert('Keep at least one project in your workspace.')
      return
    }
    if (!window.confirm('Delete the project "' + activeProjectRecord.name + '" and all of its screens?')) return
    const remaining = projects.filter((project) => project.id !== activeProjectId)
    const next = remaining[0]
    setProjects(remaining)
    setActiveProjectId(next.id)
    setActiveScreenId(next.screens[0].id)
    setComponents(next.screens[0].components)
    setSelectedComponentId(next.screens[0].components[0]?.id ?? null)
    setView('overview')
  }

  const exportActiveProject = () => {
    if (!activeProjectRecord) return
    const projectToExport = {
      ...activeProjectRecord,
      screens: activeProjectRecord.screens.map((screen) => screen.id === activeScreenId ? { ...screen, components } : screen)
    }
    const blob = new Blob([JSON.stringify({ format: 'lobbydroid-project', version: 1, project: projectToExport }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = projectToExport.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.lobbydroid.json'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const importProjectFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      const source = parsed?.project
      if (parsed?.format !== 'lobbydroid-project' || !source || typeof source.name !== 'string' || !Array.isArray(source.screens) || source.screens.length === 0) {
        throw new Error('This file is not a valid LobbyDroid project backup.')
      }
      const imported: LobbyProject = {
        id: makeId('project'),
        name: source.name,
        packageName: typeof source.packageName === 'string' ? source.packageName : 'com.example.importedapp',
        updatedAt: new Date().toISOString(),
        screens: source.screens.map((screen: any) => ({
          id: makeId('screen'),
          name: typeof screen.name === 'string' ? screen.name : 'MainActivity',
          components: normalizeComponents(screen.components),
          events: normalizeEvents(screen.events)
        })),
        variables: source.variables && typeof source.variables === 'object' && !Array.isArray(source.variables) ? source.variables : {}
      }
      const originalName = imported.name
      let uniqueName = originalName
      let suffix = 1
      while (projects.some((project) => project.name.toLowerCase() === uniqueName.toLowerCase())) {
        suffix += 1
        uniqueName = originalName + ' (Imported ' + suffix + ')'
      }
      imported.name = uniqueName
      setProjects((items) => [imported, ...items])
      setActiveProjectId(imported.id)
    setPreviewHistory([])
      setPreviewHistory([])
      setActiveScreenId(imported.screens[0].id)
      setComponents(imported.screens[0].components)
      setSelectedComponentId(imported.screens[0].components[0]?.id ?? null)
      setView('designer')
      setImportError('')
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Unable to import this project.')
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Blocks size={20} strokeWidth={2.4} /></div>
          <div><div className="brand-name">Lobby<span>Droid</span></div><div className="brand-caption">ANDROID STUDIO, REIMAGINED</div></div>
        </div>

        <button className={`workspace-switcher ${view === 'overview' ? 'selected' : ''}`} onClick={() => setView('overview')}>
          <div className="workspace-icon"><LayoutDashboard size={16} /></div>
          <span>Workspace</span><ChevronDown size={15} className="muted-icon" />
        </button>

        <div className="side-label">BUILD</div>
        <nav className="nav-list">
          <button className={view === 'designer' ? 'nav-item active' : 'nav-item'} onClick={() => setView('designer')}><Smartphone size={17} /> <span>UI Designer</span><span className="nav-pill">NEW</span></button>
          <button className={view === 'logic' ? 'nav-item active' : 'nav-item'} onClick={() => setView('logic')}><Workflow size={17} /> <span>Logic Builder</span></button>
          <button className={view === 'code' ? 'nav-item active' : 'nav-item'} onClick={() => setView('code')}><Code2 size={17} /> <span>Code Editor</span></button>
        </nav>

        <div className="side-label projects-label">PROJECTS <button title="New project" onClick={() => setShowNewProject(true)}><Plus size={15} /></button></div>
        <div className="project-nav">
          {projects.map((project, index) => (
            <button key={project.id} className={activeProjectId === project.id && view !== 'overview' ? 'project-link chosen' : 'project-link'} onClick={() => openProject(project.id)}>
              {activeProjectId === project.id ? <FolderOpen size={15} /> : <Folder size={15} />}
              <span>{project.name}</span><span className="project-dot" />
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><Sparkles size={16} /></div><div><strong>Made for makers</strong><p>Build something brilliant today.</p></div></div>
          <button className="nav-item settings-link"><Settings2 size={17} /><span>Preferences</span></button>
          <div className="profile-row"><div className="avatar">L</div><div className="profile-copy"><strong>Local workspace</strong><span>Free · Personal</span></div><CircleHelp size={16} className="muted-icon" /></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>LobbyDroid</span><ChevronRight size={14} /><strong>{view === 'overview' ? 'Workspace' : activeProject}</strong>{view !== 'overview' && <><ChevronRight size={14} /><span>{view === 'designer' ? 'UI Designer' : view === 'logic' ? 'Logic Builder' : 'Code Editor'}</span></>}</div>
          <div className="top-actions"><div className="search-box"><Search size={15} /><span>Search anything</span><kbd>⌘ K</kbd></div><button className="icon-button" title="Help"><CircleHelp size={17} /></button><div className="top-avatar">L</div></div>
        </header>

        {view === 'overview' ? (
          <section className="dashboard page-enter">
            <div className="welcome-row"><div><div className="eyebrow"><span className="status-dot" /> YOUR CREATIVE WORKSPACE</div><h1>Build apps.<br /><span>Bring ideas to life.</span></h1><p className="welcome-copy">Everything you need to turn a spark of an idea into an Android app.</p></div><div className="hero-art"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-phone"><div className="phone-camera" /><div className="phone-screen"><div className="screen-top"><span /><span /></div><div className="screen-card"><div /><div /><div /></div><div className="screen-button" /></div></div><div className="float-chip chip-one"><WandSparkles size={15} /> Visual builder</div><div className="float-chip chip-two"><Zap size={15} /> Instant ideas</div></div></div>
            <div className="quick-actions"><button className="primary-button" onClick={() => setShowNewProject(true)}><Plus size={17} /> Create new project</button><label className="secondary-button import-project-label"><Upload size={15} /> Import project<input type="file" accept=".json,.lobbydroid.json,application/json" onChange={importProjectFile} /></label><div className="shortcut-hint"><Command size={13} /> Your next big idea starts here</div></div>
            {importError && <div className="workspace-notice"><span>{importError}</span><button onClick={() => setImportError('')} aria-label="Dismiss"><X size={14} /></button></div>}
            <div className="section-heading"><div><h2>Recent projects</h2><p>Pick up right where you left off.</p></div><button className="text-button" onClick={() => setShowNewProject(true)}>View all <ChevronRight size={14} /></button></div>
            <div className="project-grid">
              {projects.slice(0, 6).map((project, index) => <button className="project-card" key={project.id} onClick={() => openProject(project.id)}><div className={`project-art ${['violet', 'blue', 'orange'][index % 3]}`}><div className="mini-device"><div className="mini-device-top" /><div className="mini-device-content"><span /><span /><span /></div></div><div className="project-art-icon">{index % 3 === 0 ? <Layers3 size={17} /> : index % 3 === 1 ? <Grid2X2 size={17} /> : <Zap size={17} />}</div></div><div className="project-card-info"><div><strong>{project.name}</strong><span>{project.packageName} · {project.screens.length} screens</span></div><span className="project-updated">{formatUpdated(project.updatedAt)}</span></div></button>)}
              {projects.length === 0 && <div className="empty-projects">No projects yet. Create your first app to get started.</div>}
            </div>
            <div className="bottom-banner"><div className="banner-icon"><Zap size={18} /></div><div><strong>Your toolkit, without the complexity.</strong><p>Design screens visually, connect logic, and generate Android code — all in one place.</p></div><button onClick={() => setView('designer')}>Explore the designer <ChevronRight size={14} /></button></div>
          </section>
        ) : (
          <section className="editor-page page-enter">
            <div className="editor-heading"><div><div className="eyebrow"><span className="status-dot" /> PROJECT WORKSPACE</div><h1>{activeProject}</h1><p>{activeProjectRecord?.packageName} · {activeProjectRecord?.screens.length ?? 0} screens</p></div><div className="editor-actions"><button className="secondary-button" onClick={renameActiveProject}><Pencil size={14} /> Rename</button><button className="secondary-button" onClick={exportActiveProject}><Download size={14} /> Export</button><button className="secondary-button project-delete-action" onClick={deleteActiveProject}><Trash2 size={14} /> Delete</button></div></div>
            <div className="editor-tabs">{(['designer', 'logic', 'code'] as View[]).map((item) => <button key={item} className={view === item ? 'editor-tab selected' : 'editor-tab'} onClick={() => setView(item)}>{item === 'designer' ? <Smartphone size={15} /> : item === 'logic' ? <Workflow size={15} /> : <Braces size={15} />}{item === 'designer' ? 'Designer' : item === 'logic' ? 'Logic' : 'Code'}</button>)}</div>
            {(view === 'designer' || view === 'logic') && activeProjectRecord && <div className="screen-manager-bar">
              <div className="screen-manager-title"><span>SCREENS</span><strong>{activeScreen?.name ?? 'No screen'}</strong></div>
              <div className="screen-tab-list">{activeProjectRecord.screens.map((screen) => <button key={screen.id} className={activeScreenId === screen.id ? 'screen-tab active' : 'screen-tab'} onClick={() => switchScreen(screen.id)}><Smartphone size={13} /> {screen.name}</button>)}</div>
              <div className="screen-manager-actions"><button className="screen-add-button" onClick={() => setShowNewScreen(true)}><Plus size={14} /> New screen</button><button title="Rename screen" onClick={renameActiveScreen} disabled={!activeScreen}><Pencil size={13} /></button><button title="Delete screen" onClick={deleteActiveScreen} disabled={!activeScreen || activeProjectRecord.screens.length <= 1}><Trash2 size={13} /></button></div>
            </div>}
            {importError && <div className="workspace-notice"><span>{importError}</span><button onClick={() => setImportError('')} aria-label="Dismiss"><X size={14} /></button></div>}
            {view === 'designer' && <div className="workbench designer-workbench">
              <div className="tool-panel">
                <div className="panel-title">COMPONENTS <span className="panel-count">{components.length} ITEMS</span></div>
                <div className="component-search"><Search size={13} /><input value={componentSearch} onChange={(event) => setComponentSearch(event.target.value)} placeholder="Find a component" /></div>
                {filteredGroups.map((group) => <div key={group.title}>
                  <div className="component-group">{group.title}</div>
                  {group.items.map((item) => <div className="component-item" key={item.kind} draggable onDragStart={(event) => { event.dataTransfer.setData('application/lobby-component', item.kind); event.dataTransfer.effectAllowed = 'copy' }} onClick={() => addComponent(item.kind)} title={'Add ' + item.label}>
                    <span className="component-glyph">{item.label.slice(0, 1)}</span><span>{item.label}</span><button aria-label={'Add ' + item.label} onClick={(event) => { event.stopPropagation(); addComponent(item.kind) }}><Plus size={13} /></button>
                  </div>)}
                </div>)}
                <div className="outline-section">
                  <div className="component-group">SCREEN OUTLINE <span className="outline-total">{components.length}</span></div>
                  {components.filter((item) => !item.parentId).map((item) => renderOutline(item))}
                  {components.length === 0 && <div className="outline-empty">Your screen is empty.</div>}
                </div>
                <p className="panel-hint">Click a component or drag it onto the phone preview.</p>
              </div>

              <div className="canvas-area">
                <div className="canvas-toolbar"><span>{(activeScreen?.name ?? 'MainActivity').toUpperCase()}.XML</span><div><button className="preview-back-button" onClick={goBackInPreview} disabled={previewHistory.length === 0}><ArrowLeft size={12} /> Back</button><span className="device-select"><Smartphone size={13} /> Pixel 7 <ChevronDown size={12} /></span><span className="zoom-label">100%</span></div></div>
                <div className="device-stage" onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }} onDrop={handleCanvasDrop}>
                  <div className="device-frame"><div className="device-notch" /><div className="device-content">
                    <div className="preview-status"><span>9:41</span><span>●●●</span></div>
                    <div className="preview-appbar">{activeProject} <span>⋮</span></div>
                    {previewNotice && <div className="preview-toast" role="status">{previewNotice}</div>}
                    <div className="screen-content" onClick={() => setSelectedComponentId(null)}>
                      {components.filter((item) => !item.parentId).length === 0 && <div className="canvas-empty">Drag components here<br /><span>or choose one from the left panel</span></div>}
                      {components.filter((item) => !item.parentId).map((component) => renderScreenComponent(component))}
                    </div>
                  </div></div>
                </div>
                <div className="canvas-footer"><span><span className="status-dot" /> Saved in this browser</span><span>{activeScreen?.name ?? 'MainActivity'} · {components.length} components · 360 × 800 dp</span></div>
              </div>

              <div className="inspector-panel">
                <div className="panel-title">PROPERTIES <span className="panel-count">{selectedComponent ? selectedComponent.kind.toUpperCase() : 'NONE'}</span></div>
                {selectedComponent ? <div className="properties-form">
                  <div className="selected-component-heading"><div className="selected-component-icon"><Settings2 size={16} /></div><div><strong>{selectedComponent.kind[0].toUpperCase() + selectedComponent.kind.slice(1)}</strong><span>Selected component</span></div></div>
                  {(selectedComponent.kind === 'text' || selectedComponent.kind === 'button' || selectedComponent.kind === 'image' || selectedComponent.kind === 'container' || selectedComponent.kind === 'switch') && <label className="property-field"><span>TEXT / LABEL</span><input value={selectedComponent.text} onChange={(event) => updateSelectedComponent({ text: event.target.value })} /></label>}
                  {selectedComponent.kind === 'input' && <label className="property-field"><span>PLACEHOLDER</span><input value={selectedComponent.hint} onChange={(event) => updateSelectedComponent({ hint: event.target.value })} /></label>}
                  {selectedComponent.kind === 'button' && <div className="event-properties-section">
                    <div className="component-group"><MousePointerClick size={12} /> CLICK EVENT</div>
                    <label className="property-field"><span>ON CLICK</span><select value={selectedComponent.onClickAction ?? 'none'} onChange={(event) => {
                      const action = event.target.value as NonNullable<ScreenComponent['onClickAction']>
                      const firstDestination = activeProjectRecord?.screens.find((screen) => screen.id !== activeScreenId)
                      updateSelectedComponent({
                        onClickAction: action,
                        targetScreenId: action === 'navigate' ? (selectedComponent.targetScreenId || firstDestination?.id || '') : selectedComponent.targetScreenId
                      })
                    }}><option value="none">Do nothing</option><option value="navigate">Navigate to screen</option><option value="message">Show message</option></select></label>
                    {selectedComponent.onClickAction === 'navigate' && <label className="property-field"><span>DESTINATION SCREEN</span><select value={selectedComponent.targetScreenId ?? ''} disabled={!activeProjectRecord || activeProjectRecord.screens.filter((screen) => screen.id !== activeScreenId).length === 0} onChange={(event) => updateSelectedComponent({ targetScreenId: event.target.value })}>
                      <option value="">Choose a screen</option>{activeProjectRecord?.screens.filter((screen) => screen.id !== activeScreenId).map((screen) => <option key={screen.id} value={screen.id}>{screen.name}</option>)}
                    </select>{activeProjectRecord && activeProjectRecord.screens.length < 2 && <span className="property-help">Create another screen to enable navigation.</span>}</label>}
                    {selectedComponent.onClickAction === 'message' && <label className="property-field"><span>MESSAGE</span><input value={selectedComponent.clickMessage ?? ''} placeholder="Welcome to LobbyDroid!" onChange={(event) => updateSelectedComponent({ clickMessage: event.target.value })} /></label>}
                    <p className="event-hint">Click this button in the phone preview to test its action.</p>
                  </div>}
                  {selectedComponent.kind === 'button' && <div className="event-properties-section">
                    <div className="event-section-title"><MousePointerClick size={13} /> CLICK EVENT</div>
                    <label className="property-field"><span>ON CLICK</span><select value={selectedComponent.onClickAction ?? 'none'} onChange={(event) => {
                      const action = event.target.value as NonNullable<ScreenComponent['onClickAction']>
                      const firstDestination = activeProjectRecord?.screens.find((screen) => screen.id !== activeScreenId)
                      updateSelectedComponent({
                        onClickAction: action,
                        targetScreenId: action === 'navigate' ? (selectedComponent.targetScreenId || firstDestination?.id || '') : selectedComponent.targetScreenId
                      })
                    }}><option value="none">Do nothing</option><option value="navigate">Navigate to screen</option><option value="message">Show message</option></select></label>
                    {selectedComponent.onClickAction === 'navigate' && <label className="property-field"><span>DESTINATION SCREEN</span><select value={selectedComponent.targetScreenId ?? ''} disabled={!activeProjectRecord || activeProjectRecord.screens.length < 2} onChange={(event) => updateSelectedComponent({ targetScreenId: event.target.value })}>
                      <option value="">Choose a screen</option>{activeProjectRecord?.screens.filter((screen) => screen.id !== activeScreenId).map((screen) => <option key={screen.id} value={screen.id}>{screen.name}</option>)}
                    </select>{activeProjectRecord && activeProjectRecord.screens.length < 2 && <span className="property-help">Create another screen to enable navigation.</span>}</label>}
                    {selectedComponent.onClickAction === 'message' && <label className="property-field"><span>MESSAGE</span><input value={selectedComponent.clickMessage ?? ''} placeholder="Welcome to LobbyDroid!" onChange={(event) => updateSelectedComponent({ clickMessage: event.target.value })} /></label>}
                    <p className="event-hint">Click this button in the phone preview to test its action.</p>
                  </div>}
                  <label className="property-field"><span>PARENT LAYOUT</span><select value={selectedComponent.parentId ?? ''} onChange={(event) => updateSelectedComponent({ parentId: event.target.value || null })}><option value="">Screen root</option>{allowedParentComponents.map((parent) => <option key={parent.id} value={parent.id}>{parent.kind.toUpperCase()} · {parent.text || parent.id.slice(0, 12)}</option>)}</select></label>
                  <label className="property-field"><span>WIDTH</span><select value={selectedComponent.width} onChange={(event) => updateSelectedComponent({ width: event.target.value })}><option value="100%">Match parent</option><option value="fit">Wrap content</option><option value="80%">80%</option><option value="60%">60%</option></select></label>
                  {(selectedComponent.kind === 'text' || selectedComponent.kind === 'button' || selectedComponent.kind === 'input') && <>
                    <label className="property-field"><span>FONT SIZE · {selectedComponent.fontSize}px</span><input type="range" min="8" max="32" value={selectedComponent.fontSize} onChange={(event) => updateSelectedComponent({ fontSize: Number(event.target.value) })} /></label>
                    <label className="property-field"><span>TEXT COLOR</span><div className="color-control"><input type="color" value={selectedComponent.textColor} onChange={(event) => updateSelectedComponent({ textColor: event.target.value })} /><code>{selectedComponent.textColor}</code></div></label>
                  </>}
                  <label className="property-field"><span>BACKGROUND</span><div className="color-control"><input type="color" value={selectedComponent.background === 'transparent' ? '#ffffff' : selectedComponent.background} onChange={(event) => updateSelectedComponent({ background: event.target.value })} /><code>{selectedComponent.background}</code><button onClick={() => updateSelectedComponent({ background: 'transparent' })}>Clear</button></div></label>
                  <label className="property-field"><span>ALIGNMENT</span><select value={selectedComponent.align} onChange={(event) => updateSelectedComponent({ align: event.target.value as ScreenComponent['align'] })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
                  <div className="property-actions"><button onClick={() => moveSelectedComponent(-1)} title="Move up"><ArrowUp size={14} /></button><button onClick={() => moveSelectedComponent(1)} title="Move down"><ArrowDown size={14} /></button><button onClick={duplicateSelectedComponent}><Copy size={14} /> Duplicate</button><button className="delete-component" onClick={deleteSelectedComponent}><Trash2 size={14} /> Delete</button></div>
                </div> : <div className="empty-inspector"><div className="empty-inspector-icon"><Settings2 size={19} /></div><strong>Select a component</strong><p>Choose an element on the phone preview to edit its properties.</p></div>}
              </div>
            </div>}
            {view === 'logic' && <div className="logic-workspace">
              <div className="logic-heading">
                <div><div className="eyebrow"><span className="status-dot" /> VISUAL EVENT PROGRAMMING</div><h2>Logic Builder</h2><p>Connect button events to actions, variables, and conditions. Test everything in the phone preview.</p></div>
                <div className="logic-variable-count"><Braces size={15} /><strong>{Object.keys(logicVariables).length}</strong><span>PROJECT VARIABLES</span></div>
              </div>
              <div className="logic-layout">
                <aside className="logic-events-panel">
                  <div className="logic-panel-title"><span>BUTTON EVENTS</span><span>{activeScreen?.events?.length ?? 0}</span></div>
                  {logicButtons.length === 0 ? <div className="logic-empty">No buttons on this screen yet. Add a Button in the Designer first.</div> : <>
                    <label className="property-field logic-source-field"><span>EVENT SOURCE</span><select value={logicButtons.some((item) => item.id === logicComponentId) ? logicComponentId : ''} onChange={(event) => setLogicComponentId(event.target.value)}>
                      <option value="">Choose a button</option>{logicButtons.map((button) => <option key={button.id} value={button.id}>{button.text || 'Button'}</option>)}
                    </select></label>
                    <button className="logic-add-event" onClick={addLogicEvent}><Plus size={14} /> {activeScreen?.events?.some((event) => event.componentId === logicComponentId) ? 'Open event' : 'Create button event'}</button>
                    <div className="logic-event-list">{logicButtons.filter((button) => activeScreen?.events?.some((event) => event.componentId === button.id)).map((button) => <button key={button.id} className={logicComponentId === button.id ? 'logic-event-item active' : 'logic-event-item'} onClick={() => setLogicComponentId(button.id)}><MousePointerClick size={13} /><span>{button.text || 'Button'}</span><small>{activeScreen?.events?.find((event) => event.componentId === button.id)?.blocks.length ?? 0}</small></button>)}</div>
                  </>}
                  <div className="logic-variables">
                    <div className="logic-panel-title"><span>PROJECT VARIABLES</span><span>{Object.keys(logicVariables).length}</span></div>
                    {Object.entries(logicVariables).length === 0 ? <p>No variables yet. Add a Set Variable block to create one.</p> : Object.entries(logicVariables).map(([name, value]) => <div className="logic-variable-row" key={name}><code>{name}</code><span>{value}</span></div>)}
                  </div>
                </aside>
                <main className="logic-editor-panel">
                  {selectedLogicEvent ? <>
                    <div className="logic-event-header">
                      <div className="logic-trigger-icon"><Zap size={16} /></div>
                      <div><span>EVENT TRIGGER</span><strong>When “{logicButtons.find((button) => button.id === logicComponentId)?.text || 'Button'}” is clicked</strong></div>
                      <button className="logic-delete-event" onClick={deleteLogicEvent}><Trash2 size={13} /> Remove event</button>
                    </div>
                    <div className="logic-flow-label"><Workflow size={14} /> ACTION FLOW <span>Runs from top to bottom</span></div>
                    {selectedLogicEvent.blocks.length === 0 && <div className="logic-empty-flow"><Blocks size={24} /><strong>Your event is empty</strong><span>Add your first block to decide what happens when this button is clicked.</span></div>}
                    <div className="logic-block-list">
                      {selectedLogicEvent.blocks.map((block, index) => <div className="logic-block" key={block.id}>
                        <div className="logic-block-top"><span className={'logic-block-number ' + block.type}>{index + 1}</span><strong>{block.type === 'if' ? 'IF / ELSE CONDITION' : block.type === 'set-variable' ? 'SET VARIABLE' : block.type === 'navigate' ? 'NAVIGATE TO SCREEN' : 'SHOW MESSAGE'}</strong><button title="Delete block" onClick={() => deleteLogicBlock(block.id)}><Trash2 size={12} /></button></div>
                        {block.type === 'message' && <label className="property-field"><span>MESSAGE TO SHOW IN PREVIEW</span><input value={block.message} onChange={(event) => updateLogicBlock(block.id, { message: event.target.value })} placeholder="Hello there!" /></label>}
                        {block.type === 'navigate' && <label className="property-field"><span>DESTINATION SCREEN</span><select value={block.targetScreenId} onChange={(event) => updateLogicBlock(block.id, { targetScreenId: event.target.value })}><option value="">Choose a screen</option>{activeProjectRecord?.screens.filter((screen) => screen.id !== activeScreenId).map((screen) => <option key={screen.id} value={screen.id}>{screen.name}</option>)}</select></label>}
                        {block.type === 'set-variable' && <div className="logic-fields-two"><label className="property-field"><span>VARIABLE NAME</span><input value={block.variableName} onChange={(event) => updateLogicBlock(block.id, { variableName: event.target.value })} placeholder="score" /></label><label className="property-field"><span>VALUE</span><input value={block.value} onChange={(event) => updateLogicBlock(block.id, { value: event.target.value })} placeholder="10" /></label></div>}
                        {block.type === 'if' && <div className="logic-condition">
                          <div className="logic-fields-two"><label className="property-field"><span>VARIABLE</span><input value={block.conditionVariable} onChange={(event) => updateLogicBlock(block.id, { conditionVariable: event.target.value })} placeholder="score" /></label><label className="property-field"><span>RULE</span><select value={block.conditionOperator} onChange={(event) => updateLogicBlock(block.id, { conditionOperator: event.target.value as LogicConditionOperator })}><option value="equals">equals</option><option value="not-equals">does not equal</option><option value="contains">contains</option><option value="is-empty">is empty</option><option value="not-empty">is not empty</option></select></label></div>
                          {!['is-empty', 'not-empty'].includes(block.conditionOperator) && <label className="property-field"><span>COMPARE WITH</span><input value={block.conditionValue} onChange={(event) => updateLogicBlock(block.id, { conditionValue: event.target.value })} /></label>}
                          <div className="logic-branches">
                            <div className="logic-branch then"><div className="logic-branch-title"><strong>THEN</strong><button onClick={() => addLogicBlock('message', block.id, 'thenBlocks')}><Plus size={11} /> Message</button><button onClick={() => addLogicBlock('set-variable', block.id, 'thenBlocks')}><Plus size={11} /> Variable</button></div>{block.thenBlocks.length ? block.thenBlocks.map((nested) => <div className="logic-nested-action" key={nested.id}><strong>{nested.type === 'set-variable' ? 'Set ' + nested.variableName : nested.type === 'navigate' ? 'Navigate' : nested.type === 'if' ? 'Nested condition' : 'Show message'}</strong>{nested.type === 'message' && <input value={nested.message} onChange={(event) => updateLogicBlock(nested.id, { message: event.target.value })} />}{nested.type === 'set-variable' && <div className="logic-fields-two"><input value={nested.variableName} onChange={(event) => updateLogicBlock(nested.id, { variableName: event.target.value })} /><input value={nested.value} onChange={(event) => updateLogicBlock(nested.id, { value: event.target.value })} /></div>}<button onClick={() => deleteLogicBlock(nested.id)}><Trash2 size={11} /></button></div>) : <p>No THEN actions yet.</p>}</div>
                            <div className="logic-branch else"><div className="logic-branch-title"><strong>ELSE</strong><button onClick={() => addLogicBlock('message', block.id, 'elseBlocks')}><Plus size={11} /> Message</button><button onClick={() => addLogicBlock('set-variable', block.id, 'elseBlocks')}><Plus size={11} /> Variable</button></div>{block.elseBlocks.length ? block.elseBlocks.map((nested) => <div className="logic-nested-action" key={nested.id}><strong>{nested.type === 'set-variable' ? 'Set ' + nested.variableName : nested.type === 'navigate' ? 'Navigate' : nested.type === 'if' ? 'Nested condition' : 'Show message'}</strong>{nested.type === 'message' && <input value={nested.message} onChange={(event) => updateLogicBlock(nested.id, { message: event.target.value })} />}{nested.type === 'set-variable' && <div className="logic-fields-two"><input value={nested.variableName} onChange={(event) => updateLogicBlock(nested.id, { variableName: event.target.value })} /><input value={nested.value} onChange={(event) => updateLogicBlock(nested.id, { value: event.target.value })} /></div>}<button onClick={() => deleteLogicBlock(nested.id)}><Trash2 size={11} /></button></div>) : <p>No ELSE actions yet.</p>}</div>
                          </div>
                        </div>}
                      </div>)}
                    </div>
                    <div className="logic-add-row"><select value={newLogicBlockType} onChange={(event) => setNewLogicBlockType(event.target.value as LogicBlockType)}><option value="message">Show message</option><option value="navigate">Navigate to screen</option><option value="set-variable">Set variable</option><option value="if">If / else condition</option></select><button onClick={() => addLogicBlock(newLogicBlockType)}><Plus size={14} /> Add block</button></div>
                    <p className="logic-test-hint"><Smartphone size={13} /> Open Designer and click this button in the phone preview to run its event.</p>
                  </> : <div className="logic-empty-flow"><Workflow size={28} /><strong>Select a button event</strong><span>Choose a button on the left, then create an event to start connecting logic blocks.</span></div>}
                </main>
              </div>
            </div>}
            {view === 'code' && <div className="code-workspace"><div className="code-sidebar"><span>PROJECT FILES</span><div><FolderOpen size={14} /> app</div><div className="file-active"><Braces size={14} /> MainActivity.java</div><div><Folder size={14} /> res</div><div><Folder size={14} /> assets</div></div><div className="code-content"><div className="code-filebar"><Braces size={14} /> MainActivity.java <span>READ ONLY PREVIEW</span></div><pre><code>{`package com.example.myapp;

import android.os.Bundle;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
    }
}`}</code></pre></div></div>}
          </section>
        )}
      </main>

      {showNewProject && <div className="modal-backdrop" onClick={() => setShowNewProject(false)}><div className="new-project-modal" onClick={(event) => event.stopPropagation()}><div className="modal-icon"><Plus size={20} /></div><h2>Create a project</h2><p>Give your next Android app a name to get started.</p><label htmlFor="project-name">PROJECT NAME</label><input id="project-name" autoFocus value={projectName} onChange={(event) => setProjectName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && createProject()} />{importError && <p className="modal-error">{importError}</p>}<div className="modal-actions"><button className="secondary-button" onClick={() => setShowNewProject(false)}>Cancel</button><button className="primary-button" onClick={createProject} disabled={!projectName.trim()}>Create project <ChevronRight size={15} /></button></div></div></div>}
      {showNewScreen && <div className="modal-backdrop" onClick={() => setShowNewScreen(false)}><div className="new-project-modal" onClick={(event) => event.stopPropagation()}><div className="modal-icon"><FilePlus2 size={20} /></div><h2>Add a screen</h2><p>Create another screen in {activeProject}.</p><label htmlFor="screen-name">SCREEN NAME</label><input id="screen-name" autoFocus value={screenName} onChange={(event) => setScreenName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && createScreen()} />{importError && <p className="modal-error">{importError}</p>}<div className="modal-actions"><button className="secondary-button" onClick={() => setShowNewScreen(false)}>Cancel</button><button className="primary-button" onClick={createScreen} disabled={!screenName.trim()}>Create screen <ChevronRight size={15} /></button></div></div></div>}
    </div>
  )
}

export default App
