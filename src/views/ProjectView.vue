<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { GroupProject, GroupResult, Student } from '../core/types'
import {
  getProject,
  listStudentsByCourse,
  putResult,
  listResultsByProject,
  deleteResult,
  putProject,
  deleteProjectWithResults,
} from '../core/db'
import { makeGroups, formatGroupsForWhatsApp } from '../modules/groups/groupsEngine'
import GroupsBoard, { type GroupCard } from '../modules/groups/GroupsBoard.vue'

const route = useRoute()
const router = useRouter()
const projectId = computed(() => route.params.projectId as string)

const project = ref<GroupProject | null>(null)
const students = ref<Student[]>([])
const results = ref<GroupResult[]>([])
const latest = ref<GroupResult | null>(null)

const editableGroups = ref<GroupCard[]>([])
const isEditingProject = ref(false)
const editProjectName = ref('')

const nowIso = () => new Date().toISOString()
const newId = () => crypto.randomUUID()

// --------------------
// Autosave (debounced)
// --------------------
const isHydrating = ref(false)
let autosaveTimer: number | null = null

function getGroupsFromBoard(): string[][] {
  return editableGroups.value.map(g => g.students.map(s => s.name))
}

async function autosaveNow() {
  if (!project.value) return
  if (isHydrating.value) return
  if (editableGroups.value.length === 0) return

  const groups = getGroupsFromBoard()

  const base: GroupResult = latest.value ?? {
    id: newId(),
    projectId: project.value.id,
    seed: 'autosave',
    groups: [],
    createdAt: nowIso(),
  }

  const updated: GroupResult = {
    ...base,
    groups,
    createdAt: base.createdAt ?? nowIso(),
  }

  await putResult(updated)
  latest.value = updated

  results.value = (await listResultsByProject(project.value.id)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  )
}

function scheduleAutosave() {
  if (isHydrating.value) return
  if (autosaveTimer) window.clearTimeout(autosaveTimer)
  autosaveTimer = window.setTimeout(() => {
    autosaveNow().catch(console.error)
  }, 400)
}

watch(
  editableGroups,
  () => scheduleAutosave(),
  { deep: true }
)

