import { createRouter, createMemoryHistory, createWebHistory } from 'vue-router'
import { pageMeta } from '../utils/pages.mjs'
import Home from '../views/Home.vue'
import Library from '../views/Library.vue'

const Extra = () => import('../views/Extra.vue')
const pages = [
  ['/', '首页', Home], ['/archive', '文章', Library], ['/topics', '专栏', Library],
  ['/topics/:slug', '内容系列', Library], ['/projects', '项目', Library], ['/about', '关于'], ['/links', '友链'],
  ['/talks', '说说'], ['/talks/:id', '说说详情'], ['/albums', '相册'],
  ['/albums/:id', '相册详情'], ['/comments', '留言'], ['/logs', '更新日志'],
  ['/posts/:id', '文章详情', () => import('../views/PostDetail.vue')],
  ['/:pathMatch(.*)*', '页面未找到']
]

export function makeRouter() {
  return createRouter({
    history: import.meta.env.SSR ? createMemoryHistory() : createWebHistory(),
    routes: [
      ...pages.map(([path, name, component = Extra]) => ({ path, name, component })),
      { path: '/fc', redirect: '/talks' }
    ],
    scrollBehavior(to, from, saved) {
      if (saved) return saved
      if (to.hash === '#games') return { el: to.hash, top: 90 }
      if (to.hash && to.path === from.path && /^#section-\d+$/.test(to.hash)) return { el: to.hash, top: 90 }
      return { top: 0 }
    }
  })
}

export function updateHead(path, posts, detail, missing) {
  const meta = pageMeta(path, posts, detail, missing)
  document.title = meta.title
  document.querySelector('link[rel=canonical]').href = meta.url
  for (const key of ['name','property']) {
    for (const [label, content] of Object.entries(meta[key])) {
      let tag = document.head.querySelector('meta[' + key + '="' + label + '"]')
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(key, label)
        document.head.append(tag)
      }
      tag.content = content
    }
  }
}
