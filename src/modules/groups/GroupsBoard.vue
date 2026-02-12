<script setup lang="ts">
import { ref, watch } from 'vue'
import { VueDraggableNext as draggable } from 'vue-draggable-next'

export type StudentCard = { id: string; name: string }
export type GroupCard = { id: string; name: string; students: StudentCard[] }

const props = defineProps<{ groups: GroupCard[] }>()
const emit = defineEmits<{ (e: 'update:groups', groups: GroupCard[]): void }>()

const localGroups = ref<GroupCard[]>([])
const newGroupBucket = ref<StudentCard[]>([])

watch(
  () => props.groups,
  (val) => {
    localGroups.value = (val ?? []).map(g => ({
      id: g.id,
      name: g.name,
      students: (g.students ?? []).map(s => ({ id: s.id, name: s.name })),
    }))
  },
  { immediate: true, deep: true }
)

function syncUp() {
  emit('update:groups', localGroups.value.map(g => ({
    id: g.id,
    name: g.name,
    students: g.students.map(s => ({ id: s.id, name: s.name })),
  })))
}

function normalize(input: GroupCard[]): GroupCard[] {
  const cleaned = input.filter(g => g.students.length > 0)
  return cleaned.map((g, idx) => ({
    ...g,
    name: (g.name && g.name.trim()) ? g.name.trim() : `Grupo ${idx + 1}`,
  }))
}

function onDragEnd() {
  localGroups.value = normalize(localGroups.value)
  syncUp()
}

function createGroupFromStudent(student: StudentCard) {
  const gs = normalize(localGroups.value)
  gs.push({
    id: crypto.randomUUID(),
    name: `Grupo ${gs.length + 1}`,
    students: [{ ...student }],
  })
  localGroups.value = gs
  syncUp()
}

function onAddToNewGroupZone() {
  const st = newGroupBucket.value.pop()
  if (!st) return
  newGroupBucket.value = []
  createGroupFromStudent(st)
  onDragEnd()
}
</script>

<template>
  <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
    <div
      v-for="g in localGroups"
      :key="g.id"
      class="flex min-h-[140px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <header class="flex items-center justify-between gap-3 border-b border-slate-200 px-3 py-2.5">
        <input
          v-model="g.name"
          class="w-full border-none bg-transparent text-sm font-semibold text-slate-900 outline-none dark:text-slate-100"
          @change="syncUp"
        />
        <span class="text-xs text-slate-500">{{ g.students.length }}</span>
      </header>

      <draggable
        :list="g.students"
        :group="{ name: 'students', pull: true, put: true }"
        :animation="180"
        class="flex flex-1 flex-col gap-2 p-3"
        @end="onDragEnd"
      >
        <div
          v-for="s in g.students"
          :key="s.id"
          class="cursor-grab rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {{ s.name }}
        </div>
      </draggable>
    </div>

    <div class="flex flex-col rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50 dark:border-sky-500/60 dark:bg-slate-900">
      <div class="px-3 py-2.5 text-sm font-semibold text-sky-900 dark:text-slate-100">Arrastra aquí para crear un grupo</div>

      <draggable
        :list="newGroupBucket"
        :group="{ name: 'students', pull: false, put: true }"
        :animation="180"
        class="flex flex-1 flex-col gap-2 p-3"
        @add="onAddToNewGroupZone"
        @end="onDragEnd"
      >
        <div
          v-for="s in newGroupBucket"
          :key="s.id"
          class="cursor-grab rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        >
          {{ s.name }}
        </div>

        <div
          v-if="newGroupBucket.length === 0"
          class="rounded-lg border border-dashed border-slate-300 bg-white/60 px-3 py-2 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
        >
          Suelta un estudiante aquí
        </div>
      </draggable>

      <div class="px-3 pb-3 text-xs text-slate-600 dark:text-slate-400">
        Esto crea un grupo nuevo, incluso si queda con 1 estudiante.
      </div>
    </div>
  </div>
</template>
