import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Library from '../views/Library.vue'

const Extra = () => import('../views/Extra.vue')
const pages = [
  ['/', '首页', Home], ['/archive', '文章', Library], ['/topics', '专栏', Library],
  ['/projects', '项目', Library], ['/about', '关于'], ['/links', '友链'],
  ['/talks', '说说'], ['/talks/:id', '说说详情'], ['/albums', '相册'],
  ['/albums/:id', '相册详情'], ['/comments', '留言'], ['/logs', '更新日志'],
  ['/posts/:id', '文章详情', () => import('../views/PostDetail.vue')],
  ['/:pathMatch(.*)*', '页面未找到']
]

const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...pages.map(([path, name, component = Extra]) => ({ path, name, component })),
    { path: '/fc', redirect: '/talks' }
  ],
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.hash && to.path === from.path && /^#section-\d+$/.test(to.hash)) return { el: to.hash, top: 90 }
    return { top: 0 }
  }
})

const description = '刘畅的技术博客，记录 Java 后端、AI Agent 开发与个人项目实践。'
export function metadata(title, desc) {
  document.title = title === '首页' ? 'BigChang · 刘畅的技术博客' : title + ' · BigChang'
  document.querySelector('meta[name=description]').content = desc || description
}
router.afterEach(to => {
  metadata(to.name)
  document.querySelector('link[rel=canonical]').href = 'https://lcaiywh.xyz' + to.path
})
export default router
