<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Theme } from './core/theme'
import { getTheme, setTheme } from './core/theme'
import { canInstall, initPWA, installPWA } from './core/pwa'

const route = useRoute()
const router = useRouter()

const showSidebar = ref(false)
const theme = ref<Theme>(getTheme())

onMounted(() => {
  initPWA()
})

const links = computed(() => [
  { label: 'Cursos', path: '/cursos', active: route.path.startsWith('/cursos') },
  { label: 'Generador de grupos', path: '/proyectos', active: route.path.startsWith('/proyectos') },
])

function toggleSidebar() {
  showSidebar.value = !showSidebar.value
}

function closeSidebar() {
  showSidebar.value = false
}

function go(path: string) {
  router.push(path)
  closeSidebar()
}

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}

watch(
  () => route.fullPath,
  () => closeSidebar()
)

watch(
  theme,
  (val) => {
    setTheme(val)
  },
  { immediate: true }
)
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
    <div class="flex">
      <!-- Sidebar desktop -->
      <aside
        class="hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:sticky md:top-0 md:flex md:flex-col"
      >
        <div class="px-4 py-4">
          <img src="/src/assets/clasekit_logo_full.svg" alt="ClaseKit" class="w-full dark:drop-shadow-xs dark:drop-shadow-white" />
          <div class="muted">Grupos (offline)</div>
        </div>
        <nav class="mt-2 grid gap-1 px-3">
          <button
            v-for="l in links"
            :key="l.path"
            class="flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
            :class="l.active ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200'"
            @click="go(l.path)"
          >
            <span>{{ l.label }}</span>
            <span v-if="l.active" class="text-xs text-slate-500">●</span>
          </button>
        </nav>

        <div class="mt-4 border-t border-slate-200 px-3 py-3 dark:border-slate-800 flex flex-col grow justify-end">
          <button v-if="canInstall" class="btn w-full justify-center mb-2 cursor-pointer" @click="installPWA">
            <span>Instalar app</span>
          </button>
          <button class="btn w-full justify-between cursor-pointer" @click="toggleTheme">
            <span>Modo oscuro</span>
            <span class="text-xs text-slate-500 dark:text-slate-300">{{ theme === 'dark' ? 'On' : 'Off' }}</span>
          </button>
        </div>
      </aside>

      <!-- Mobile sidebar -->
      <transition name="fade">
        <div
          v-if="showSidebar"
          class="fixed inset-0 z-40 bg-black/50 md:hidden"
          @click="closeSidebar"
        ></div>
      </transition>
      <transition name="slide">
        <aside
          v-if="showSidebar"
          class="fixed flex flex-col inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 md:hidden"
        >
          <div class="flex items-center justify-between px-4 py-4">
            <div>
              <img src="/src/assets/clasekit_logo_full.svg" alt="ClaseKit" class="h-8 w-auto dark:drop-shadow-xs dark:drop-shadow-white" />
              <div class="muted">Grupos (offline)</div>
            </div>
            <button class="btn" @click="closeSidebar">Cerrar</button>
          </div>

          <nav class="mt-2 grid gap-1 px-3">
            <button
              v-for="l in links"
              :key="l.path"
              class="flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-slate-100 dark:hover:bg-slate-800"
              :class="l.active ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200'"
              @click="go(l.path)"
            >
              <span>{{ l.label }}</span>
              <span v-if="l.active" class="text-xs text-slate-500">●</span>
            </button>
          </nav>

          <div class="mt-4 border-t border-slate-200 px-3 py-3 dark:border-slate-800 flex flex-col grow justify-end">
            <button v-if="canInstall" class="btn w-full justify-center mb-2" @click="installPWA">
              <span>Instalar app</span>
            </button>
            <button class="btn w-full justify-between" @click="toggleTheme">
              <span>Modo oscuro</span>
              <span class="text-xs text-slate-500 dark:text-slate-300">{{ theme === 'dark' ? 'On' : 'Off' }}</span>
            </button>
          </div>
        </aside>
      </transition>

      <!-- Main -->
      <div class="flex-1 md:pl-0">
        <header class="sticky md:hidden top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
          <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-8">
            <div class="flex items-center gap-3">
              <button class="btn" @click="toggleSidebar">☰</button>
              <img src="/src/assets/clasekit_logo_full.svg" alt="ClaseKit" class="h-9 w-auto dark:drop-shadow-xs dark:drop-shadow-white" />
            </div>
          </div>
        </header>

        <main class="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
          <RouterView />
        </main>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.2s ease;
}
.slide-enter-from,
.slide-leave-to {
  transform: translateX(-100%);
}
</style>
