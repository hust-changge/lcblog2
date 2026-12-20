<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Link2, BookOpen, PanelRight } from 'lucide-vue-next'
import MarkdownIt from 'markdown-it'
import texmath from 'markdown-it-texmath'
import katex from 'katex'
import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/common'
import fm from 'front-matter'
import 'highlight.js/styles/github-dark.css'
import 'katex/dist/katex.min.css'
import { fetchPostById } from '../api'
import { categories, dateOf, bodies } from '../utils/library'
import { metadata } from '../router'
import Discussion from '../components/Discussion.vue'

const commentsEnabled = Boolean(import.meta.env.VITE_TWIKOO_URL)
const route = useRoute()
const post = ref(null)
const failed = ref(false)
const html = ref('')
const toc = ref([])
const current = ref('')
const reader = ref(false)
const copied = ref('')
const content = ref()
let headings = []
let timer
let disposed = false
const md = new MarkdownIt({
  linkify:true,
  highlight(text, lang) {
    return lang && hljs.getLanguage(lang) ? hljs.highlight(text,{language:lang}).value : ''
  }
}).use(texmath,{engine:katex,delimiters:'dollars',katexOptions:{trust:false,throwOnError:false}})
async function copy(text, button) {
  try {
    await navigator.clipboard.writeText(text)
    if (button) {
      button.textContent = '已复制'
      setTimeout(()=> button.textContent='复制',1800)
    } else copied.value = '链接已复制'
  } catch { copied.value = '复制失败，请手动选择文本' }
  clearTimeout(timer)
  timer = setTimeout(()=>copied.value='',2200)
}
function onScroll() {
  const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  const section = atEnd ? headings.at(-1) : headings.findLast(el => el.getBoundingClientRect().top <= 126)
  current.value = (section || headings[0])?.id
}
async function load() {
  failed.value = false
  try {
    const res = await fetchPostById(encodeURIComponent(route.params.id))
    if(res.code !== 200 || !res.data || res.data.editing) throw Error()
    if (disposed) return
    const p = res.data
    const source = p.content || ''
    let text = source
    try { text = fm(source).body } catch { /* Keep malformed front matter readable. */ }
    bodies.value[p.id] = text
    post.value = p
    metadata(p.title,p.description)
    const root = DOMPurify.sanitize(md.render(text), {RETURN_DOM_FRAGMENT:true})
    const first = root.firstElementChild
    if (first?.tagName==='H1' && first.textContent.trim()===p.title.trim()) first.remove()
    toc.value = Array.from(root.querySelectorAll('h1,h2,h3,h4'),(el,i)=>{
      el.id = 'section-'+(i+1)
      return {id:el.id,title:el.textContent,depth:Number(el.tagName[1])}
    })
    const wrapper = document.createElement('div')
    wrapper.append(root)
    html.value = wrapper.innerHTML
    await nextTick()
    if(!content.value) return
    headings = [...content.value.querySelectorAll('h1,h2,h3,h4')]
    for (const code of content.value.querySelectorAll('pre>code')) {
      const bar = document.createElement('div')
      bar.className = 'codebar'
      bar.textContent = code.className.replace('language-','') || 'code'
      const button = document.createElement('button')
      button.textContent = '复制'
      button.onclick = () => copy(code.textContent,button)
      bar.append(button)
      code.parentElement.prepend(bar)
    }
    headings.find(h=>'#'+h.id === route.hash)?.scrollIntoView()
    onScroll()
    window.addEventListener('scroll',onScroll,{passive:true})
  } catch { failed.value = true }
}
onMounted(load)
onUnmounted(() => {
  disposed = true
  clearTimeout(timer)
  window.removeEventListener('scroll', onScroll)
})
function copyLink() { copy(location.href) }
</script>
<template>
  <div class="page">
    <p v-if="failed">文章不存在或暂时无法读取。<button class="link" @click="load">重试</button></p>
    <p v-else-if="!post">加载文章中…</p>
    <div v-else class="reading" :class="{focus:reader || !toc.length}">
      <article>
        <div class="readtools">
          <RouterLink to="/archive"><ArrowLeft :size="16"/>文章归档</RouterLink>
          <button @click="copyLink"><Link2 :size="16"/>复制链接</button>
          <button class="focus-btn" v-if="toc.length" @click="reader=!reader"><PanelRight v-if="reader" :size="16"/><BookOpen v-else :size="16"/>{{ reader?'显示目录':'专注阅读' }}</button>
        </div>
        <p class="alert" v-if="copied" role="status">{{ copied }}</p>
        <h1>{{ post.title }}</h1>
        <div class="tags"><time>{{ dateOf(post) }}</time><RouterLink v-for="tag in categories(post)" :key="tag" :to="{path:'/topics',query:{name:tag}}"># {{ tag }}</RouterLink></div>
        <img v-if="post.cover" class="cover" :src="post.cover" alt="">
        <details v-if="toc.length" class="mobile-toc"><summary>文章目录</summary><a v-for="h in toc" :key="h.id" :href="'#'+h.id">{{ h.title }}</a></details>
        <div class="prose" ref="content" v-html="html"></div>
        <Discussion v-if="commentsEnabled"/>
      </article>
      <aside v-if="toc.length && !reader">
        <strong>文章目录</strong>
        <a v-for="h in toc" :key="h.id" :class="{active:current===h.id,indent:h.depth>2}" :href="'#'+h.id">{{ h.title }}</a>
      </aside>
    </div>
  </div>
</template>
