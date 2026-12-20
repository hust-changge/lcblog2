import { computed, ref } from 'vue'
import { fetchPosts, fetchPostById } from '../api'

export const posts = ref([])
export const loading = ref(true)
export const error = ref(false)
export const dateOf = post => (post.createTime || post.updateTime || '').slice(0, 10)
export const postUrl = post => '/posts/' + encodeURIComponent(post.id)
export const categories = post => {
  const list = [post.category, post.tags].flatMap(v => {
    if (!v) return []
    if (Array.isArray(v)) return v
    try {
      const array = JSON.parse(v)
      if (Array.isArray(array)) return array
    } catch { /* Comma-separated tags are also supported. */ }
    return String(v).split(/[,，;；|]/)
  })
  return [...new Set(list.map(s => String(s).trim()).filter(Boolean))]
}

export async function loadPosts() {
  loading.value = true
  error.value = false
  try {
    const list = []
    for (let page = 1; ; page++) {
      const res = await fetchPosts(page, 40, 'create_time')
      if (res.code !== 200 || !Array.isArray(res.data?.rows)) throw Error()
      list.push(...res.data.rows)
      if (!res.data.rows.length || list.length >= res.data.total) break
    }
    posts.value = list.filter(p => !p.editing).sort((a,b) => (b.createTime || '').localeCompare(a.createTime || ''))
  } catch { error.value = true }
  finally { loading.value = false }
}

export const topics = computed(() => {
  const map = new Map()
  for (const post of posts.value) {
    const tags = categories(post)
    for (const name of tags.length ? tags : ['随笔']) {
      if (!map.has(name)) map.set(name, [])
      map.get(name).push(post)
    }
  }
  return [...map].sort((a,b) => b[1].length - a[1].length)
})

// The public list intentionally omits bodies. Only fetch these on demand, with bounded concurrency.
export const bodies = ref({})
export const indexing = ref(false)
export const incomplete = ref(false)
export async function indexBodies() {
  if (indexing.value) return
  const queue = posts.value.filter(p => !(p.id in bodies.value))
  indexing.value = true
  incomplete.value = false
  async function work() {
    while (queue.length) {
      const p = queue.shift()
      try {
        const res = await fetchPostById(encodeURIComponent(p.id))
        if (res.code !== 200 || !res.data || res.data.editing) throw Error()
        bodies.value[p.id] = res.data.content || ''
      } catch { incomplete.value = true }
    }
  }
  await Promise.all(Array.from({ length: 3 }, work))
  indexing.value = false
}

export const projects = [
  { name:'B1gchangBlog', repo:'lcblog2', text:'用 Vue 和 Spring Boot 搭建的个人博客，支持 Markdown 写作和 OSS 图片上传。', tech:'Java · Vue', icon:'book' },
  { name:'道友，借个雷', repo:'jiegelei', text:'一款三分钟的网页小游戏。组合六种法诀，引雷斩妖。', tech:'Web 游戏', icon:'bolt' }
]
