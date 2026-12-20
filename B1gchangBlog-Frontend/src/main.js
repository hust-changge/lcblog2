import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { initTheme } from './utils/theme'
import './assets/css/style.css'

initTheme()
createApp(App).use(router).mount('#app')
