<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { Search, X } from 'lucide-vue-next'
import { useLibrary, categories, postUrl } from '../utils/library'
import Status from './Status.vue'
const { posts, loading, indexBodies, indexing, incomplete, bodies } = useLibrary()

const box = ref(null)
const field = ref(null)
const term = ref('')
const query = computed(()=>term.value.trim().toLowerCase())
watch([query,loading], () => {
  if (query.value && !loading.value) indexBodies()
})
const matches = computed(() => {
  const q = query.value
  if (!q) return posts.value.slice(0,6)
  return posts.value.flatMap(p => {
    const meta = [p.title,p.description,...categories(p)].join(' ').toLowerCase()
    const text = (bodies.value[p.id] || '').replace(/^#{1,6}\s+/gm, '').replace(/\s+/g, ' ')
    const start = text.toLowerCase().indexOf(q)
    if (!meta.includes(q) && start < 0) return []
    return [{ ...p, excerpt: start < 0 ? p.description : (start>22?'…':'')+text.slice(Math.max(0,start-22),start+62) }]
  })
})
async function open() {
  box.value.showModal()
  await nextTick()
  field.value.focus()
}
defineExpose({open})
</script>
<template>
  <dialog class="searchbox" ref="box" aria-label="搜索文章" @click.self="box.close()" @close="term=''">
    <div>
      <div class="searchfield"><Search/><input ref="field" v-model="term" type="search" placeholder="搜索标题、标签或正文" aria-label="搜索标题、标签或正文" @keydown.enter.prevent="box.querySelector('a')?.click()"><button aria-label="关闭搜索" @click="box.close()"><X/></button></div>
      <div class="results">
        <Status>
          <small aria-live="polite">{{ query ? (indexing ? '正在搜索全文…' : '找到 '+matches.length+' 篇文章') : '最近发布' }}</small>
          <p v-if="incomplete && query">部分正文未加载。<button class="link" @click="indexBodies">重试</button></p>
          <RouterLink v-for="p in matches" :key="p.id" :to="postUrl(p)" @click="box.close()">
            <strong>{{ p.title }}</strong><p>{{ p.excerpt || p.description }}</p>
          </RouterLink>
        </Status>
      </div>
    </div>
  </dialog>
</template>
