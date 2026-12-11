import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react'
import ProgramStudio from './ProgramStudio'
import { createDefaultProgrammingModel, normalizeProgrammingModel, type ProgrammingProjectModel } from './logic/programmingModel'
import { executeProgrammingEvents } from './logic/programmingRuntime'
import type { LogicEventTrigger } from './logic/eventTriggers'
import { phoneDisplayPresets } from './logic/phoneDisplays'
import { createAndroidProjectZip, generateAndroidProject } from './codegen/androidProject'
import { clearSavedAndroidSdk, restoreAndroidSdkFolder, selectAndroidSdkFolder, type AndroidSdkReport } from './sdk/androidSdk'
import {
  Blocks, Box, Braces, ChevronDown, ChevronRight, CircleHelp, Code2,
  Command, Copy, Folder, FolderOpen, Grid2X2, Image as ImageIcon,
  LayoutDashboard, Layers3, Plus, Search, Settings2, Smartphone,
  Sparkles, Terminal, Trash2, WandSparkles, Workflow, Zap,
  ArrowUp, ArrowDown, Download, Upload, Pencil, FilePlus2, X, ArrowLeft, MousePointerClick,
  HardDrive, FileCode2, CheckCircle2, AlertCircle, RefreshCw, ExternalLink, Package
} from 'lucide-react'

type View = 'overview' | 'designer' | 'studio' | 'code' | 'sdk'
type ComponentKind = 'text' | 'button' | 'input' | 'image' | 'container' | 'row' | 'column' | 'switch' | 'spacer' | 'checkbox' | 'radio' | 'progress' | 'seekbar' | 'spinner' | 'datePicker' | 'timePicker' | 'calendar' | 'rating' | 'autoComplete' | 'webView' | 'videoView' | 'listView' | 'gridView' | 'recyclerView' | 'textClock' | 'scrollView' | 'horizontalScroll' | 'frame' | 'radioGroup' | 'materialButton' | 'materialCard' | 'swipeRefresh' | 'tabLayout'

interface ComponentInsets { top: number; right: number; bottom: number; left: number }

interface ScreenComponent {
  id: string
  androidId?: string
  kind: ComponentKind
  text: string
  hint: string
  fontSize: number
  textColor: string
  background: string
  align: 'left' | 'center' | 'right'
  width: string
  height?: string
  padding?: ComponentInsets
  margin?: ComponentInsets
  weight?: number
  visibility?: 'visible' | 'invisible' | 'gone'
  enabled?: boolean
  alpha?: number
  elevation?: number
  cornerRadius?: number
  rotation?: number
  parentId: string | null
  onClickAction?: 'none' | 'navigate' | 'message'
  targetScreenId?: string
  clickMessage?: string
  options?: string[]
  progress?: number
}

const componentGroups: { title: string; items: { kind: ComponentKind; label: string }[] }[] = [
  { title: 'LAYOUT', items: [{ kind: 'container', label: 'Linear Layout' }, { kind: 'row', label: 'Horizontal Linear Layout' }, { kind: 'column', label: 'Vertical Linear Layout' }, { kind: 'frame', label: 'Frame Layout' }, { kind: 'scrollView', label: 'Scroll View' }, { kind: 'horizontalScroll', label: 'Horizontal Scroll View' }, { kind: 'radioGroup', label: 'Radio Group' }, { kind: 'materialCard', label: 'Material Card' }, { kind: 'swipeRefresh', label: 'Swipe Refresh Layout' }, { kind: 'spacer', label: 'Spacer' }] },
  { title: 'BASIC VIEWS', items: [{ kind: 'text', label: 'TextView' }, { kind: 'button', label: 'Button' }, { kind: 'materialButton', label: 'Material Button' }, { kind: 'input', label: 'EditText' }, { kind: 'autoComplete', label: 'Auto Complete Text' }, { kind: 'image', label: 'ImageView' }, { kind: 'webView', label: 'WebView' }, { kind: 'videoView', label: 'VideoView' }, { kind: 'textClock', label: 'Text Clock' }] },
  { title: 'CONTROLS', items: [{ kind: 'switch', label: 'Switch' }, { kind: 'checkbox', label: 'CheckBox' }, { kind: 'radio', label: 'Radio Button' }, { kind: 'spinner', label: 'Spinner' }, { kind: 'listView', label: 'ListView' }, { kind: 'gridView', label: 'GridView' }, { kind: 'recyclerView', label: 'RecyclerView' }, { kind: 'progress', label: 'Progress Bar' }, { kind: 'seekbar', label: 'Seek Bar' }, { kind: 'rating', label: 'Rating Bar' }, { kind: 'datePicker', label: 'Date Picker' }, { kind: 'timePicker', label: 'Time Picker' }, { kind: 'calendar', label: 'Calendar View' }, { kind: 'tabLayout', label: 'Material TabLayout' }] }
]

