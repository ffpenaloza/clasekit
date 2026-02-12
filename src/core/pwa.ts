import { ref } from 'vue'

let deferredPrompt: BeforeInstallPromptEvent | null = null

export const canInstall = ref(false)

export function initPWA() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    canInstall.value = true
  })

  window.addEventListener('appinstalled', () => {
    canInstall.value = false
    deferredPrompt = null
  })
}

export async function installPWA() {
  if (!deferredPrompt) return

  deferredPrompt.prompt()
  const { outcome } = await deferredPrompt.userChoice
  console.log(`User response to the install prompt: ${outcome}`)

  deferredPrompt = null
  canInstall.value = false
}
