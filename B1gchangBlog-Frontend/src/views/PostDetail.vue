<script setup>
import { computed, ref, onMounted, onUnmounted, nextTick } from 'vue'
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
import { categories, dateOf, useLibrary } from '../utils/library'
import { updateHead } from '../router'
import { displayTitle, isPublic, publicPost } from '../utils/pages.mjs'
import { seriesFor, seriesPath } from '../utils/series.mjs'
import { mediaUrl, enhanceMedia } from '../utils/media.mjs'
import Discussion from '../components/Discussion.vue'

const { initial, posts, bodies } = useLibrary()
const related = computed(() => seriesFor(posts.value).filter(s => s.posts.some(p => p.id === post.value?.id)))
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
// SSR uses markdown-it's default escaping and URL checks. Only the browser
// enables math and syntax highlighting, followed by DOMPurify.
const md = import.meta.env.SSR ? new MarkdownIt({linkify:true}) : new MarkdownIt({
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
function render(p) {
  let text = p.content || ''
  try { text = fm(text).body } catch { /* Keep malformed front matter readable. */ }
  bodies.value[p.id] = text
  post.value = p
  if (import.meta.env.SSR) {
    const tokens = md.parse(text, {})
    if (tokens[0]?.tag === 'h1' && displayTitle(tokens[1]?.content) === p.title) tokens.splice(0,3)
    tokens.forEach((token,i) => {
      if (token.type !== 'heading_open' || !/^h[1-4]$/.test(token.tag)) return
      const id = 'section-' + (toc.value.length + 1)
      token.attrSet('id', id)
      toc.value.push({id,title:tokens[i+1].content,depth:Number(token.tag[1])})
    })
    html.value = md.renderer.render(tokens,md.options,{})
  } else {
    updateHead(route.path,posts.value,p)
    const root = DOMPurify.sanitize(md.render(text), {RETURN_DOM_FRAGMENT:true})
    enhanceMedia(root)
    const first = root.firstElementChild
    if (first?.tagName==='H1' && displayTitle(first.textContent)===p.title) first.remove()
    toc.value = Array.from(root.querySelectorAll('h1,h2,h3,h4'),(el,i)=>{
      el.id = 'section-'+(i+1)
      return {id:el.id,title:el.textContent,depth:Number(el.tagName[1])}
    })
    const wrapper = document.createElement('div')
    wrapper.append(root)
    html.value = wrapper.innerHTML
  }
}
if (initial.path === route.path && initial.detail) render(initial.detail)
async function load() {
  failed.value = false
  try {
    if (!post.value) {
      const id = route.params.id
      const res = await fetchPostById(encodeURIComponent(id))
      if (disposed) return
      if (res.code !== 200 || !isPublic(res.data) || res.data.id !== id) throw Error()
      render(publicPost(res.data))
    }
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
  } catch {
    if (disposed) return
    failed.value = true
    updateHead(route.path,posts.value,null,true)
  }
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
        <img v-if="post.cover" class="cover" :src="mediaUrl(post.cover)" alt="">
        <details v-if="toc.length" class="mobile-toc"><summary>文章目录</summary><a v-for="h in toc" :key="h.id" :href="'#'+h.id">{{ h.title }}</a></details>
        <div class="prose" ref="content" v-html="html"></div>
        <nav v-if="related.length" class="tags" aria-label="所属系列">
          <span>所属系列</span>
          <RouterLink v-for="item in related" :key="item.slug" :to="seriesPath(item)">{{ item.title }} →</RouterLink>
        </nav>
        <Discussion/>
      </article>
      <aside v-if="toc.length && !reader">
        <strong>文章目录</strong>
        <a v-for="h in toc" :key="h.id" :class="{active:current===h.id,indent:h.depth>2}" :href="'#'+h.id">{{ h.title }}</a>
      </aside>
    </div>
  </div>
</template>
