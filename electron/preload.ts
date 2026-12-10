import { contextBridge } from 'electron'

contextBridge.exposeInMainWorld('lobbyDroid', {
  platform: process.platform,
  appName: 'LobbyDroid'
})

export {}