const initialScreenComponents: ScreenComponent[] = [
  { id: 'welcome-title', kind: 'text', text: 'Hello, world!', hint: '', fontSize: 20, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%', parentId: null },
  { id: 'welcome-subtitle', kind: 'text', text: 'Your app starts here.', hint: '', fontSize: 11, textColor: '#858091', background: 'transparent', align: 'left', width: '100%', parentId: null },
  { id: 'welcome-button', kind: 'button', text: 'Get started', hint: '', fontSize: 10, textColor: '#ffffff', background: '#795bd3', align: 'center', width: '100%', parentId: null }
]

const makeInsets = (value: Partial<ComponentInsets> = {}, fallback = 0): ComponentInsets => ({
  top: Number.isFinite(value.top) ? Math.max(0, Number(value.top)) : fallback,
  right: Number.isFinite(value.right) ? Math.max(0, Number(value.right)) : fallback,
  bottom: Number.isFinite(value.bottom) ? Math.max(0, Number(value.bottom)) : fallback,
  left: Number.isFinite(value.left) ? Math.max(0, Number(value.left)) : fallback
})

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
    spacer: { text: 'Spacer', hint: '', fontSize: 10, textColor: '#74698e', background: 'transparent', align: 'center', width: '100%' },
    checkbox: { text: 'Accept terms', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    radio: { text: 'Option 1', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    progress: { text: 'Progress', hint: '', fontSize: 10, textColor: '#74698e', background: 'transparent', align: 'left', width: '100%' },
    seekbar: { text: 'Seek value', hint: '', fontSize: 10, textColor: '#74698e', background: 'transparent', align: 'left', width: '100%' },
    spinner: { text: 'Choose an item', hint: '', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    datePicker: { text: 'Date', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    timePicker: { text: 'Time', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    calendar: { text: 'Calendar', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    rating: { text: 'Rating', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    autoComplete: { text: '', hint: 'Start typing...', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    webView: { text: 'https://example.com', hint: '', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    videoView: { text: 'Video preview', hint: '', fontSize: 10, textColor: '#29233c', background: '#202020', align: 'center', width: '100%' },
    listView: { text: 'List', hint: '', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    gridView: { text: 'Grid', hint: '', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    recyclerView: { text: 'RecyclerView', hint: '', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    textClock: { text: 'Text Clock', hint: '', fontSize: 18, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' },
    scrollView: { text: 'Scroll View', hint: '', fontSize: 10, textColor: '#74698e', background: '#f0edf8', align: 'center', width: '100%' },
    horizontalScroll: { text: 'Horizontal Scroll', hint: '', fontSize: 10, textColor: '#74698e', background: '#f0edf8', align: 'center', width: '100%' },
    frame: { text: 'Frame Layout', hint: '', fontSize: 10, textColor: '#74698e', background: '#f0edf8', align: 'center', width: '100%' },
    radioGroup: { text: 'Radio Group', hint: '', fontSize: 10, textColor: '#74698e', background: '#f0edf8', align: 'left', width: '100%' },
    materialButton: { text: 'Material Button', hint: '', fontSize: 10, textColor: '#ffffff', background: '#6750a4', align: 'center', width: '100%' },
    materialCard: { text: 'Material Card', hint: '', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    swipeRefresh: { text: 'Swipe to refresh', hint: '', fontSize: 10, textColor: '#29233c', background: '#ffffff', align: 'left', width: '100%' },
    tabLayout: { text: 'Tabs', hint: '', fontSize: 10, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%' }
  }
  const id = kind + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7)
  const layout = ['container', 'row', 'column', 'frame', 'scrollView', 'horizontalScroll', 'radioGroup', 'materialCard', 'swipeRefresh'].includes(kind)
  const largeView = ['image', 'webView', 'videoView', 'recyclerView', 'listView', 'gridView', 'calendar'].includes(kind)
  return { id, androidId: kind + '_' + Date.now().toString(36), kind, ...defaults[kind], width: '100%', height: kind === 'spacer' ? '24dp' : largeView ? '160dp' : 'wrap_content', padding: makeInsets({}, layout ? 10 : 0), margin: makeInsets(), weight: 0, visibility: 'visible', enabled: true, alpha: 1, elevation: 0, cornerRadius: 0, rotation: 0, parentId: null, options: ['Option 1', 'Option 2', 'Option 3'], progress: 50 }
}

interface ProjectScreen {
  id: string
  name: string
  components: ScreenComponent[]
  archivedGraphEvents?: unknown[]
}

interface CustomWidgetDefinition {
  id: string
  name: string
  description: string
  components: ScreenComponent[]
  archivedGraphEvents?: unknown[]
}

interface LobbyProject {
  id: string
  name: string
  packageName: string
  screens: ProjectScreen[]
  variables: Record<string, string>
  customWidgets?: CustomWidgetDefinition[]
  archivedLegacyGraph?: { customEvents?: unknown; customBlocks?: unknown }
  programming?: ProgrammingProjectModel
  updatedAt: string
}

interface WorkspaceSnapshot {
  projects: LobbyProject[]
  activeProjectId: string
  activeScreenId: string
}

const makeId = (prefix: string) => prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)
const safeComponentResourceId = (value: string) => {
  const result = value.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '')
  return /^[a-z]/.test(result) ? result : 'view_' + (result || 'component')
}
const previewDimension = (value: string | undefined, axis: 'width' | 'height') => {
  if (!value || value === 'fit' || value === 'wrap_content') return axis === 'width' ? 'fit-content' : 'auto'
  if (value === 'match_parent') return '100%'
  if (/^\d+(?:\.\d+)?dp$/.test(value)) return value.replace(/dp$/, 'px')
  return value
}

const normalizeComponents = (items: unknown): ScreenComponent[] => {
  if (!Array.isArray(items)) return []
  return items.map((item: any) => ({ ...item, androidId: typeof item.androidId === 'string' && item.androidId.trim() ? item.androidId : String(item.id ?? item.kind ?? 'view').replace(/[^a-zA-Z0-9_]/g, '_'), width: typeof item.width === 'string' ? item.width : '100%', height: typeof item.height === 'string' ? item.height : item.kind === 'image' ? '120dp' : item.kind === 'spacer' ? '24dp' : 'wrap_content', padding: makeInsets(item.padding, ['container', 'row', 'column', 'frame', 'scrollView', 'horizontalScroll', 'radioGroup', 'materialCard', 'swipeRefresh'].includes(item.kind) ? 10 : 0), margin: makeInsets(item.margin), weight: Number.isFinite(item.weight) ? Math.max(0, Number(item.weight)) : 0, visibility: ['visible', 'invisible', 'gone'].includes(item.visibility) ? item.visibility : 'visible', enabled: item.enabled !== false, alpha: Number.isFinite(item.alpha) ? Math.max(0, Math.min(1, Number(item.alpha))) : 1, elevation: Number.isFinite(item.elevation) ? Math.max(0, Number(item.elevation)) : 0, cornerRadius: Number.isFinite(item.cornerRadius) ? Math.max(0, Number(item.cornerRadius)) : 0, rotation: Number.isFinite(item.rotation) ? Number(item.rotation) : 0, parentId: item.parentId ?? null, onClickAction: item.onClickAction ?? 'none', targetScreenId: item.targetScreenId ?? '', clickMessage: item.clickMessage ?? '', options: Array.isArray(item.options) ? item.options : ['Option 1', 'Option 2', 'Option 3'], progress: Number.isFinite(item.progress) ? Math.max(0, Math.min(100, item.progress)) : 50 })) as ScreenComponent[]
}

const makeProject = (name: string, components: ScreenComponent[] = []): LobbyProject => {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'myapp'
  const screenId = makeId('screen')
  return {
    id: makeId('project'),
    name,
    packageName: 'com.example.' + slug,
    updatedAt: new Date().toISOString(),
    screens: [{ id: screenId, name: 'MainActivity', components }],
    variables: {},
    customWidgets: [],
    programming: createDefaultProgrammingModel([{ id: screenId, name: 'MainActivity' }])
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
          .map((project: any) => {
            const normalizedProject = { ...project }
            const archivedLegacyGraph = {
              ...(Array.isArray(project.customEvents) ? { customEvents: project.customEvents } : {}),
              ...(Array.isArray(project.customBlocks) ? { customBlocks: project.customBlocks } : {})
            }
            delete normalizedProject.customEvents
            delete normalizedProject.customBlocks
            const customWidgets = Array.isArray(project.customWidgets)
              ? project.customWidgets.filter((widget: any) => widget && typeof widget.name === 'string' && Array.isArray(widget.components)).map((widget: any) => {
                const normalized = { ...widget }
                if (Array.isArray(normalized.events)) normalized.archivedGraphEvents = normalized.events
                delete normalized.events
                return { ...normalized, id: typeof widget.id === 'string' ? widget.id : makeId('widget'), description: typeof widget.description === 'string' ? widget.description : '', components: normalizeComponents(widget.components) }
              })
              : []
            return {
            ...normalizedProject,
            ...(Object.keys(archivedLegacyGraph).length ? { archivedLegacyGraph: { ...(project.archivedLegacyGraph ?? {}), ...archivedLegacyGraph } } : {}),
            variables: project.variables && typeof project.variables === 'object' && !Array.isArray(project.variables) ? project.variables : {},
            customWidgets,
            programming: normalizeProgrammingModel(project.programming, project.screens.filter((screen: any) => screen && typeof screen.id === 'string').map((screen: any) => ({ id: screen.id, name: screen.name }))),
            screens: project.screens
              .filter((screen: any) => screen && typeof screen.id === 'string' && typeof screen.name === 'string')
              .map((screen: any) => {
                const normalized = { ...screen }
                if (Array.isArray(normalized.events)) normalized.archivedGraphEvents = normalized.events
                delete normalized.events
                return { ...normalized, components: normalizeComponents(screen.components) }
              })
            }
          })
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
  const [selectedDeviceId, setSelectedDeviceId] = useState('pixel-8')
  const deviceStageRef = useRef<HTMLDivElement | null>(null)
  const [deviceStageWidth, setDeviceStageWidth] = useState(0)
  const [previewZoom, setPreviewZoom] = useState(100)
  const [componentSearch, setComponentSearch] = useState('')
  const [importError, setImportError] = useState('')
  const [previewHistory, setPreviewHistory] = useState<string[]>([])
  const [previewNotice, setPreviewNotice] = useState('')
  const [previewComponentText, setPreviewComponentText] = useState<Record<string, string>>({})
  const [previewComponentVisibility, setPreviewComponentVisibility] = useState<Record<string, boolean>>({})
  const [previewComponentEnabled, setPreviewComponentEnabled] = useState<Record<string, boolean>>({})
  const [previewComponentAlpha, setPreviewComponentAlpha] = useState<Record<string, number>>({})
  const [previewComponentHints, setPreviewComponentHints] = useState<Record<string, string>>({})
  const startedPreviewScreens = useRef<Set<string>>(new Set())
  const [selectedGeneratedFile, setSelectedGeneratedFile] = useState('')
  const [sdkReport, setSdkReport] = useState<AndroidSdkReport | null>(null)
  const [sdkBusy, setSdkBusy] = useState(false)
  const [sdkError, setSdkError] = useState('')
  const activeProjectRecord = projects.find((project) => project.id === activeProjectId) ?? projects[0]
  const activeProject = activeProjectRecord?.name ?? 'No project selected'
  const selectedDevice = phoneDisplayPresets.find((device) => device.id === selectedDeviceId) ?? phoneDisplayPresets[0]
  const deviceScale = deviceStageWidth > 0
    ? Math.min(1.25, Math.max(0.35, (deviceStageWidth - 32) / selectedDevice.viewportWidth))
    : 0.53
  const deviceBaseWidth = Math.round(selectedDevice.viewportWidth * deviceScale)
  const deviceBaseHeight = Math.round(selectedDevice.viewportHeight * deviceScale)
  const deviceZoomFactor = previewZoom / 100
  const deviceFrameStyle = { width: deviceBaseWidth, height: deviceBaseHeight, transform: 'scale(' + deviceZoomFactor + ')', transformOrigin: 'top left' }
  const deviceFrameViewportStyle = { width: Math.round(deviceBaseWidth * deviceZoomFactor), height: Math.round(deviceBaseHeight * deviceZoomFactor) }
  const activeScreen = activeProjectRecord?.screens.find((screen) => screen.id === activeScreenId) ?? activeProjectRecord?.screens[0]
  const selectedComponent = components.find((item) => item.id === selectedComponentId) ?? null
  const activeProgramState = activeProjectRecord?.programming?.activities[activeScreen?.id ?? '']
  const typedLogicBlockCount = Object.keys(activeProgramState?.blocks ?? {}).length
  const typedEventCount = activeProgramState?.eventInstances.length ?? 0
  const typedProcedureCount = activeProjectRecord?.programming?.collections.length ?? 0
  const typedComponentCount = activeProgramState?.componentInstances.length ?? 0
  const generatedProjectFiles = useMemo(
    () => activeProjectRecord ? generateAndroidProject(activeProjectRecord) : [],
    [activeProjectRecord]
  )
  const activeGeneratedFile = generatedProjectFiles.find((file) => file.path === selectedGeneratedFile) ?? generatedProjectFiles[0] ?? null

  useEffect(() => {
    if (view !== 'designer') return
    const stage = deviceStageRef.current
    if (!stage) return
    const updateWidth = () => setDeviceStageWidth(stage.clientWidth)
    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [view])

  useEffect(() => {
    let cancelled = false
    restoreAndroidSdkFolder().then((report) => {
      if (!cancelled && report) setSdkReport(report)
    })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (generatedProjectFiles.length === 0) return
    if (!generatedProjectFiles.some((file) => file.path === selectedGeneratedFile)) {
      setSelectedGeneratedFile(generatedProjectFiles[0].path)
    }
  }, [generatedProjectFiles, selectedGeneratedFile])

  useEffect(() => {
    if (view !== 'code' || generatedProjectFiles.length === 0) return
    const rawName = (activeScreen?.name ?? 'Main').replace(/[^A-Za-z0-9_$]/g, '')
    const safeName = /^[A-Za-z_$]/.test(rawName) ? rawName : 'Screen' + rawName
    const activityName = safeName.endsWith('Activity') ? safeName : safeName + 'Activity'
    const preferred = generatedProjectFiles.find((file) => file.path.endsWith('/' + activityName + '.java'))
      ?? generatedProjectFiles.find((file) => file.path.startsWith('app/src/main/java/') && /Activity\\.java$/.test(file.path))
      ?? generatedProjectFiles.find((file) => file.path.startsWith('app/src/main/java/') && file.path.endsWith('.java'))
    if (preferred && preferred.path !== activeGeneratedFile?.path) setSelectedGeneratedFile(preferred.path)
  }, [view, activeProjectId, activeScreenId])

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
      screens: project.screens.map((screen) => screen.id === activeScreenId ? { ...screen, components } : screen)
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

  const updateSelectedInset = (property: 'padding' | 'margin', side: keyof ComponentInsets, value: number) => {
    if (!selectedComponent) return
    const next = makeInsets(selectedComponent[property])
    next[side] = Math.max(0, Math.min(512, Number.isFinite(value) ? value : 0))
    updateSelectedComponent(property === 'padding' ? { padding: next } : { margin: next })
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

  const saveSelectedAsCustomWidget = () => {
    if (!selectedComponent || !activeProjectRecord) return
    const fallbackName = selectedComponent.text?.trim() || selectedComponent.kind
    const enteredName = window.prompt('Name this reusable widget', fallbackName)
    const name = enteredName?.trim()
    if (!name) return
    const subtreeIds = new Set([selectedComponent.id, ...getDescendantIds(selectedComponent.id)])
    const templateComponents = components
      .filter((component) => subtreeIds.has(component.id))
      .map((component) => ({ ...component, parentId: component.id === selectedComponent.id ? null : component.parentId }))
    const definition: CustomWidgetDefinition = {
      id: makeId('widget'),
      name,
      description: selectedComponent.kind.toUpperCase() + ' reusable component tree',
      components: templateComponents
    }
    setProjects((items) => items.map((project) => project.id !== activeProjectId ? project : ({
      ...project,
      customWidgets: [...(project.customWidgets ?? []), definition],
      updatedAt: new Date().toISOString()
    })))
  }

  const addCustomWidget = (definition: CustomWidgetDefinition) => {
    if (!definition.components.length) return
    const parentId = selectedComponent && ['container', 'row', 'column'].includes(selectedComponent.kind) ? selectedComponent.id : null
    const componentIdMap = new Map(definition.components.map((component) => [component.id, makeId('component')]))
    const instancePrefix = 'custom_' + Date.now().toString(36)
    const clones = definition.components.map((component, index) => {
      const id = componentIdMap.get(component.id)!
      const mappedParent = component.parentId ? componentIdMap.get(component.parentId) : null
      return {
        ...component,
        id,
        androidId: instancePrefix + '_' + safeComponentResourceId(component.androidId || component.id) + '_' + (index + 1),
        parentId: mappedParent ?? (component.parentId ? parentId : parentId),
        padding: makeInsets(component.padding),
        margin: makeInsets(component.margin)
      }
    })
    setComponents((items) => [...items, ...clones])
    setSelectedComponentId(clones[0]?.id ?? null)
  }

  const navigatePreviewToScreen = (screenId: string) => {
    const destination = activeProjectRecord?.screens.find((screen) => screen.id === screenId)
    if (!destination || destination.id === activeScreenId) {
      setPreviewNotice(destination ? 'You are already on this screen.' : 'Choose a valid destination screen in the button properties.')
      return
    }
    if (activeScreen) {
      runScreenTrigger(activeScreen, 'onPause')
      runScreenTrigger(activeScreen, 'onStop')
    }
    setPreviewHistory((history) => [...history, activeScreenId])
    setActiveScreenId(destination.id)
    setComponents(destination.components)
    setSelectedComponentId(destination.components[0]?.id ?? null)
    setPreviewComponentText({})
    setPreviewComponentVisibility({})
    setPreviewComponentEnabled({})
    setPreviewComponentAlpha({})
    setPreviewComponentHints({})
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
    if (activeScreen) {
      runScreenTrigger(activeScreen, 'onBackPressed')
      runScreenTrigger(activeScreen, 'onPause')
      runScreenTrigger(activeScreen, 'onStop')
    }
    setPreviewHistory((history) => history.slice(0, -1))
    setActiveScreenId(previousScreen.id)
    setComponents(previousScreen.components)
    setSelectedComponentId(previousScreen.components[0]?.id ?? null)
    setPreviewComponentText({})
    setPreviewComponentVisibility({})
    setPreviewComponentEnabled({})
    setPreviewComponentAlpha({})
    setPreviewComponentHints({})
    setPreviewNotice('Returned to ' + previousScreen.name)
  }

  const runPreviewTypedEvents = (
    screen: ProjectScreen,
    trigger: LogicEventTrigger,
    ownerId: string,
    initialContext: {
      variables?: Record<string, string>
      componentText?: Record<string, string>
      componentVisibility?: Record<string, boolean>
      componentEnabled?: Record<string, boolean>
      componentAlpha?: Record<string, number>
      componentHints?: Record<string, string>
    } = {}
  ) => {
    if (!activeProjectRecord?.programming) return null
    const result = executeProgrammingEvents(
      activeProjectRecord.programming,
      screen.id,
      ownerId,
      trigger,
      screen.components,
      {
        variables: initialContext.variables ?? activeProjectRecord.variables ?? {},
        componentText: initialContext.componentText ?? previewComponentText,
        componentVisibility: initialContext.componentVisibility ?? previewComponentVisibility,
        componentEnabled: initialContext.componentEnabled ?? previewComponentEnabled,
        componentAlpha: initialContext.componentAlpha ?? previewComponentAlpha,
        componentHints: initialContext.componentHints ?? previewComponentHints
      }
    )
    if (result.executedEvents === 0) return result
    setPreviewComponentText(result.componentText)
    setPreviewComponentVisibility(result.componentVisibility)
    setPreviewComponentEnabled(result.componentEnabled)
    setPreviewComponentAlpha(result.componentAlpha)
    setPreviewComponentHints(result.componentHints)
    if (result.variablesChanged) {
      setProjects((items) => items.map((project) => project.id === activeProjectRecord.id
        ? { ...project, variables: result.variables, updatedAt: new Date().toISOString() }
        : project))
    }
    if (result.notice) setPreviewNotice(result.notice)
    return result
  }

  const runScreenTrigger = (screen: ProjectScreen, trigger: LogicEventTrigger) => {
    runPreviewTypedEvents(screen, trigger, screen.id, {
      variables: activeProjectRecord?.variables ?? {},
      componentText: previewComponentText,
      componentVisibility: previewComponentVisibility,
      componentEnabled: previewComponentEnabled,
      componentAlpha: previewComponentAlpha,
      componentHints: previewComponentHints
    })
  }

  useEffect(() => {
    if (view !== 'designer' || !activeScreen || !activeProjectRecord) return
    const visitKey = activeProjectId + ':' + activeScreenId
    const firstVisit = !startedPreviewScreens.current.has(visitKey)
    startedPreviewScreens.current.add(visitKey)
    if (firstVisit) runScreenTrigger(activeScreen, 'onCreate')
    else runScreenTrigger(activeScreen, 'onRestart')
    runScreenTrigger(activeScreen, 'onStart')
    runScreenTrigger(activeScreen, 'onResume')
  }, [view, activeProjectId, activeScreenId])

  const handlePreviewComponentEvent = (component: ScreenComponent, trigger: LogicEventTrigger, value?: string) => {
    let nextText = previewComponentText
    if (value !== undefined) {
      if (component.kind === 'radio' && value === 'true') {
        nextText = { ...previewComponentText }
        components.filter((item) => item.kind === 'radio').forEach((item) => { nextText[item.id] = String(item.id === component.id) })
      } else {
        nextText = { ...previewComponentText, [component.id]: value }
      }
      setPreviewComponentText(nextText)
    }
    const typedTrigger: LogicEventTrigger = component.kind === 'input' && trigger === 'onItemSelected'
      ? 'onTextChanged'
      : component.kind === 'autoComplete' && trigger === 'onProgressChanged'
        ? 'onTextChanged'
        : component.kind === 'spinner' && trigger === 'onTextChanged'
          ? 'onItemSelected'
          : component.kind === 'seekbar' && trigger === 'onTextChanged'
            ? 'onProgressChanged'
            : trigger
    if (activeScreen) runPreviewTypedEvents(activeScreen, typedTrigger, component.id, {
      variables: activeProjectRecord?.variables ?? {},
      componentText: nextText,
      componentVisibility: previewComponentVisibility,
      componentEnabled: previewComponentEnabled,
      componentAlpha: previewComponentAlpha,
      componentHints: previewComponentHints
    })
  }

  const handlePreviewComponentClick = (component: ScreenComponent) => {
    const typedResult = activeScreen
      ? runPreviewTypedEvents(activeScreen, 'onClick', component.id, {
        variables: activeProjectRecord?.variables ?? {},
        componentText: previewComponentText,
        componentVisibility: previewComponentVisibility,
        componentEnabled: previewComponentEnabled,
        componentAlpha: previewComponentAlpha,
        componentHints: previewComponentHints
      })
      : null
    if ((typedResult?.executedEvents ?? 0) > 0) return
    if (component.kind !== 'button' && component.kind !== 'materialButton') return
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
    const isLayout = ['container', 'row', 'column', 'frame', 'scrollView', 'horizontalScroll', 'radioGroup', 'materialCard', 'swipeRefresh'].includes(component.kind)
    const isSelected = selectedComponentId === component.id
    const displayText = previewComponentText[component.id] ?? component.text
    const hidden = previewComponentVisibility[component.id] === false || component.visibility === 'gone'
    const enabled = component.enabled !== false && previewComponentEnabled[component.id] !== false
    const padding = component.padding ?? makeInsets()
    const margin = component.margin ?? makeInsets()
    return (
      <div
        key={component.id}
        className={'screen-element' + (isSelected ? ' is-selected' : '') + (isLayout ? ' accepts-children' : '')}
        style={{ width: previewDimension(component.width, 'width'), height: previewDimension(component.height, 'height'), textAlign: component.align, display: hidden ? 'none' : undefined, visibility: component.visibility === 'invisible' ? 'hidden' : undefined, opacity: previewComponentAlpha[component.id] ?? component.alpha ?? 1, marginTop: margin.top, marginRight: margin.right, marginBottom: margin.bottom, marginLeft: margin.left, paddingTop: padding.top, paddingRight: padding.right, paddingBottom: padding.bottom, paddingLeft: padding.left, borderRadius: component.cornerRadius ? component.cornerRadius + 'px' : undefined, transform: component.rotation ? 'rotate(' + component.rotation + 'deg)' : undefined, boxShadow: component.elevation ? '0 ' + component.elevation / 2 + 'px ' + component.elevation + 'px #0003' : undefined, boxSizing: 'border-box', overflow: component.cornerRadius ? 'hidden' : undefined }}
        onClick={(event) => { event.stopPropagation(); setSelectedComponentId(component.id); if (component.kind !== 'button') handlePreviewComponentClick(component) }}
        onContextMenu={(event) => { event.preventDefault(); handlePreviewComponentEvent(component, 'onLongClick') }}
        onDragOver={isLayout ? (event) => { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'copy' } : undefined}
        onDrop={isLayout ? (event) => handleCanvasDrop(event, component.id) : undefined}
      >
        {component.kind === 'text' && <div className="screen-text" style={{ color: component.textColor, fontSize: component.fontSize, background: component.background }}>{displayText}</div>}
        {component.kind === 'button' && <button disabled={!enabled} className="screen-button-component" style={{ color: component.textColor, background: component.background, fontSize: component.fontSize }} onClick={(event) => { event.stopPropagation(); setSelectedComponentId(component.id); handlePreviewComponentClick(component) }}>{displayText}</button>}
        {component.kind === 'input' && <input disabled={!enabled} className="screen-input-component" placeholder={(previewComponentHints[component.id] ?? component.hint) || 'Enter text...'} value={previewComponentText[component.id] ?? ''} onChange={(event) => handlePreviewComponentEvent(component, 'onItemSelected', event.target.value)} onClick={(event) => { event.stopPropagation(); handlePreviewComponentClick(component) }} style={{ color: component.textColor, background: component.background, fontSize: component.fontSize }} />}
        {component.kind === 'image' && <div className="screen-image-placeholder" style={{ color: component.textColor, background: component.background }}><ImageIcon size={18} /> {component.text}</div>}
        {component.kind === 'container' && <div className="screen-layout-placeholder container-placeholder" style={{ color: component.textColor, background: component.background }}><strong>{component.text || 'Container'}</strong><div className="nested-children">{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop components inside</span>}</div></div>}
        {component.kind === 'row' && <div className="screen-layout-placeholder row-placeholder" style={{ color: component.textColor, background: component.background }}>{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop into row</span>}</div>}
        {component.kind === 'column' && <div className="screen-layout-placeholder column-placeholder" style={{ color: component.textColor, background: component.background }}>{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop into column</span>}</div>}
        {['frame', 'scrollView', 'horizontalScroll', 'radioGroup', 'materialCard'].includes(component.kind) && <div className={'screen-layout-placeholder ' + component.kind + '-placeholder'} style={{ color: component.textColor, background: component.background }}><strong>{component.text}</strong><div className="nested-children">{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop components inside</span>}</div></div>}
        {component.kind === 'swipeRefresh' && <div className="screen-layout-placeholder swipe-refresh-placeholder"><button className="screen-button-component" onClick={(event) => { event.stopPropagation(); handlePreviewComponentEvent(component, 'onRefresh') }}>↻ Simulate refresh</button><div className="nested-children">{children.length ? children.map(renderScreenComponent) : <span className="drop-child-hint">Drop one content layout inside</span>}</div></div>}
        {component.kind === 'materialButton' && <button disabled={!enabled} className="screen-button-component" style={{ color: component.textColor, background: component.background, fontSize: component.fontSize }} onClick={(event) => { event.stopPropagation(); setSelectedComponentId(component.id); handlePreviewComponentClick(component) }}>{displayText}</button>}
        {component.kind === 'datePicker' && <input aria-label="Choose date" type="date" disabled={!enabled} onChange={(event) => handlePreviewComponentEvent(component, 'onDatePickerChanged', event.target.value)} className="screen-input-component" />}
        {component.kind === 'timePicker' && <input aria-label="Choose time" type="time" disabled={!enabled} onChange={(event) => handlePreviewComponentEvent(component, 'onTimeChanged', event.target.value)} className="screen-input-component" />}
        {component.kind === 'calendar' && <input aria-label="Calendar date" type="date" disabled={!enabled} onChange={(event) => handlePreviewComponentEvent(component, 'onDateChanged', event.target.value)} className="screen-input-component" />}
        {component.kind === 'rating' && <div className="screen-control-label"><span>{displayText}</span><input type="range" min="0" max="5" step="0.5" disabled={!enabled} value={Number(previewComponentText[component.id] ?? component.progress ?? 3)} onChange={(event) => handlePreviewComponentEvent(component, 'onRatingChanged', event.target.value)} /><small>{previewComponentText[component.id] ?? component.progress ?? 3} / 5</small></div>}
        {component.kind === 'autoComplete' && <><input className="screen-input-component" list={component.id + '-suggestions'} placeholder={component.hint} value={previewComponentText[component.id] ?? ''} disabled={!enabled} onChange={(event) => handlePreviewComponentEvent(component, 'onProgressChanged', event.target.value)} /><datalist id={component.id + '-suggestions'}>{(component.options ?? []).map((item) => <option key={item} value={item} />)}</datalist></>}
        {component.kind === 'webView' && <div className="screen-image-placeholder">WEBVIEW · {component.text}</div>}
        {component.kind === 'videoView' && <div className="screen-image-placeholder">VIDEO · {component.text}</div>}
        {(component.kind === 'listView' || component.kind === 'gridView' || component.kind === 'recyclerView') && <div className={'screen-control-label ' + component.kind}>{(component.options ?? ['Option 1', 'Option 2', 'Option 3']).map((item, index) => <button key={item + index} disabled={!enabled} onClick={(event) => { event.stopPropagation(); handlePreviewComponentEvent(component, 'onItemClick', item) }}>{item}</button>)}</div>}
        {component.kind === 'textClock' && <div className="screen-text" style={{ color: component.textColor, fontSize: component.fontSize }}>12:00 PM</div>}
        {component.kind === 'tabLayout' && <div className="screen-control-label tab-layout-preview">{(component.options ?? ['Home', 'Profile', 'Settings']).map((item, index) => <button key={item + index} onClick={() => handlePreviewComponentEvent(component, 'onTabSelected', String(index))}>{item}</button>)}</div>}
        {component.kind === 'switch' && <label className="screen-switch" style={{ color: component.textColor, background: component.background }} onClick={(event) => { event.stopPropagation(); handlePreviewComponentClick(component) }}><span>{displayText}</span><input type="checkbox" disabled={!enabled} checked={previewComponentText[component.id] === 'true'} onChange={(event) => handlePreviewComponentEvent(component, 'onCheckedChanged', String(event.target.checked))} /><i /></label>}
        {component.kind === 'checkbox' && <label className="screen-control-label" onClick={(event) => { event.stopPropagation(); handlePreviewComponentClick(component) }}><input type="checkbox" disabled={!enabled} checked={previewComponentText[component.id] === 'true'} onChange={(event) => handlePreviewComponentEvent(component, 'onCheckedChanged', String(event.target.checked))} /> <span style={{ color: component.textColor }}>{displayText}</span></label>}
        {component.kind === 'radio' && <label className="screen-control-label" onClick={(event) => { event.stopPropagation(); handlePreviewComponentClick(component) }}><input type="radio" name="lobby-preview-radio" disabled={!enabled} checked={previewComponentText[component.id] === 'true'} onChange={() => handlePreviewComponentEvent(component, 'onCheckedChanged', 'true')} /> <span style={{ color: component.textColor }}>{displayText}</span></label>}
        {component.kind === 'spinner' && <select disabled={!enabled} className="screen-input-component" value={previewComponentText[component.id] ?? component.options?.[0] ?? ''} onChange={(event) => handlePreviewComponentEvent(component, 'onTextChanged', event.target.value)} onClick={(event) => { event.stopPropagation(); handlePreviewComponentClick(component) }}>{(component.options?.length ? component.options : ['Option 1']).map((option) => <option key={option} value={option}>{option}</option>)}</select>}
        {component.kind === 'progress' && <div className="screen-control-label"><span>{displayText}</span><progress max="100" value={component.progress ?? 50} /></div>}
        {component.kind === 'seekbar' && <div className="screen-control-label"><span>{displayText}</span><input type="range" min="0" max="100" disabled={!enabled} value={Number(previewComponentText[component.id] ?? component.progress ?? 50)} onClick={(event) => { event.stopPropagation(); handlePreviewComponentClick(component) }} onChange={(event) => handlePreviewComponentEvent(component, 'onTextChanged', event.target.value)} /></div>}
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
    const screen: ProjectScreen = { id: makeId('screen'), name: cleanName, components: [] }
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

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1200)
  }

  const exportAndroidProject = () => {
    if (!activeProjectRecord) return
    const projectFiles = generateAndroidProject(activeProjectRecord)
    const zip = createAndroidProjectZip(projectFiles)
    const filename = activeProjectRecord.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-android-project.zip'
    downloadBlob(zip, filename)
  }

  const downloadGeneratedSourceFile = () => {
    if (!activeGeneratedFile) return
    const filename = activeGeneratedFile.path.split('/').pop() || 'generated-file.txt'
    downloadBlob(new Blob([activeGeneratedFile.content], { type: 'text/plain;charset=utf-8' }), filename)
  }

  const downloadSdkSetupScript = () => {
    const script = generatedProjectFiles.find((file) => file.path === 'tools/setup-android-sdk.ps1')
    if (!script) return
    downloadBlob(new Blob([script.content], { type: 'text/plain;charset=utf-8' }), 'setup-android-sdk.ps1')
  }

  const chooseSdkDirectory = async () => {
    setSdkBusy(true)
    setSdkError('')
    try {
      const report = await selectAndroidSdkFolder()
      setSdkReport(report)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setSdkError(error instanceof Error ? error.message : 'Could not inspect that Android SDK folder.')
    } finally {
      setSdkBusy(false)
    }
  }

  const rescanSdkDirectory = async () => {
    setSdkBusy(true)
    setSdkError('')
    try {
      const report = await restoreAndroidSdkFolder()
      if (!report) {
        setSdkReport(null)
        setSdkError('The saved folder permission has expired. Select the SDK folder again.')
      } else {
        setSdkReport(report)
      }
    } catch (error) {
      setSdkError(error instanceof Error ? error.message : 'Could not rescan the Android SDK folder.')
    } finally {
      setSdkBusy(false)
    }
  }

  const forgetSdkDirectory = async () => {
    setSdkBusy(true)
    setSdkError('')
    try {
      await clearSavedAndroidSdk()
      setSdkReport(null)
    } catch (error) {
      setSdkError(error instanceof Error ? error.message : 'Could not clear the saved SDK folder.')
    } finally {
      setSdkBusy(false)
    }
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
      const screenIdMap = new Map<string, string>()
      const importedScreens = source.screens.map((screen: any) => {
        const id = makeId('screen')
        if (typeof screen?.id === 'string') screenIdMap.set(screen.id, id)
        return {
          id,
          name: typeof screen?.name === 'string' ? screen.name : 'MainActivity',
          components: normalizeComponents(screen?.components),
          archivedGraphEvents: Array.isArray(screen?.events) ? screen.events : undefined
        }
      })
      const sourceProgramming = source.programming && typeof source.programming === 'object' ? source.programming : undefined
      const importedActivities: Record<string, any> = {}
      if (sourceProgramming?.activities && typeof sourceProgramming.activities === 'object') {
        for (const [sourceScreenId, activity] of Object.entries(sourceProgramming.activities)) {
          const importedScreenId = screenIdMap.get(sourceScreenId)
          if (!importedScreenId || !activity || typeof activity !== 'object') continue
          const rawActivity = activity as any
          importedActivities[importedScreenId] = {
            ...rawActivity,
            activityId: importedScreenId,
            eventInstances: Array.isArray(rawActivity.eventInstances)
              ? rawActivity.eventInstances.map((instance: any) => ({
                  ...instance,
                  ownerId: screenIdMap.get(instance?.ownerId) ?? instance?.ownerId
                }))
              : []
          }
        }
      }
      const imported: LobbyProject = {
        id: makeId('project'),
        name: source.name,
        packageName: typeof source.packageName === 'string' ? source.packageName : 'com.example.importedapp',
        updatedAt: new Date().toISOString(),
        screens: importedScreens,
        variables: source.variables && typeof source.variables === 'object' && !Array.isArray(source.variables) ? source.variables : {},
        customWidgets: Array.isArray(source.customWidgets) ? source.customWidgets.filter((widget: any) => widget && typeof widget.name === 'string' && Array.isArray(widget.components)).map((widget: any) => ({ id: typeof widget.id === 'string' ? widget.id : makeId('widget'), name: widget.name, description: typeof widget.description === 'string' ? widget.description : '', components: normalizeComponents(widget.components), archivedGraphEvents: Array.isArray(widget.events) ? widget.events : undefined })) : [],
        archivedLegacyGraph: {
          ...(Array.isArray(source.customEvents) ? { customEvents: source.customEvents } : {}),
          ...(Array.isArray(source.customBlocks) ? { customBlocks: source.customBlocks } : {}),
          ...(source.archivedLegacyGraph && typeof source.archivedLegacyGraph === 'object' ? source.archivedLegacyGraph : {})
        },

        programming: normalizeProgrammingModel(
          sourceProgramming ? { ...sourceProgramming, activities: importedActivities } : undefined,
          importedScreens.map((screen: ProjectScreen) => ({ id: screen.id, name: screen.name }))
        )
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
          <button className={view === 'studio' ? 'nav-item active' : 'nav-item'} onClick={() => setView('studio')}><Workflow size={17} /> <span>Logic Builder</span></button>
          <button className={view === 'code' ? 'nav-item active' : 'nav-item'} onClick={() => setView('code')}><Code2 size={17} /> <span>Code Editor</span></button>
          <button className={view === 'sdk' ? 'nav-item active' : 'nav-item'} onClick={() => setView('sdk')}><HardDrive size={17} /> <span>Android SDK</span></button>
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
          <div className="breadcrumbs"><span>LobbyDroid</span><ChevronRight size={14} /><strong>{view === 'overview' ? 'Workspace' : activeProject}</strong>{view !== 'overview' && <><ChevronRight size={14} /><span>{view === 'designer' ? 'UI Designer' : view === 'studio' ? 'Logic Builder' : view === 'code' ? 'Code Editor' : 'Android SDK'}</span></>}</div>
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
            <div className="editor-tabs">{(['designer', 'studio', 'code', 'sdk'] as View[]).map((item) => <button key={item} className={view === item ? 'editor-tab selected' : 'editor-tab'} onClick={() => setView(item)}>{item === 'designer' ? <Smartphone size={15} /> : item === 'studio' ? <Blocks size={15} /> : item === 'code' ? <Braces size={15} /> : <HardDrive size={15} />}{item === 'designer' ? 'Designer' : item === 'studio' ? 'Logic Builder' : item === 'code' ? 'Generated Code' : 'SDK & Build'}</button>)}</div>
            {(view === 'designer' || view === 'studio') && activeProjectRecord && <div className="screen-manager-bar">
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
                {(activeProjectRecord?.customWidgets ?? []).filter((widget) => widget.name.toLowerCase().includes(componentSearch.toLowerCase())).length > 0 && <div className="custom-widget-palette">
                  <div className="component-group">MY WIDGETS <span className="outline-total">{activeProjectRecord?.customWidgets?.length ?? 0}</span></div>
                  {(activeProjectRecord?.customWidgets ?? []).filter((widget) => widget.name.toLowerCase().includes(componentSearch.toLowerCase())).map((widget) => <div className="component-item custom-widget-item" key={widget.id} title={widget.description} onClick={() => addCustomWidget(widget)}><span className="component-glyph">W</span><span>{widget.name}</span><button aria-label={'Add ' + widget.name} onClick={(event) => { event.stopPropagation(); addCustomWidget(widget) }}><Plus size={13} /></button></div>)}
                </div>}
                <div className="outline-section">
                  <div className="component-group">SCREEN OUTLINE <span className="outline-total">{components.length}</span></div>
                  {components.filter((item) => !item.parentId).map((item) => renderOutline(item))}
                  {components.length === 0 && <div className="outline-empty">Your screen is empty.</div>}
                </div>
                <p className="panel-hint">Click a component or drag it onto the phone preview.</p>
              </div>

              <div className="canvas-area">
                <div className="canvas-toolbar"><span>{(activeScreen?.name ?? 'MainActivity').toUpperCase()}.XML</span><div className="canvas-toolbar-controls"><button className="preview-back-button" onClick={goBackInPreview} disabled={previewHistory.length === 0}><ArrowLeft size={12} /> Back</button><label className="preview-zoom-control"><span>ZOOM</span><input type="range" min="50" max="200" step="5" value={previewZoom} aria-label="Preview zoom" onChange={(event) => setPreviewZoom(Number(event.target.value))} /><output>{previewZoom}%</output></label><button className="preview-zoom-reset" onClick={() => setPreviewZoom(100)} disabled={previewZoom === 100}>Fit</button><label className="device-select" aria-label="Phone display">
                    <Smartphone size={13} />
                    <select value={selectedDeviceId} onChange={(event) => setSelectedDeviceId(event.target.value)}>
                      {phoneDisplayPresets.map((device) => <option key={device.id} value={device.id}>{device.name}</option>)}
                    </select>
                    <ChevronDown size={12} />
                  </label></div></div>
                <div className="device-stage" ref={deviceStageRef} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }} onDrop={handleCanvasDrop}>
                  <div className="device-frame-zoom-wrapper" style={deviceFrameViewportStyle}><div className={"device-frame " + selectedDevice.frameStyle} style={deviceFrameStyle}><div className="device-notch" /><div className="device-content">
                    <div className="preview-status"><span>9:41</span><span>●●●</span></div>
                    <div className="preview-appbar">{activeProject} <span>⋮</span></div>
                    {previewNotice && <div className="preview-toast" role="status">{previewNotice}</div>}
                    <div className="screen-content" onClick={() => setSelectedComponentId(null)}>
                      {components.filter((item) => !item.parentId).length === 0 && <div className="canvas-empty">Drag components here<br /><span>or choose one from the left panel</span></div>}
                      {components.filter((item) => !item.parentId).map((component) => renderScreenComponent(component))}
                    </div>
                  </div></div></div>
                </div>
                <div className="canvas-footer"><span><span className="status-dot" /> Saved in this browser</span><span>{activeScreen?.name ?? 'MainActivity'} · {components.length} components · {selectedDevice.display} · {selectedDevice.viewportWidth} × {selectedDevice.viewportHeight} dp · {selectedDevice.resolution}</span></div>
              </div>

              <div className="inspector-panel">
                <div className="panel-title">PROPERTIES <span className="panel-count">{selectedComponent ? selectedComponent.kind.toUpperCase() : 'NONE'}</span></div>
                {selectedComponent ? <div className="properties-form">
                  <div className="selected-component-heading"><div className="selected-component-icon"><Settings2 size={16} /></div><div><strong>{selectedComponent.kind[0].toUpperCase() + selectedComponent.kind.slice(1)}</strong><span>Selected component</span></div><button className="widget-save-button" onClick={saveSelectedAsCustomWidget} title="Save this component and its children as a reusable widget"><Plus size={12} /> Save widget</button></div>
                  {(['text', 'button', 'materialButton', 'image', 'container', 'frame', 'scrollView', 'horizontalScroll', 'radioGroup', 'materialCard', 'swipeRefresh', 'switch', 'checkbox', 'radio', 'progress', 'seekbar', 'spinner', 'webView', 'videoView', 'listView', 'gridView', 'recyclerView', 'textClock', 'tabLayout', 'datePicker', 'timePicker', 'calendar', 'rating'].includes(selectedComponent.kind)) && <label className="property-field"><span>TEXT / LABEL</span><input value={selectedComponent.text} onChange={(event) => updateSelectedComponent({ text: event.target.value })} /></label>}
                  {selectedComponent.kind === 'input' && <label className="property-field"><span>PLACEHOLDER</span><input value={selectedComponent.hint} onChange={(event) => updateSelectedComponent({ hint: event.target.value })} /></label>}
                  {['spinner', 'autoComplete', 'listView', 'gridView', 'recyclerView', 'tabLayout'].includes(selectedComponent.kind) && <label className="property-field"><span>OPTIONS · ONE PER LINE</span><textarea rows={4} value={(selectedComponent.options ?? []).join('\n')} onChange={(event) => updateSelectedComponent({ options: event.target.value.split('\n').map((item) => item.trim()).filter(Boolean) })} /></label>}
                  {['progress', 'seekbar', 'rating'].includes(selectedComponent.kind) && <label className="property-field"><span>PROGRESS · {selectedComponent.progress ?? 50}%</span><input type="range" min="0" max="100" value={selectedComponent.progress ?? 50} onChange={(event) => updateSelectedComponent({ progress: Number(event.target.value) })} /></label>}
                  {selectedComponent.kind === 'seekbar' && <label className="property-field"><span>INITIAL VALUE · {selectedComponent.progress ?? 50}</span><input type="range" min="0" max="100" value={selectedComponent.progress ?? 50} onChange={(event) => updateSelectedComponent({ progress: Number(event.target.value) })} /></label>}
                  {(selectedComponent.kind === 'button' || selectedComponent.kind === 'materialButton') && <div className="event-properties-section">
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
                  <div className="property-section-label">IDENTITY & LAYOUT</div>
                  <label className="property-field"><span>ANDROID VIEW ID</span><input value={selectedComponent.androidId ?? selectedComponent.id} onChange={(event) => updateSelectedComponent({ androidId: safeComponentResourceId(event.target.value) })} placeholder="button_submit" /></label>
                  <label className="property-field"><span>WIDTH</span><input value={selectedComponent.width} onChange={(event) => updateSelectedComponent({ width: event.target.value.trim() || 'wrap_content' })} placeholder="match_parent, wrap_content, 120dp" /><small className="property-help">Use match_parent, wrap_content, or a dimension such as 120dp.</small></label>
                  <label className="property-field"><span>HEIGHT</span><input value={selectedComponent.height ?? 'wrap_content'} onChange={(event) => updateSelectedComponent({ height: event.target.value.trim() || 'wrap_content' })} placeholder="wrap_content or 48dp" /></label>
                  <label className="property-field"><span>PARENT LAYOUT</span><select value={selectedComponent.parentId ?? ''} onChange={(event) => updateSelectedComponent({ parentId: event.target.value || null })}><option value="">Screen root</option>{allowedParentComponents.map((parent) => <option key={parent.id} value={parent.id}>{parent.kind.toUpperCase()} · {parent.text || parent.id.slice(0, 12)}</option>)}</select></label>
                  <div className="property-insets"><div className="property-insets-title">MARGIN · DP</div><div className="property-insets-grid">{(['top', 'right', 'bottom', 'left'] as const).map((side) => <label key={'margin-' + side}><span>{side.toUpperCase()}</span><input type="number" min="0" max="512" value={selectedComponent.margin?.[side] ?? 0} onChange={(event) => updateSelectedInset('margin', side, Number(event.target.value))} /></label>)}</div></div>
                  <div className="property-insets"><div className="property-insets-title">PADDING · DP</div><div className="property-insets-grid">{(['top', 'right', 'bottom', 'left'] as const).map((side) => <label key={'padding-' + side}><span>{side.toUpperCase()}</span><input type="number" min="0" max="512" value={selectedComponent.padding?.[side] ?? 0} onChange={(event) => updateSelectedInset('padding', side, Number(event.target.value))} /></label>)}</div></div>
                  <label className="property-field"><span>LAYOUT WEIGHT</span><input type="number" min="0" max="100" step="0.1" value={selectedComponent.weight ?? 0} onChange={(event) => updateSelectedComponent({ weight: Math.max(0, Number(event.target.value) || 0) })} /></label>
                  <label className="property-field"><span>VISIBILITY</span><select value={selectedComponent.visibility ?? 'visible'} onChange={(event) => updateSelectedComponent({ visibility: event.target.value as ScreenComponent['visibility'] })}><option value="visible">Visible</option><option value="invisible">Invisible</option><option value="gone">Gone</option></select></label>
                  <label className="property-toggle"><input type="checkbox" checked={selectedComponent.enabled !== false} onChange={(event) => updateSelectedComponent({ enabled: event.target.checked })} /><span>Enabled</span></label>
                  <label className="property-field"><span>ALPHA · {(selectedComponent.alpha ?? 1).toFixed(2)}</span><input type="range" min="0" max="1" step="0.05" value={selectedComponent.alpha ?? 1} onChange={(event) => updateSelectedComponent({ alpha: Number(event.target.value) })} /></label>
                  <label className="property-field"><span>ELEVATION · {selectedComponent.elevation ?? 0} DP</span><input type="number" min="0" max="48" value={selectedComponent.elevation ?? 0} onChange={(event) => updateSelectedComponent({ elevation: Math.max(0, Number(event.target.value) || 0) })} /></label>
                  <label className="property-field"><span>CORNER RADIUS · {selectedComponent.cornerRadius ?? 0} DP</span><input type="number" min="0" max="100" value={selectedComponent.cornerRadius ?? 0} onChange={(event) => updateSelectedComponent({ cornerRadius: Math.max(0, Number(event.target.value) || 0) })} /></label>
                  <label className="property-field"><span>ROTATION · {selectedComponent.rotation ?? 0}°</span><input type="number" min="-360" max="360" value={selectedComponent.rotation ?? 0} onChange={(event) => updateSelectedComponent({ rotation: Number(event.target.value) || 0 })} /></label>
                  {(['text', 'button', 'materialButton', 'input', 'autoComplete', 'textClock'].includes(selectedComponent.kind)) && <>
                    <label className="property-field"><span>FONT SIZE · {selectedComponent.fontSize}px</span><input type="range" min="8" max="32" value={selectedComponent.fontSize} onChange={(event) => updateSelectedComponent({ fontSize: Number(event.target.value) })} /></label>
                    <label className="property-field"><span>TEXT COLOR</span><div className="color-control"><input type="color" value={selectedComponent.textColor} onChange={(event) => updateSelectedComponent({ textColor: event.target.value })} /><code>{selectedComponent.textColor}</code></div></label>
                  </>}
                  <label className="property-field"><span>BACKGROUND</span><div className="color-control"><input type="color" value={selectedComponent.background === 'transparent' ? '#ffffff' : selectedComponent.background} onChange={(event) => updateSelectedComponent({ background: event.target.value })} /><code>{selectedComponent.background}</code><button onClick={() => updateSelectedComponent({ background: 'transparent' })}>Clear</button></div></label>
                  <label className="property-field"><span>ALIGNMENT</span><select value={selectedComponent.align} onChange={(event) => updateSelectedComponent({ align: event.target.value as ScreenComponent['align'] })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label>
                  <div className="property-actions"><button onClick={() => moveSelectedComponent(-1)} title="Move up"><ArrowUp size={14} /></button><button onClick={() => moveSelectedComponent(1)} title="Move down"><ArrowDown size={14} /></button><button onClick={duplicateSelectedComponent}><Copy size={14} /> Duplicate</button><button className="delete-component" onClick={deleteSelectedComponent}><Trash2 size={14} /> Delete</button></div>
                </div> : <div className="empty-inspector"><div className="empty-inspector-icon"><Settings2 size={19} /></div><strong>Select a component</strong><p>Choose an element on the phone preview to edit its properties.</p></div>}
              </div>
            </div>}
            {view === 'studio' && activeProjectRecord && activeScreen && <ProgramStudio
              model={activeProjectRecord.programming ?? normalizeProgrammingModel(undefined, activeProjectRecord.screens.map((screen) => ({ id: screen.id, name: screen.name })))}
              activityId={activeScreen.id}
              activityName={activeScreen.name}
              screenComponents={components.map((item) => ({ id: item.id, androidId: item.androidId, kind: item.kind, text: item.text }))}
              onChange={(programming) => setProjects((items) => items.map((project) => project.id !== activeProjectId ? project : ({ ...project, programming, updatedAt: new Date().toISOString() })))}
              onOpenGeneratedCode={() => setView('code')}
            />}
            {view === 'sdk' && <div className="sdk-workspace">
              <div className="sdk-heading"><div><div className="eyebrow"><span className="status-dot" /> ANDROID TOOLCHAIN</div><h2>SDK & Build Setup</h2><p>Connect an existing Android SDK or install the required tools for generated projects.</p></div><div className="sdk-requirement"><strong>JDK 17+</strong><span>AGP 8.13.2 · Gradle 8.13 · API 36</span></div></div>
              <div className="sdk-status-card">
                <div className="sdk-status-top"><div className="sdk-status-icon"><HardDrive size={20} /></div><div><span>ANDROID SDK LOCATION</span><strong>{sdkReport?.directoryName ?? 'No SDK folder selected'}</strong><small>{sdkReport ? 'Folder access granted for inspection' : 'Choose the root Android SDK directory on this computer.'}</small></div><span className={sdkReport?.readyForLobbyDroid ? 'sdk-state ready' : 'sdk-state missing'}>{sdkReport?.readyForLobbyDroid ? 'READY' : 'NOT CONFIGURED'}</span></div>
                <div className="sdk-status-actions"><button className="primary-button" onClick={chooseSdkDirectory} disabled={sdkBusy}><FolderOpen size={15} /> {sdkBusy ? 'Checking folder…' : sdkReport ? 'Change SDK folder' : 'Select SDK folder'}</button>{sdkReport && <button className="secondary-button" onClick={rescanSdkDirectory} disabled={sdkBusy}><RefreshCw size={13} /> Rescan</button>}{sdkReport && <button className="secondary-button" onClick={forgetSdkDirectory} disabled={sdkBusy}>Forget selection</button>}<button className="secondary-button" onClick={downloadSdkSetupScript}><Download size={14} /> Download setup script</button></div>
                {sdkError && <div className="sdk-error"><AlertCircle size={13} /> {sdkError}</div>}
              </div>
              {sdkReport && <div className="sdk-package-grid">
                <div className="sdk-package"><span className={sdkReport.hasPlatformTools ? 'sdk-check installed' : 'sdk-check'}>{sdkReport.hasPlatformTools ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}</span><div><strong>Platform Tools</strong><small>{sdkReport.hasPlatformTools ? 'adb found' : 'platform-tools / adb.exe missing'}</small></div></div>
                <div className="sdk-package"><span className={sdkReport.installedPlatforms.includes('android-36') ? 'sdk-check installed' : 'sdk-check'}>{sdkReport.installedPlatforms.includes('android-36') ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}</span><div><strong>Android Platform 36</strong><small>{sdkReport.installedPlatforms.includes('android-36') ? 'Installed' : 'platforms;android-36 missing'}</small></div></div>
                <div className="sdk-package"><span className={sdkReport.installedBuildTools.length ? 'sdk-check installed' : 'sdk-check'}>{sdkReport.installedBuildTools.length ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}</span><div><strong>Build Tools</strong><small>{sdkReport.installedBuildTools.length ? sdkReport.installedBuildTools.join(', ') : 'No build-tools versions found'}</small></div></div>
                <div className="sdk-package"><span className={sdkReport.hasCommandLineTools ? 'sdk-check installed' : 'sdk-check'}>{sdkReport.hasCommandLineTools ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}</span><div><strong>Command-line Tools</strong><small>{sdkReport.hasCommandLineTools ? 'sdkmanager found' : 'cmdline-tools/latest missing'}</small></div></div>
              </div>}
              {!sdkReport && <div className="sdk-package-grid">
                <div className="sdk-package"><span className="sdk-check"><HardDrive size={15} /></span><div><strong>Android SDK Platform 36</strong><small>Android 16 compile and target platform</small></div></div>
                <div className="sdk-package"><span className="sdk-check"><Terminal size={15} /></span><div><strong>Platform Tools</strong><small>Includes adb for device communication</small></div></div>
                <div className="sdk-package"><span className="sdk-check"><Package size={15} /></span><div><strong>Build Tools 35.0.0</strong><small>Required by the generated Android Gradle project</small></div></div>
                <div className="sdk-package"><span className="sdk-check"><Code2 size={15} /></span><div><strong>JDK 17 or newer</strong><small>Required by the generated Gradle toolchain</small></div></div>
              </div>}
              <div className="sdk-install-card"><div className="sdk-section-heading"><div><h3>Don't have the Android SDK?</h3><p>Use Google's Android CLI, install the Android command-line tools, or install Android Studio which includes the SDK Manager.</p></div><span className="sdk-official-tag">OFFICIAL ANDROID TOOLS</span></div>
                <div className="sdk-install-options">
                  <a className="sdk-install-option" href="https://developer.android.com/studio#command-line-tools-only" target="_blank" rel="noreferrer"><div className="sdk-install-icon"><Download size={17} /></div><div><strong>Download command-line tools</strong><small>Windows · official Android developer download page</small></div><ExternalLink size={14} /></a>
                  <a className="sdk-install-option" href="https://developer.android.com/studio" target="_blank" rel="noreferrer"><div className="sdk-install-icon"><Smartphone size={17} /></div><div><strong>Download Android Studio</strong><small>Includes Android SDK Manager and bundled Java runtime</small></div><ExternalLink size={14} /></a>
                  <a className="sdk-install-option" href="https://developer.android.com/cli" target="_blank" rel="noreferrer"><div className="sdk-install-icon"><Terminal size={17} /></div><div><strong>Install Android CLI</strong><small>Google's current command-line tool for SDK packages and builds</small></div><ExternalLink size={14} /></a>
                </div>
                <div className="sdk-install-note"><AlertCircle size={14} /><p>The browser can inspect a folder you choose, but it cannot silently install SDK packages or run Gradle on your computer. The setup script downloads and installs the selected packages when you run it locally in PowerShell.</p></div>
              </div>
              <div className="sdk-command-card"><div className="sdk-section-heading"><div><h3>Install from a generated Android project</h3><p>After exporting your project ZIP, extract it and run these commands in its folder.</p></div></div><pre><code>{'Set-ExecutionPolicy -Scope Process Bypass\n.\\tools\\setup-android-sdk.ps1\n.\\gradlew.bat assembleDebug'}</code></pre></div>
            </div>}
            {view === 'code' && <div className="generated-code-workspace">
              <div className="generated-code-toolbar"><div><div className="eyebrow"><span className="status-dot" /> ANDROID SOURCE GENERATOR</div><h2>Generated Android project</h2><p>{generatedProjectFiles.length} files · Java source · XML layouts · Gradle build configuration</p><div className="generated-program-status"><strong>Typed Logic compiler</strong><span>{typedLogicBlockCount} block instances · {typedEventCount} attached events · {typedProcedureCount} project procedures · {typedComponentCount} component instances</span><button onClick={() => setView('studio')}>Open Logic Builder <ChevronRight size={12}/></button></div></div><div className="generated-code-actions"><button className="secondary-button" onClick={downloadGeneratedSourceFile} disabled={!activeGeneratedFile}><Download size={14} /> Download file</button><button className="primary-button" onClick={exportAndroidProject}><Download size={15} /> Export Android ZIP</button></div></div>
              <div className="generated-code-layout">
                <aside className="generated-file-tree"><div className="generated-file-tree-heading"><span>GENERATED FILES</span><small>{generatedProjectFiles.length}</small></div>
                  {generatedProjectFiles.map((file) => <button key={file.path} className={activeGeneratedFile?.path === file.path ? 'generated-file active' : 'generated-file'} onClick={() => setSelectedGeneratedFile(file.path)}><FileCode2 size={13} /><span>{file.path}</span></button>)}
                </aside>
                <main className="generated-code-content"><div className="generated-code-filebar"><span><FileCode2 size={14} /> {activeGeneratedFile?.path ?? 'No file selected'}</span><small>GENERATED PREVIEW</small></div><pre><code>{activeGeneratedFile?.content ?? 'Select a generated file to preview.'}</code></pre></main>
              </div>
              <div className="generated-code-note"><AlertCircle size={14} /><span>This is real Android project source, not a compiled APK. Export the ZIP, configure your Android SDK, then build it with Gradle or open it in Android Studio.</span><button onClick={() => setView('sdk')}>Configure SDK <ChevronRight size={13} /></button></div>
            </div>}
          </section>
        )}
      </main>

      {showNewProject && <div className="modal-backdrop" onClick={() => setShowNewProject(false)}><div className="new-project-modal" onClick={(event) => event.stopPropagation()}><div className="modal-icon"><Plus size={20} /></div><h2>Create a project</h2><p>Give your next Android app a name to get started.</p><label htmlFor="project-name">PROJECT NAME</label><input id="project-name" autoFocus value={projectName} onChange={(event) => setProjectName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && createProject()} />{importError && <p className="modal-error">{importError}</p>}<div className="modal-actions"><button className="secondary-button" onClick={() => setShowNewProject(false)}>Cancel</button><button className="primary-button" onClick={createProject} disabled={!projectName.trim()}>Create project <ChevronRight size={15} /></button></div></div></div>}
      {showNewScreen && <div className="modal-backdrop" onClick={() => setShowNewScreen(false)}><div className="new-project-modal" onClick={(event) => event.stopPropagation()}><div className="modal-icon"><FilePlus2 size={20} /></div><h2>Add a screen</h2><p>Create another screen in {activeProject}.</p><label htmlFor="screen-name">SCREEN NAME</label><input id="screen-name" autoFocus value={screenName} onChange={(event) => setScreenName(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && createScreen()} />{importError && <p className="modal-error">{importError}</p>}<div className="modal-actions"><button className="secondary-button" onClick={() => setShowNewScreen(false)}>Cancel</button><button className="primary-button" onClick={createScreen} disabled={!screenName.trim()}>Create screen <ChevronRight size={15} /></button></div></div></div>}
    </div>
  )
}

export default App
