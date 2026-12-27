<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Moon, Sun, Search, Menu, X, ChevronDown, ArrowUp, Rss } from 'lucide-vue-next'
import { mediaUrl } from './utils/media.mjs'
import { setTheme } from './utils/theme'
import { useLibrary } from './utils/library'
import { trackSiteVisit } from './api'
import SearchBox from './components/SearchBox.vue'
const { loadPosts, loading } = useLibrary()

const tabs = [['/', '首页'], ['/archive', '文章'], ['/topics', '专栏'], ['/projects', '项目'], ['/about', '关于']]
const more = [['/talks','说说'],['/albums','相册'],['/links','友链'],['/comments','留言'],['/logs','更新日志']]
const route = useRoute()
const theme = ref(import.meta.env.SSR ? 'light' : document.documentElement.dataset.theme)
const mobile = ref(false)
const dropdown = ref(false)
const search = ref(null)
const header = ref(null)
const topVisible = ref(false)
const close = () => { mobile.value = dropdown.value = false }
function shortcut(event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    search.value.open()
  }
  if (event.key === 'Escape') close()
}
function outside(event) {
  if (!event.composedPath().includes(header.value)) close()
}
function scroll() { topVisible.value = window.scrollY > 500 }
function toTop() { window.scrollTo(0,0) }
watch(() => route.fullPath, close)
onMounted(() => {
  if (loading.value) loadPosts()
  window.addEventListener('keydown',shortcut)
  document.addEventListener('click',outside)
  window.addEventListener('scroll',scroll,{passive:true})
  if (import.meta.env.PROD) {
    try {
      const key = 'ayeez_blog_visitor_key'
      const id = localStorage.getItem(key) || crypto.randomUUID()
      localStorage.setItem(key,id)
      trackSiteVisit(id,location.pathname).catch(() => {})
    } catch { /* Reading works even if storage is blocked. */ }
  }
})
onUnmounted(() => {
  window.removeEventListener('keydown',shortcut)
  document.removeEventListener('click',outside)
  window.removeEventListener('scroll',scroll)
})
</script>
<template>
  <a href="#main" class="skip">跳到正文</a>
  <header class="header" ref="header">
    <div class="wrap bar">
      <RouterLink class="brand" to="/" @click="close"><img :src="mediaUrl('/avatar.svg?v=2')" width="32" height="32" alt="">BigChang</RouterLink>
      <nav :class="{ expanded:mobile }" aria-label="主导航">
        <RouterLink v-for="[to,label] in tabs" :key="to" :to="to" @click="close" :class="{active:route.path === to || (to === '/topics' && !!route.params.slug) || (to === '/archive' && route.path.startsWith('/posts/'))}">{{ label }}</RouterLink>
        <div class="more">
          <button @click="dropdown=!dropdown" :aria-expanded="dropdown" :class="{active:more.some(([p])=>route.path.startsWith(p))}">更多<ChevronDown :size="14"/></button>
          <div class="drop" v-show="dropdown || mobile">
            <RouterLink v-for="[to,label] in more" :key="to" :to="to" @click="close">{{ label }}</RouterLink>
          </div>
        </div>
      </nav>
      <div class="tools">
        <button class="find" aria-label="搜索文章" @click="close();search.open()"><Search :size="18"/><kbd>⌘ K</kbd></button>
        <button :aria-label="theme==='dark'?'切换到浅色':'切换到深色'" @click="theme=setTheme(theme==='dark'?'light':'dark')"><Sun v-if="theme==='dark'"/><Moon v-else/></button>
        <button class="hamburger" aria-label="导航菜单" :aria-expanded="mobile" @click="mobile=!mobile"><X v-if="mobile"/><Menu v-else/></button>
      </div>
    </div>
  </header>
  <main id="main" class="wrap" tabindex="-1"><RouterView :key="route.path"/></main>
  <footer class="wrap foot">
    <span>© {{ new Date().getFullYear() }} BigChang</span>
    <a href="/rss.xml"><Rss :size="15"/> RSS</a>
    <a href="/admin/">管理后台</a>
  </footer>
  <button v-show="topVisible" class="top" aria-label="返回顶部" @click="toTop"><ArrowUp/></button>
  <SearchBox ref="search"/>
</template>
