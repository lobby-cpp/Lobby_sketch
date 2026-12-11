import type { LogicEventTrigger, ScreenEvent } from '../logic/eventRuntime'
import type { ProgrammingProjectModel } from '../logic/programmingModel'
import { createDefaultProgrammingModel } from '../logic/programmingModel'
import type { CustomLogicBlockDefinition } from './customBlocks'
import { makeId } from './ids'

export type ComponentKind = 'text' | 'button' | 'input' | 'image' | 'container' | 'row' | 'column' | 'switch' | 'spacer' | 'checkbox' | 'radio' | 'progress' | 'seekbar' | 'spinner' | 'datePicker' | 'timePicker' | 'calendar' | 'rating' | 'autoComplete' | 'webView' | 'videoView' | 'listView' | 'gridView' | 'recyclerView' | 'textClock' | 'scrollView' | 'horizontalScroll' | 'frame' | 'radioGroup' | 'materialButton' | 'materialCard' | 'swipeRefresh' | 'tabLayout'

export const componentKinds: ComponentKind[] = [
  'container', 'row', 'column', 'frame', 'scrollView', 'horizontalScroll', 'radioGroup', 'materialCard', 'swipeRefresh', 'spacer',
  'text', 'button', 'materialButton', 'input', 'autoComplete', 'image', 'webView', 'videoView', 'textClock',
  'switch', 'checkbox', 'radio', 'spinner', 'listView', 'gridView', 'recyclerView', 'progress', 'seekbar', 'rating',
  'datePicker', 'timePicker', 'calendar', 'tabLayout'
]

export const isComponentKind = (value: unknown): value is ComponentKind => typeof value === 'string' && componentKinds.includes(value as ComponentKind)

export interface ComponentInsets { top: number; right: number; bottom: number; left: number }

export interface ScreenComponent {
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
  assetId?: string
}

export interface ProjectScreen {
  id: string
  name: string
  components: ScreenComponent[]
  events: ScreenEvent[]
}

export interface CustomWidgetDefinition {
  id: string
  name: string
  description: string
  components: ScreenComponent[]
  events: ScreenEvent[]
}

export interface CustomEventDefinition {
  id: string
  name: string
  description: string
  baseTrigger: LogicEventTrigger
}

export interface ProjectAsset {
  id: string
  name: string
  mimeType: string
  dataUrl: string
  size: number
  width?: number
  height?: number
  createdAt: string
}

export interface LobbyProject {
  id: string
  name: string
  packageName: string
  screens: ProjectScreen[]
  variables: Record<string, string>
  customWidgets?: CustomWidgetDefinition[]
  customEvents?: CustomEventDefinition[]
  customBlocks?: CustomLogicBlockDefinition[]
  assets?: ProjectAsset[]
  programming?: ProgrammingProjectModel
  updatedAt: string
}

export interface WorkspaceSnapshot {
  projects: LobbyProject[]
  activeProjectId: string
  activeScreenId: string
}

export const initialScreenComponents: ScreenComponent[] = [
  { id: 'welcome-title', kind: 'text', text: 'Hello, world!', hint: '', fontSize: 20, textColor: '#29233c', background: 'transparent', align: 'left', width: '100%', parentId: null },
  { id: 'welcome-subtitle', kind: 'text', text: 'Your app starts here.', hint: '', fontSize: 11, textColor: '#858091', background: 'transparent', align: 'left', width: '100%', parentId: null },
  { id: 'welcome-button', kind: 'button', text: 'Get started', hint: '', fontSize: 10, textColor: '#ffffff', background: '#795bd3', align: 'center', width: '100%', parentId: null }
]

export const makeInsets = (value: Partial<ComponentInsets> = {}, fallback = 0): ComponentInsets => ({
  top: Number.isFinite(value.top) ? Math.max(0, Number(value.top)) : fallback,
  right: Number.isFinite(value.right) ? Math.max(0, Number(value.right)) : fallback,
  bottom: Number.isFinite(value.bottom) ? Math.max(0, Number(value.bottom)) : fallback,
  left: Number.isFinite(value.left) ? Math.max(0, Number(value.left)) : fallback
})

export const makeComponent = (kind: ComponentKind): ScreenComponent => {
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

export const makeProject = (name: string, components: ScreenComponent[] = []): LobbyProject => {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'myapp'
  const screenId = makeId('screen')
  return {
    id: makeId('project'),
    name,
    packageName: 'com.example.' + slug,
    updatedAt: new Date().toISOString(),
    screens: [{ id: screenId, name: 'MainActivity', components, events: [] }],
    variables: {},
    customWidgets: [],
    customEvents: [],
    customBlocks: [],
    assets: [],
    programming: createDefaultProgrammingModel([{ id: screenId, name: 'MainActivity' }])
  }
}
