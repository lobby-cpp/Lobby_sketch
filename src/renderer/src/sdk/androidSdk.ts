export interface AndroidSdkReport {
  directoryName: string
  hasPlatformTools: boolean
  installedPlatforms: string[]
  installedBuildTools: string[]
  hasCommandLineTools: boolean
  readyForLobbyDroid: boolean
  checkedAt: string
}

interface StoredFileHandle {
  kind: 'file'
  getFile(): Promise<Blob>
}

interface StoredDirectoryHandle {
  kind: 'directory'
  name: string
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<StoredDirectoryHandle>
  getFileHandle(name: string, options?: { create?: boolean }): Promise<StoredFileHandle>
  entries?(): AsyncIterableIterator<[string, StoredDirectoryHandle | StoredFileHandle]>
  queryPermission?(descriptor: { mode: 'read' }): Promise<PermissionState>
  requestPermission?(descriptor: { mode: 'read' }): Promise<PermissionState>
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<StoredDirectoryHandle>
}

const DATABASE_NAME = 'lobbydroid-browser-settings'
const DATABASE_VERSION = 1
const STORE_NAME = 'file-system-handles'
const SDK_HANDLE_KEY = 'android-sdk-root'

const openSettingsDatabase = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  if (typeof indexedDB === 'undefined') {
    reject(new Error('This browser cannot save folder permissions.'))
    return
  }
  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(STORE_NAME)) {
      request.result.createObjectStore(STORE_NAME)
    }
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error ?? new Error('Unable to open browser settings storage.'))
})

const storeSdkHandle = async (handle: StoredDirectoryHandle): Promise<void> => {
  const database = await openSettingsDatabase()
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(handle, SDK_HANDLE_KEY)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Unable to save the selected SDK folder.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Saving the SDK folder was cancelled.'))
  })
  database.close()
}

const readSdkHandle = async (): Promise<StoredDirectoryHandle | null> => {
  const database = await openSettingsDatabase()
  const handle = await new Promise<StoredDirectoryHandle | null>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).get(SDK_HANDLE_KEY)
    request.onsuccess = () => resolve((request.result as StoredDirectoryHandle | undefined) ?? null)
    request.onerror = () => reject(request.error ?? new Error('Unable to restore the selected SDK folder.'))
  })
  database.close()
  return handle
}

export const clearSavedAndroidSdk = async (): Promise<void> => {
  const database = await openSettingsDatabase()
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).delete(SDK_HANDLE_KEY)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Unable to clear the saved SDK folder.'))
  })
  database.close()
}

const getDirectory = async (parent: StoredDirectoryHandle, name: string): Promise<StoredDirectoryHandle | null> => {
  try {
    return await parent.getDirectoryHandle(name)
  } catch {
    return null
  }
}

const getFile = async (parent: StoredDirectoryHandle, name: string): Promise<boolean> => {
  try {
    await parent.getFileHandle(name)
    return true
  } catch {
    return false
  }
}

const childDirectories = async (directory: StoredDirectoryHandle): Promise<string[]> => {
  const names: string[] = []
  if (!directory.entries) return names
  try {
    for await (const [name, handle] of directory.entries()) {
      if (handle.kind === 'directory') names.push(name)
    }
  } catch {
    // Some browsers only expose directory inspection after a fresh permission grant.
  }
  return names.sort()
}

export const inspectAndroidSdkFolder = async (root: StoredDirectoryHandle): Promise<AndroidSdkReport> => {
  const platformTools = await getDirectory(root, 'platform-tools')
  const platforms = await getDirectory(root, 'platforms')
  const buildTools = await getDirectory(root, 'build-tools')
  const cmdlineTools = await getDirectory(root, 'cmdline-tools')

  const hasPlatformTools = platformTools
    ? await getFile(platformTools, 'adb.exe') || await getFile(platformTools, 'adb')
    : false

  const platformNames = platforms ? await childDirectories(platforms) : []
  const buildNames = buildTools ? await childDirectories(buildTools) : []
  const sdkManagerDirectory = cmdlineTools ? await getDirectory(cmdlineTools, 'latest') : null
  const sdkManagerBin = sdkManagerDirectory ? await getDirectory(sdkManagerDirectory, 'bin') : null
  const hasCommandLineTools = sdkManagerBin
    ? await getFile(sdkManagerBin, 'sdkmanager.bat') || await getFile(sdkManagerBin, 'sdkmanager')
    : false

  return {
    directoryName: root.name,
    hasPlatformTools,
    installedPlatforms: platformNames,
    installedBuildTools: buildNames,
    hasCommandLineTools,
    readyForLobbyDroid: hasPlatformTools && platformNames.includes('android-36') && buildNames.includes('35.0.0'),
    checkedAt: new Date().toISOString()
  }
}

export const selectAndroidSdkFolder = async (): Promise<AndroidSdkReport> => {
  const browserWindow = window as DirectoryPickerWindow
  if (!browserWindow.showDirectoryPicker) {
    throw new Error('Folder selection is not available in this browser. Open LobbyDroid in a recent Chromium-based browser such as Chrome or Edge, or use the SDK instructions below.')
  }
  const handle = await browserWindow.showDirectoryPicker({ mode: 'read' })
  const permission = handle.queryPermission ? await handle.queryPermission({ mode: 'read' }) : 'granted'
  if (permission === 'denied') {
    throw new Error('Read access to that folder was denied. Choose the SDK folder again and allow access.')
  }
  const report = await inspectAndroidSdkFolder(handle)
  try {
    await storeSdkHandle(handle)
  } catch {
    // Keep the current selection usable even when IndexedDB cannot persist a folder handle.
  }
  return report
}

export const restoreAndroidSdkFolder = async (): Promise<AndroidSdkReport | null> => {
  try {
    const handle = await readSdkHandle()
    if (!handle) return null
    const permission = handle.queryPermission ? await handle.queryPermission({ mode: 'read' }) : 'granted'
    if (permission !== 'granted') return null
    return await inspectAndroidSdkFolder(handle)
  } catch {
    return null
  }
}
