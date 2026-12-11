export interface PhoneDisplayPreset {
  id: string
  name: string
  family: string
  display: string
  resolution: string
  viewportWidth: number
  viewportHeight: number
  frameStyle: 'galaxy' | 'pixel' | 'redmi'
}

/**
 * Android logical viewport sizes are practical preview approximations; the
 * physical display resolution and diagonal are shown separately for reference.
 */
export const phoneDisplayPresets: PhoneDisplayPreset[] = [
  { id: 'galaxy-a17', name: 'Galaxy A17 5G', family: 'Samsung Galaxy A', display: '6.7″ Super AMOLED', resolution: '1080 × 2340', viewportWidth: 393, viewportHeight: 851, frameStyle: 'galaxy' },
  { id: 'galaxy-s24', name: 'Galaxy S24', family: 'Samsung Galaxy S', display: '6.2″ Dynamic AMOLED 2X', resolution: '1080 × 2340', viewportWidth: 360, viewportHeight: 780, frameStyle: 'galaxy' },
  { id: 'galaxy-a07', name: 'Galaxy A07', family: 'Samsung Galaxy A', display: '6.7″ PLS LCD', resolution: '720 × 1600', viewportWidth: 360, viewportHeight: 800, frameStyle: 'galaxy' },
  { id: 'pixel-8', name: 'Pixel 8', family: 'Google Pixel', display: '6.2″ Actua OLED', resolution: '1080 × 2400', viewportWidth: 393, viewportHeight: 873, frameStyle: 'pixel' },
  { id: 'redmi-note-13', name: 'Redmi Note 13', family: 'Xiaomi Redmi', display: '6.67″ AMOLED', resolution: '1080 × 2400', viewportWidth: 393, viewportHeight: 873, frameStyle: 'redmi' },
  { id: 'pixel-7', name: 'Pixel 7', family: 'Google Pixel', display: '6.3″ AMOLED', resolution: '1080 × 2400', viewportWidth: 412, viewportHeight: 915, frameStyle: 'pixel' },
  { id: 'android-compact', name: 'Android Compact', family: 'Generic Android', display: '5.8″ class preview', resolution: '1080 × 2160', viewportWidth: 360, viewportHeight: 740, frameStyle: 'pixel' }
]