// --------------------
// Load / Generate / UI
// --------------------
async function load() {
  isHydrating.value = true
  try {
    const p = await getProject(projectId.value)
    if (!p) {
      router.push('/cursos')
      return
    }
    project.value = p
    document.title = `${p.name} | ClaseKit`

    students.value = await listStudentsByCourse(p.courseId)
    results.value = (await listResultsByProject(p.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    latest.value = results.value[0] ?? null

    if (latest.value) {
      editableGroups.value = latest.value.groups.map((g, i) => ({
        id: crypto.randomUUID(),
        name: `Grupo ${i + 1}`,
        students: g.map(name => ({ id: crypto.randomUUID(), name })),
        allowSingleton: false,
      }))
    } else {
      editableGroups.value = []
    }
  } finally {
    window.setTimeout(() => (isHydrating.value = false), 0)
  }
}

function startEditProject() {
  editProjectName.value = project.value?.name ?? ''
  isEditingProject.value = true
}

async function saveProjectName() {
  if (!project.value) return
  const name = editProjectName.value.trim()
  if (!name) return
  const updated: GroupProject = { ...project.value, name }
  await putProject(updated)
  project.value = updated
  isEditingProject.value = false
}

async function generate() {
  if (!project.value) return
  const names = students.value.map(s => s.name)
  const { seed, groups } = makeGroups(names, project.value.options)

  const result: GroupResult = {
    id: newId(),
    projectId: project.value.id,
    seed,
    groups,
    createdAt: nowIso(),
  }

  await putResult(result)

  isHydrating.value = true
  editableGroups.value = groups.map((g, i) => ({
    id: crypto.randomUUID(),
    name: `Grupo ${i + 1}`,
    students: g.map(name => ({ id: crypto.randomUUID(), name })),
    allowSingleton: false,
  }))
  latest.value = result
  isHydrating.value = false

  await load()
}

async function copyWhatsApp() {
  const groups = getGroupsFromBoard()
  const text = formatGroupsForWhatsApp(groups)
  await navigator.clipboard.writeText(text)
  alert('Copiado al portapapeles ✔')
}

function loadResultIntoBoard(r: GroupResult) {
  isHydrating.value = true
  latest.value = r
  editableGroups.value = r.groups.map((g, i) => ({
    id: crypto.randomUUID(),
    name: `Grupo ${i + 1}`,
    students: g.map(name => ({ id: crypto.randomUUID(), name })),
    allowSingleton: false,
  }))
  window.setTimeout(() => (isHydrating.value = false), 0)
}

async function removeResult(r: GroupResult) {
  const ok = confirm('Eliminar este resultado del historial? Esta acción no se puede deshacer.')
  if (!ok) return

  await deleteResult(r.id)

  if (latest.value?.id === r.id) {
    latest.value = null
    editableGroups.value = []
  }

  await load()
}

async function removeProject() {
  if (!project.value) return
  const ok = confirm('Eliminar este proyecto y su historial?')
  if (!ok) return
  const courseId = project.value.courseId
  await deleteProjectWithResults(project.value.id)
  router.push(`/cursos/${courseId}`)
}

onMounted(load)
</script>

<template>
  <div class="grid gap-4">
    <div class="flex flex-wrap items-center gap-2 justify-between">
      <div class="flex items-center gap-2">
        <button @click="router.back()" class="btn w-max">← Volver</button>
        <h2 v-if="project" class="text-2xl font-semibold text-slate-900 dark:text-slate-100">{{ project.name }}</h2>
      </div>
      <div v-if="project" class="flex flex-wrap gap-2">
        <button class="btn" @click="startEditProject">Editar nombre</button>
        <button class="btn text-red-600 hover:border-red-200 hover:bg-red-50" @click="removeProject">
          Eliminar
        </button>
      </div>
    </div>

    <div v-if="!project" class="text-sm text-slate-500">Cargando proyecto.</div>

    <template v-else>
      <div v-if="isEditingProject" class="card flex flex-col gap-3 p-4">
        <div class="text-sm font-semibold text-slate-800">Editar nombre del proyecto</div>
        <input v-model="editProjectName" class="input" placeholder="Nuevo nombre" />
        <div class="flex gap-2">
          <button class="btn" @click="isEditingProject = false">Cancelar</button>
          <button class="btn-primary" @click="saveProjectName">Guardar</button>
        </div>
      </div>

      <section class="card grid gap-3 p-4">
        <div class="flex flex-wrap items-center gap-3">
          <button :disabled="students.length < 2" @click="generate" class="btn-primary">
            Regenerar grupos
          </button>
          <button :disabled="editableGroups.length === 0" @click="copyWhatsApp" class="btn">
            Copiar al portapapeles
          </button>
        </div>

        <div class="text-xs text-slate-500">
          Autosave: los cambios por arrastre se guardan automáticamente.
        </div>
      </section>

      <section class="card grid gap-3 p-4">
        <div class="text-base font-semibold text-slate-900 dark:text-white">Grupos (arrastrables)</div>

        <div v-if="editableGroups.length === 0" class="text-sm text-slate-500">
          Genera grupos para empezar.
        </div>

        <GroupsBoard v-else v-model:groups="editableGroups" />
      </section>

      <section class="card grid gap-3 p-4">
        <div class="text-base font-semibold text-slate-900 dark:text-white">Historial</div>

        <div v-if="results.length === 0" class="text-sm text-slate-500">Sin historial aún.</div>

        <div v-else class="grid gap-2">
          <button
            v-for="r in results"
            :key="r.id"
            @click="loadResultIntoBoard(r)"
            class="card border-slate-100 bg-slate-50 text-left transition hover:-translate-y-0.5 hover:border-slate-200 dark:border-slate-800 dark:bg-slate-800"
          >
            <div class="flex items-start justify-between gap-3 p-3">
              <div>
                <div class="text-sm font-semibold text-slate-900 dark:text-slate-300">{{ new Date(r.createdAt).toLocaleString() }}</div>
                <div class="mt-1 text-xs text-slate-500">
                  Seed: {{ r.seed }} · Grupos: {{ r.groups.length }}
                </div>
              </div>

              <button
                @click.stop="removeResult(r)"
                class="btn px-2 py-1 text-xs text-red-600 hover:border-red-200 hover:bg-red-50"
                title="Eliminar"
                aria-label="Eliminar del historial"
              >
                Eliminar
              </button>
            </div>
          </button>
        </div>
      </section>
    </template>
  </div>
</template>
