<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Course, GroupProject } from '../core/types'
import { listCourses, listProjectsByCourse } from '../core/db'

type CourseWithProjects = Course & { projects: GroupProject[] }

const router = useRouter()
const items = ref<CourseWithProjects[]>([])
const isLoaded = ref(false)

async function load() {
  const courses = await listCourses()
  const enriched: CourseWithProjects[] = []
  for (const c of courses) {
    const projects = await listProjectsByCourse(c.id)
    if (projects.length > 0) {
      enriched.push({ ...c, projects: projects.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) })
    }
  }
  items.value = enriched.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  isLoaded.value = true
}

onMounted(load)
onMounted(() => {
  document.title = 'Generador de grupos | ClaseKit'
})
</script>

<template>
  <div class="grid gap-4">
    <div class="flex items-center justify-between gap-3">
      <div>
        <div class="text-2xl font-semibold text-slate-900 dark:text-slate-100">Proyectos</div>
        <div class="muted">Agrupados por curso</div>
      </div>
    </div>

    <div v-if="!isLoaded" class="text-sm text-slate-500 dark:text-slate-400">Cargando…</div>

    <div v-else-if="items.length === 0" class="text-sm text-slate-500 dark:text-slate-400">
      No hay proyectos todavía.
    </div>

    <div v-else class="grid gap-3">
      <section
        v-for="course in items"
        :key="course.id"
        class="card border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div class="flex items-center justify-between gap-3">
          <div>
            <div class="text-lg font-semibold text-slate-900 dark:text-white">{{ course.name }}</div>
            <div class="muted">{{ course.projects.length }} proyecto(s)</div>
          </div>
          <button class="btn" @click="router.push(`/cursos/${course.id}`)">Ver curso</button>
        </div>

        <div class="mt-3 grid gap-2">
          <button
            v-for="p in course.projects"
            :key="p.id"
            @click="router.push(`/proyectos/${p.id}`)"
            class="card border-slate-100 bg-slate-50 text-left transition hover:-translate-y-0.5 hover:border-slate-200 dark:border-slate-800 dark:bg-slate-800"
          >
            <div class="flex items-start justify-between gap-3 p-3">
              <div class="flex-1">
                <div class="text-base font-semibold text-slate-900 dark:text-white">{{ p.name }}</div>
                <div class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {{ p.options.mode === 'groupSize' ? 'Tamaño' : 'Nº grupos' }}: {{ p.options.value }}
                  · Mezclar: {{ p.options.shuffle ? 'Sí' : 'No' }}
                  · {{ new Date(p.createdAt).toLocaleString() }}
                </div>
              </div>
              <span class="pill">{{ course.name }}</span>
            </div>
          </button>
        </div>
      </section>
    </div>
  </div>
</template>
