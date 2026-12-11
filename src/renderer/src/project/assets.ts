import type { ProjectAsset } from './model'
import { makeId } from './ids'

export const MAX_ASSET_BYTES = 8 * 1024 * 1024
export const SUPPORTED_ASSET_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export type SupportedAssetMimeType = typeof SUPPORTED_ASSET_MIME_TYPES[number]

const safeResourceName = (value: string): string => {
  const result = value.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '')
  return /^[a-z]/.test(result) ? result : 'asset_' + (result || 'image')
}

const dataUrlPattern = /^data:([^;,]+);base64,(.+)$/i

export const assetMimeTypeFromDataUrl = (dataUrl: string): string => {
  const match = dataUrl.match(dataUrlPattern)
  return match ? match[1].toLowerCase() : ''
}

export const isSupportedAssetDataUrl = (dataUrl: string): boolean =>
  SUPPORTED_ASSET_MIME_TYPES.includes(assetMimeTypeFromDataUrl(dataUrl) as SupportedAssetMimeType)

export const assetFileExtension = (mimeType: string): string => {
  if (mimeType === 'image/jpeg') return 'jpg'
  if (mimeType === 'image/webp') return 'webp'
  return 'png'
}

export const assetResourceName = (asset: Pick<ProjectAsset, 'id'>): string => 'asset_' + safeResourceName(asset.id)

export const decodeAssetDataUrl = (dataUrl: string): Uint8Array | null => {
  const match = dataUrl.match(dataUrlPattern)
  if (!match) return null
  try {
    const binary = atob(match[2])
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
    return bytes
  } catch {
    return null
  }
}

export const normalizeAsset = (value: unknown): ProjectAsset | null => {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const dataUrl = typeof raw.dataUrl === 'string' ? raw.dataUrl : ''
  const mimeType = assetMimeTypeFromDataUrl(dataUrl)
  if (!mimeType || !SUPPORTED_ASSET_MIME_TYPES.includes(mimeType as SupportedAssetMimeType)) return null
  const id = typeof raw.id === 'string' && raw.id ? raw.id : makeId('asset')
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Image'
  const declaredSize = Number(raw.size)
  const estimatedSize = Math.floor((dataUrl.match(/.*/)?.[0].length ?? 0) * 0.75)
  const size = Number.isFinite(declaredSize) && declaredSize > 0 ? declaredSize : estimatedSize
  return {
    id,
    name,
    mimeType: mimeType as SupportedAssetMimeType,
    dataUrl,
    size,
    width: Number.isFinite(Number(raw.width)) ? Number(raw.width) : undefined,
    height: Number.isFinite(Number(raw.height)) ? Number(raw.height) : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
  }
}

export const normalizeAssets = (items: unknown): ProjectAsset[] => {
  if (!Array.isArray(items)) return []
  const used = new Set<string>()
  const assets: ProjectAsset[] = []
  for (const item of items) {
    const asset = normalizeAsset(item)
    if (!asset) continue
    let id = asset.id
    while (used.has(id)) id = makeId('asset')
    used.add(id)
    assets.push({ ...asset, id })
  }
  return assets
}

export const formatAssetBytes = (bytes: number | undefined): string => {
  if (!Number.isFinite(bytes) || !bytes) return '—'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
