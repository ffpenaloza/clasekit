<script setup lang="ts">
import { onMounted } from 'vue'

onMounted(() => {
  document.title = 'No encontrado | ClaseKit'
})
</script>

<template>
  <div class="grid gap-3 text-center">
    <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-100">Página no encontrada</h2>
    <p class="text-sm text-slate-500 dark:text-slate-400">La ruta solicitada no existe.</p>
    <div class="flex justify-center">
      <RouterLink to="/cursos" class="btn">Volver al inicio</RouterLink>
    </div>
  </div>
</template>
