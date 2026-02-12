import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { router } from './app/router'
import { applyTheme, getTheme } from './core/theme'
import App from './App.vue'
import './style.css'

applyTheme(getTheme())

createApp(App).use(createPinia()).use(router).mount('#app')
