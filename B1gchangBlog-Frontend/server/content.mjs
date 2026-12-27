import { fallback, shareImage } from '../src/utils/media.mjs'
import { isPublic, postUrl, publicPost } from '../src/utils/pages.mjs'

const api = process.env.PUBLIC_API || 'http://127.0.0.1:18080'
const extra = {
  '/about':'/about/anime/list', '/logs':'/logs', '/links':'/links/list',
  '/albums':'/album/list', '/talks':'/talk/list?page=1&pageSize=10&orderBy=created_at&orderType=desc'
}

export async function request(path) {
  const response = await fetch(api + path, { signal:AbortSignal.timeout(8000), redirect:'error' })
  if (!response.ok) throw Error('Public API unavailable')
  const result = await response.json()
  if (result.code !== 200) throw Error('Public API rejected request')
  return result.data
}

export async function publicPosts(read = request) {
  const posts = new Map()
  for (let page = 1; ; page++) {
    const data = await read('/post/list?pageSize=40&orderBy=create_time&orderType=desc&page=' + page)
    const before = posts.size
    if (!Array.isArray(data?.rows) || !Number.isSafeInteger(data.total) || data.total < 0) throw Error('Invalid post list')
    for (const post of data.rows) {
      // Track drafts for pagination only. Never pass bodies or unpublished records into Vue.
      const { content, ...row } = post
      posts.set(row.id, isPublic(row) ? publicPost(row) : null)
    }
    if (posts.size >= data.total) break
    if (posts.size === before) throw Error('Incomplete post list')
  }
  return [...posts.values()].filter(Boolean).sort((a,b) => (b.createTime || '').localeCompare(a.createTime || ''))
}

// The production list omits labels that are present on public details. Cache
// only the two labels, keyed by revision. Always re-read the publication list.
const labels = new Map()
export async function withLabels(posts, read = request) {
  const queue = posts.filter(p => !p.category && !p.tags)
  const active = new Set(queue.map(p => p.id))
  const withdrawn = new Set()
  for (const id of labels.keys()) if (!active.has(id)) labels.delete(id)
  async function load() {
    while (queue.length) {
      const post = queue.shift()
      let entry = labels.get(post.id)
      if (!entry || entry.revision !== post.updateTime || Date.now() >= entry.expires) {
        const detail = await read('/post/get?id=' + encodeURIComponent(post.id))
        if (!isPublic(detail) || detail.id !== post.id) {
          withdrawn.add(post.id)
          labels.delete(post.id)
          continue
        }
        entry = { revision:post.updateTime, expires:Date.now() + 300000,
          category:detail.category, tags:detail.tags }
        labels.set(post.id,entry)
      }
      post.category = entry.category
      post.tags = entry.tags
    }
  }
  await Promise.all(Array.from({length:Math.min(3,queue.length)},load))
  return posts.filter(p => !withdrawn.has(p.id))
}

// Probe only the fixed, public media origin, never a URL supplied by a visitor.
export async function checkedImage(cover, head = fetch) {
  const url = shareImage(cover)
  if (url === fallback) return fallback
  try {
    const res = await head(url, {method:'HEAD',redirect:'error',signal:AbortSignal.timeout(3000)})
    if (res.ok && /^image\/(png|jpeg|gif|webp|avif)\b/i.test(res.headers.get('content-type'))) return url
  } catch { /* An unavailable cover must not prevent reading. */ }
  return fallback
}

export async function article(id, read = request) {
  const post = await read('/post/get?id=' + encodeURIComponent(id))
  if (!isPublic(post) || post.id !== id) return null
  const shareImage = await checkedImage(post.cover)
  return { ...publicPost(post), shareImage }
}

export async function pageData(path, posts, read = request) {
  if (path.startsWith('/posts/')) {
    const match = posts.find(post => postUrl(post) === path)
    return match ? article(match.id, read) : null
  }
  if (extra[path]) return read(extra[path])
  const detail = path.match(/^\/(talk|album)s\/([a-zA-Z0-9_-]+)$/)
  if (!detail) return null
  const data = await read('/' + detail[1] + '/get?id=' + detail[2])
  return data && !data.editing ? data : null
}
