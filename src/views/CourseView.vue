<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Course, GroupMode, GroupOptions, GroupProject, GroupResult, Student } from '../core/types'
import {
  getCourse,
  listStudentsByCourse,
  deleteStudentsByCourse,
  putStudent,
  listProjectsByCourse,
  putProject,
  putCourse,
  deleteCourseCascade,
  deleteProjectWithResults,
  putResult,
} from '../core/db'
import { makeGroups } from '../modules/groups/groupsEngine'

const route = useRoute()
const router = useRouter()

const courseId = computed(() => route.params.courseId as string)

const course = ref<Course | null>(null)
const students = ref<Student[]>([])
const projects = ref<GroupProject[]>([])

const studentsText = ref('')
const showEditStudents = ref(false)
const showStudentsList = ref(false)

const projectName = ref('')
const mode = ref<GroupMode>('groupSize')
const value = ref<number>(4)
const shuffle = ref(true)
const seed = ref('')
const showNewProjectModal = ref(false)

const isEditingCourse = ref(false)
const editCourseName = ref('')

const nowIso = () => new Date().toISOString()
const newId = () => crypto.randomUUID()

const courseName = computed(() => course.value?.name ?? '(curso)')

async function load() {
  const c = await getCourse(courseId.value)
  if (!c) {
    router.push('/cursos')
    return
  }
  course.value = c
  document.title = `${c.name} | ClaseKit`
  students.value = (await listStudentsByCourse(courseId.value)).sort((a, b) => a.name.localeCompare(b.name))
  projects.value = (await listProjectsByCourse(courseId.value)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

function openStudentsEditor() {
  studentsText.value = students.value.map(s => s.name).join('\n')
  showEditStudents.value = true
}

async function saveStudents() {
  await deleteStudentsByCourse(courseId.value)

  const names = studentsText.value
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean)

  const newStudents: Student[] = names.map(name => ({
    id: newId(),
    courseId: courseId.value,
    name,
    createdAt: nowIso(),
  }))

  for (const st of newStudents) await putStudent(st)

  showEditStudents.value = false
  await load()
}

function startEditCourse() {
  editCourseName.value = course.value?.name ?? ''
  isEditingCourse.value = true
}

async function saveCourseName() {
  if (!course.value) return
  const name = editCourseName.value.trim()
  if (!name) return
  const updated: Course = { ...course.value, name }
  await putCourse(updated)
  course.value = updated
  isEditingCourse.value = false
}

async function removeCourse() {
  const ok = confirm('Eliminar curso y todos sus proyectos/resultados?')
  if (!ok) return
  await deleteCourseCascade(courseId.value)
  router.push('/cursos')
}

async function createProject() {
  if (!projectName.value.trim()) return

  const options: GroupOptions = {
    mode: mode.value,
    value: Math.max(2, Math.floor(value.value)),
    shuffle: shuffle.value,
    seed: seed.value.trim() || undefined,
  }

  const project: GroupProject = {
    id: newId(),
    courseId: courseId.value,
    name: projectName.value.trim(),
    options,
    createdAt: nowIso(),
  }

  await putProject(project)

  // Generar primer resultado automáticamente
  const names = students.value.map(s => s.name)
  if (names.length >= 2) {
    const { seed: genSeed, groups } = makeGroups(names, options)
    const result: GroupResult = {
      id: newId(),
      projectId: project.id,
      seed: genSeed,
      groups,
      createdAt: nowIso(),
    }
    await putResult(result)
  }

  projectName.value = ''
  seed.value = ''
  await load()
  showNewProjectModal.value = false
  router.push(`/proyectos/${project.id}`)
}

async function renameProject(project: GroupProject) {
  const name = window.prompt('Nuevo nombre del proyecto', project.name)
  if (!name) return
  const updated: GroupProject = { ...project, name: name.trim() }
  await putProject(updated)
  await load()
}

async function removeProject(project: GroupProject) {
  const ok = confirm('Eliminar proyecto y su historial?')
  if (!ok) return
  await deleteProjectWithResults(project.id)
  await load()
}

onMounted(load)
</script>

<template>
  <div class="grid gap-4">
    <div class="flex flex-wrap items-center gap-2 justify-between">
      <div class="flex items-center gap-2">
        <button @click="router.push('/cursos')" class="btn w-max">← Volver</button>
        <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-100">{{ courseName }}</h2>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn" @click="startEditCourse">Editar nombre</button>
        <button class="btn text-red-600 hover:border-red-200 hover:bg-red-50" @click="removeCourse">
          Eliminar curso
        </button>
      </div>
    </div>

    <div v-if="isEditingCourse" class="card flex flex-col gap-3 p-4">
      <div class="text-sm font-semibold text-slate-800">Editar nombre de curso</div>
      <input v-model="editCourseName" class="input" placeholder="Nuevo nombre" />
      <div class="flex gap-2">
        <button class="btn" @click="isEditingCourse = false">Cancelar</button>
        <button class="btn-primary" @click="saveCourseName">Guardar</button>
      </div>
    </div>

    <!-- Estudiantes -->
    <section class="card grid gap-4 p-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
        <div class="text-base font-semibold text-slate-900 dark:text-white">Estudiantes</div>
        <div class="muted">{{ students.length }} en la lista</div>
          <div class="muted" v-if="!showStudentsList && students.length > 0">Lista oculta para ahorrar espacio</div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button class="btn" @click="showStudentsList = !showStudentsList">
            {{ showStudentsList ? 'Ocultar lista' : 'Ver lista' }}
          </button>
          <button class="btn" @click="openStudentsEditor">Editar lista</button>
        </div>
      </div>

      <div v-if="students.length === 0" class="text-sm text-slate-500">
        Aún no hay estudiantes. Pega una lista y guarda.
      </div>
      <div v-else-if="showStudentsList" class="flex flex-wrap gap-2">
        <span v-for="s in students" :key="s.id" class="pill">
          {{ s.name }}
        </span>
      </div>
    </section>

    <!-- Nuevo proyecto -->
    <section v-if="projects.length === 0" class="card grid gap-4 p-4">
      <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Nuevo proyecto de grupos</div>

      <input v-model="projectName" placeholder="Nombre (ej: Laboratorio 1)" class="input" />

      <div class="grid gap-3">
        <label class="flex items-center gap-3 text-sm text-slate-800">
          <input type="radio" value="groupSize" v-model="mode" class="h-4 w-4 text-slate-900" />
          <span class="flex-1">Tamaño de grupo</span>
          <input type="number" v-model.number="value" min="2" class="input w-24" />
        </label>

        <label class="flex items-center gap-3 text-sm text-slate-800">
          <input type="radio" value="groupCount" v-model="mode" class="h-4 w-4 text-slate-900" />
          <span class="flex-1">Nº de grupos</span>
          <input type="number" v-model.number="value" min="2" class="input w-24" />
        </label>

        <label class="flex items-center gap-2 text-sm text-slate-800">
          <input type="checkbox" v-model="shuffle" class="h-4 w-4 text-slate-900" />
          <span>Mezclar aleatoriamente</span>
        </label>

        <label class="grid gap-1 text-sm text-slate-800">
          <span class="muted">Semilla (opcional, para reproducir)</span>
          <input v-model="seed" placeholder="ej: 3B-2026" class="input" />
        </label>
      </div>

      <button :disabled="students.length < 2" @click="createProject" class="btn-primary w-full sm:w-auto">
        Crear proyecto
      </button>

      <div v-if="students.length < 2" class="text-xs text-slate-500">
        Necesitas al menos 2 estudiantes para crear un proyecto.
      </div>
    </section>
    <section v-else class="card grid gap-4 p-4">
      <div class="flex items-center justify-between">
        <div>
          <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Proyectos (generador de grupos)</div>
          <div class="muted">Crea uno nuevo desde aquí</div>
        </div>
        <button class="btn-primary" @click="showNewProjectModal = true">Nuevo proyecto</button>
      </div>
    </section>

    <!-- Proyectos -->
    <section class="card grid gap-3 p-4">
      <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Proyectos</div>

      <div v-if="projects.length === 0" class="text-sm text-slate-500">Aún no hay proyectos.</div>

      <div v-else class="grid gap-2">
        <button
          v-for="p in projects"
          :key="p.id"
          @click="router.push(`/proyectos/${p.id}`)"
          class="card border-slate-100 bg-slate-50 text-left transition hover:-translate-y-0.5 hover:border-slate-200 dark:border-slate-800 dark:bg-slate-800"
        >
          <div class="flex items-start justify-between gap-3 p-3">
            <div class="flex-1">
              <div class="text-base font-semibold text-slate-900 dark:text-slate-300">{{ p.name }}</div>
              <div class="mt-1 text-xs text-slate-500">
                {{ p.options.mode === 'groupSize' ? 'Tamaño' : 'Nº grupos' }}: {{ p.options.value }}
                · Mezclar: {{ p.options.shuffle ? 'Sí' : 'No' }}
                · {{ new Date(p.createdAt).toLocaleString() }}
              </div>
            </div>
            <div class="flex flex-col gap-1">
              <button class="btn px-2 py-1 text-xs" @click.stop="renameProject(p)">Editar</button>
              <button
                class="btn px-2 py-1 text-xs text-red-600 hover:border-red-200 hover:bg-red-50"
                @click.stop="removeProject(p)"
              >
                Eliminar
              </button>
            </div>
          </div>
        </button>
      </div>
    </section>

    <!-- Modal editor estudiantes -->
    <div
      v-if="showEditStudents"
      class="fixed inset-0 z-20 grid place-items-center bg-black/40 px-4"
    >
      <div class="w-full max-w-3xl rounded-2xl bg-white p-4 shadow-xl">
        <div class="text-lg font-semibold text-slate-900">Editar estudiantes</div>
        <div class="muted mt-1">Uno por línea.</div>
        <textarea v-model="studentsText" rows="12" class="input h-60 resize-none font-sans"></textarea>
        <div class="mt-3 flex justify-end gap-2">
          <button class="btn" @click="showEditStudents = false">Cancelar</button>
          <button class="btn-primary" @click="saveStudents">Guardar</button>
        </div>
      </div>
    </div>

    <!-- Modal nuevo proyecto -->
    <div
      v-if="showNewProjectModal"
      class="fixed inset-0 z-30 grid place-items-center bg-black/40 px-4"
    >
      <div class="w-full max-w-xl rounded-2xl bg-white p-4 shadow-xl">
        <div class="text-lg font-semibold text-slate-900">Nuevo proyecto de grupos</div>
        <div class="muted mt-1">Define opciones y se creará al guardar.</div>

        <div class="mt-3 grid gap-3">
          <input v-model="projectName" placeholder="Nombre (ej: Laboratorio 1)" class="input" />

          <label class="flex items-center gap-3 text-sm text-slate-800">
            <input type="radio" value="groupSize" v-model="mode" class="h-4 w-4 text-slate-900" />
            <span class="flex-1">Tamaño de grupo</span>
            <input type="number" v-model.number="value" min="2" class="input w-24" />
          </label>

          <label class="flex items-center gap-3 text-sm text-slate-800">
            <input type="radio" value="groupCount" v-model="mode" class="h-4 w-4 text-slate-900" />
            <span class="flex-1">Nº de grupos</span>
            <input type="number" v-model.number="value" min="2" class="input w-24" />
          </label>

          <label class="flex items-center gap-2 text-sm text-slate-800">
            <input type="checkbox" v-model="shuffle" class="h-4 w-4 text-slate-900" />
            <span>Mezclar aleatoriamente</span>
          </label>

          <label class="grid gap-1 text-sm text-slate-800">
            <span class="muted">Semilla (opcional, para reproducir)</span>
            <input v-model="seed" placeholder="ej: 3B-2026" class="input" />
          </label>
        </div>

        <div class="mt-4 flex justify-end gap-2">
          <button class="btn" @click="showNewProjectModal = false">Cancelar</button>
          <button class="btn-primary" :disabled="students.length < 2" @click="createProject">Crear proyecto</button>
        </div>
        <div v-if="students.length < 2" class="mt-1 text-xs text-slate-500">
          Necesitas al menos 2 estudiantes para crear un proyecto.
        </div>
      </div>
    </div>
  </div>
</template>
