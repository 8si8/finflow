/**
 * Capacitor platform utilities.
 * Provides file-picking that works on both web (input[type=file])
 * and Android (Capacitor Filesystem / Intent).
 */

// Detect if running inside Capacitor native shell
export function isNative(): boolean {
  return typeof (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor !== 'undefined'
    && !!((window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())
}

export function isAndroid(): boolean {
  return isNative() && /android/i.test(navigator.userAgent)
}

/**
 * Read a File object into text.
 * Works on web and Android (Capacitor serves the file through the bridge).
 */
export async function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}

/**
 * On Android via Capacitor the standard <input type="file"> still works
 * inside the WebView — no special handling needed for picking.
 * This function is a hook point for future native file-picker integration.
 */
export async function pickCsvFiles(): Promise<File[] | null> {
  // Standard web approach works in both browser and Capacitor WebView
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.csv,text/csv,text/comma-separated-values'
    input.multiple = true
    input.style.display = 'none'

    input.onchange = () => {
      const files = input.files ? Array.from(input.files) : []
      resolve(files.length > 0 ? files : null)
      document.body.removeChild(input)
    }

    input.oncancel = () => {
      resolve(null)
      document.body.removeChild(input)
    }

    document.body.appendChild(input)
    input.click()
  })
}

/**
 * Export a string as a downloadable file.
 * On Android this triggers a download into the Downloads folder.
 */
export function exportFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
