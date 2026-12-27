import { computed, ref, inject } from 'vue'
import { fetchPosts, fetchPostById } from '../api'
import { categories } from './series.mjs'
import { publicPost, isPublic } from './pages.mjs'
export { categories }
export { postUrl } from './pages.mjs'
export const dateOf = post => (post.createTime || post.updateTime || '').slice(0, 10)

export const useLibrary = () => inject('library')

// Each SSR request owns its refs. Never reuse a list or article between visitors.
export function createLibrary(initial = {}) {
  const posts = ref(initial.posts || [])
  const loading = ref(!initial.posts)
  const error = ref(false)
  async function loadPosts() {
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
      posts.value = list.filter(isPublic).map(publicPost).sort((a,b) => (b.createTime || '').localeCompare(a.createTime || ''))
    } catch { error.value = true }
    finally { loading.value = false }
  }

  const topics = computed(() => {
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
  const bodies = ref({})
  const indexing = ref(false)
  const incomplete = ref(false)
  async function indexBodies() {
    if (indexing.value) return
    const queue = posts.value.filter(p => !(p.id in bodies.value))
    indexing.value = true
    incomplete.value = false
    async function work() {
      while (queue.length) {
        const p = queue.shift()
        try {
          const res = await fetchPostById(encodeURIComponent(p.id))
          if (res.code !== 200 || !isPublic(res.data) || res.data.id !== p.id) throw Error()
          bodies.value[p.id] = res.data.content || ''
        } catch { incomplete.value = true }
      }
    }
    await Promise.all(Array.from({ length: 3 }, work))
    indexing.value = false
  }
  return { posts, loading, error, loadPosts, topics, bodies, indexing, incomplete, indexBodies, initial }
}
