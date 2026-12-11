import { componentTriggers } from '../logic/eventRuntime'
import { isComponentKind, makeInsets, type ScreenComponent } from './model'
import { makeId } from './ids'
import { normalizeAssets } from './assets'
import type { CustomEventDefinition } from './model'

const layoutKinds = new Set<ScreenComponent['kind']>(['container', 'row', 'column', 'frame', 'scrollView', 'horizontalScroll', 'radioGroup', 'materialCard', 'swipeRefresh'])
const visibilityValues = new Set<ScreenComponent['visibility']>(['visible', 'invisible', 'gone'])
const alignValues = new Set<ScreenComponent['align']>(['left', 'center', 'right'])
const clickActionValues = new Set<NonNullable<ScreenComponent['onClickAction']>>(['none', 'navigate', 'message'])

export const normalizeComponents = (items: unknown): ScreenComponent[] => {
  if (!Array.isArray(items)) return []
  const usedIds = new Set<string>()
  return items.map((item: unknown): ScreenComponent => {
    const raw = item && typeof item === 'object' ? item as Record<string, any> : {}
    const kind = isComponentKind(raw.kind) ? raw.kind : 'text'
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : makeId('component')
    while (usedIds.has(id)) id = makeId('component')
    usedIds.add(id)
    const androidId = typeof raw.androidId === 'string' && raw.androidId.trim()
      ? raw.androidId
      : String(id).replace(/[^a-zA-Z0-9_]/g, '_')
    const width = typeof raw.width === 'string' && raw.width.trim() ? raw.width : '100%'
    const height = typeof raw.height === 'string' && raw.height.trim()
      ? raw.height
      : kind === 'image' ? '120dp' : kind === 'spacer' ? '24dp' : 'wrap_content'
    return {
      ...raw,
      id,
      androidId,
      kind,
      text: typeof raw.text === 'string' ? raw.text : '',
      hint: typeof raw.hint === 'string' ? raw.hint : '',
      fontSize: Number.isFinite(Number(raw.fontSize)) ? Number(raw.fontSize) : 14,
      textColor: typeof raw.textColor === 'string' ? raw.textColor : '#29233c',
      background: typeof raw.background === 'string' ? raw.background : 'transparent',
      align: alignValues.has(raw.align) ? raw.align : 'left',
      width,
      height,
      padding: makeInsets(raw.padding, layoutKinds.has(kind) ? 10 : 0),
      margin: makeInsets(raw.margin),
      weight: Number.isFinite(Number(raw.weight)) ? Math.max(0, Number(raw.weight)) : 0,
      visibility: visibilityValues.has(raw.visibility) ? raw.visibility : 'visible',
      enabled: raw.enabled !== false,
      alpha: Number.isFinite(Number(raw.alpha)) ? Math.max(0, Math.min(1, Number(raw.alpha))) : 1,
      elevation: Number.isFinite(Number(raw.elevation)) ? Math.max(0, Number(raw.elevation)) : 0,
      cornerRadius: Number.isFinite(Number(raw.cornerRadius)) ? Math.max(0, Number(raw.cornerRadius)) : 0,
      rotation: Number.isFinite(Number(raw.rotation)) ? Number(raw.rotation) : 0,
      parentId: typeof raw.parentId === 'string' && raw.parentId ? raw.parentId : null,
      onClickAction: clickActionValues.has(raw.onClickAction) ? raw.onClickAction : 'none',
      targetScreenId: typeof raw.targetScreenId === 'string' ? raw.targetScreenId : '',
      clickMessage: typeof raw.clickMessage === 'string' ? raw.clickMessage : '',
      options: Array.isArray(raw.options) ? raw.options.filter((option: unknown): option is string => typeof option === 'string') : ['Option 1', 'Option 2', 'Option 3'],
      progress: Number.isFinite(Number(raw.progress)) ? Math.max(0, Math.min(100, Number(raw.progress))) : 50,
      assetId: typeof raw.assetId === 'string' && raw.assetId ? raw.assetId : undefined
    }
  })
}

export const normalizeCustomEvents = (items: unknown): CustomEventDefinition[] => Array.isArray(items)
  ? items.filter((item: any) => item && typeof item.id === 'string' && typeof item.name === 'string' && componentTriggers.includes(item.baseTrigger))
      .map((item: any) => ({ id: item.id, name: item.name, description: typeof item.description === 'string' ? item.description : '', baseTrigger: item.baseTrigger }))
  : []

export { normalizeAssets }

export const normalizeVariables = (value: unknown): Record<string, string> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const variables: Record<string, string> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (key) variables[key] = String(entry)
  }
  return variables
}
