export const makeId = (prefix: string) => prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)

export const safeComponentResourceId = (value: string) => {
  const result = value.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '')
  return /^[a-z]/.test(result) ? result : 'view_' + (result || 'component')
}
