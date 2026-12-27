import { createApp, watch } from 'vue'
import App from './App.vue'
import { makeRouter, updateHead } from './router'
import { createLibrary } from './utils/library'
import { recoverMedia } from './utils/media.mjs'
import { initTheme } from './utils/theme'
import './assets/css/style.css'

initTheme()
document.addEventListener('error', recoverMedia, true)
const state = document.getElementById('page-data')
const library = createLibrary(state ? JSON.parse(state.textContent) : {})
state?.remove()
const router = makeRouter()
const app = createApp(App).provide('library', library).use(router)
router.isReady().then(() => {
  const refresh = () => {
    const path = router.currentRoute.value.path
    const { initial, posts } = library
    updateHead(path, posts.value, initial.path === path ? initial.detail : null)
  }
  refresh()
  // Consume the initial detail once. A later visit must re-check publication.
  router.afterEach((to, from, failure) => {
    if (!failure && to.path !== from.path) library.initial.detail = null
  })
  watch([() => router.currentRoute.value.path, library.posts], refresh)
  app.mount('#app')
})
