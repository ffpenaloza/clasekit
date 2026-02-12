<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCoursesStore } from '../stores/coursesStore'
import { putCourse, deleteCourseCascade } from '../core/db'
import type { Course } from '../core/types'

const store = useCoursesStore()
const router = useRouter()
const name = ref('')

onMounted(() => store.load())
onMounted(() => {
  document.title = 'Cursos | ClaseKit'
})

async function create() {
  if (!name.value.trim()) return
  const id = await store.createCourse(name.value)
  name.value = ''
  router.push(`/cursos/${id}`)
}

async function rename(course: Course) {
  const newName = window.prompt('Nuevo nombre del curso', course.name)
  if (!newName) return
  const updated = { ...course, name: newName.trim() }
  await putCourse(updated)
  await store.load()
}

async function remove(course: Course) {
  const ok = confirm('Eliminar curso y todo su contenido (estudiantes, proyectos, historial)?')
  if (!ok) return
  await deleteCourseCascade(course.id)
  await store.load()
}
</script>

<template>
  <div class="grid gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-100">Cursos</h2>
      <span class="muted">Offline · se guarda en este navegador</span>
    </div>

    <div class="card grid gap-3 p-4">
      <div class="text-sm font-medium text-slate-700">Nuevo curso</div>
      <div class="flex flex-col gap-2 sm:flex-row">
        <input v-model="name" placeholder="Ej: 3°B 2026" class="input sm:flex-1" />
        <button class="btn-primary sm:w-auto" @click="create">Crear</button>
      </div>
    </div>

    <div v-if="!store.isLoaded" class="text-sm text-slate-500">Cargando…</div>

    <div v-else-if="store.courses.length === 0" class="text-sm text-slate-500">
      Aún no tienes cursos. Crea el primero arriba.
    </div>

    <div v-else class="grid gap-2">
      <button
        v-for="c in store.courses"
        :key="c.id"
        @click="router.push(`/cursos/${c.id}`)"
        class="card text-left transition hover:-translate-y-0.5 hover:shadow"
      >
        <div class="flex items-start justify-between gap-3 p-4">
          <div class="flex-1">
            <div class="text-base font-semibold text-slate-900 dark:text-slate-100">{{ c.name }}</div>
            <div class="mt-1 text-xs text-slate-500">{{ new Date(c.createdAt).toLocaleString() }}</div>
          </div>
          <div class="flex flex-col gap-1">
            <button class="btn px-2 py-1 text-xs" @click.stop="rename(c)">Editar</button>
            <button
              class="btn px-2 py-1 text-xs text-red-600 hover:border-red-200 hover:bg-red-50"
              @click.stop="remove(c)"
            >
              Eliminar
            </button>
          </div>
        </div>
      </button>
    </div>
  </div>
</template>
