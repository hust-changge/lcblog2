import { site, shareImage, fallback } from './media.mjs'
import { seriesFor } from './series.mjs'

const pages = {
  '/': ['首页', '刘畅的技术博客，记录 Java 后端、AI Agent 开发与个人项目实践。'],
  '/archive': ['文章归档', '按年份浏览 BigChang 的全部技术文章、开发笔记与个人经验。'],
  '/topics': ['专栏', '按系列、分类和标签阅读 BigChang 的文章，探索 AI Agent、Java 后端与个人项目。'],
  '/projects': ['项目', 'BigChang 的开源项目、网页游戏与开发记录，附源码和体验入口。'],
  '/about': ['关于', '认识刘畅（BigChang），了解我的技术方向、兴趣爱好与联系方式。'],
  '/links': ['友链', 'BigChang 的友情链接，访问朋友们的博客和网站。'],
  '/talks': ['说说', 'BigChang 的开发随想、学习片段和日常动态。'],
  '/albums': ['相册', '浏览 BigChang 的照片与视频，记录生活中的片段。'],
  '/logs': ['更新日志', '查看 BigChang 博客各版本发布的功能与改进。'],
  '/comments': ['留言', '在 BigChang 留言板分享想法，交流技术与生活。']
}
export const indexedPaths = Object.keys(pages).filter(path => path !== '/comments')
export const isPublic = p => !!p?.id && (p.editing === false || p.editing === 0)
export const postUrl = p => '/posts/' + encodeURIComponent(p.id)
export const clean = text => String(text || '').replace(/[\s\u0000-\u001f]+/g, ' ').trim()
export const displayTitle = title => clean(title).replace(/^欢迎来到\s*B1gchangBlog$/i, '欢迎来到 BigChang')

// Normalize only the public label and blurb, leaving the author's Markdown and stored data intact.
export function publicPost(post) {
  const title = displayTitle(post.title) || '文章 ' + post.id
  let description = clean(post.description)
  if (title === '欢迎来到 BigChang') description = description.replace(/^Big畅的/, 'BigChang 的')
  return { ...post, title, description: description || title + '。阅读 BigChang 的文章与实践记录。' }
}

export function pageMeta(path, posts = [], detail = null, missing = false) {
  const series = seriesFor(posts).find(s => '/topics/' + s.slug === path)
  const post = path.startsWith('/posts/') && (detail || posts.find(p => postUrl(p) === path))
  let [name, description] = pages[path] || []
  if (series) ({ title:name, description } = series)
  if (post) {
    name = post.title
    description = post.description
    const duplicates = posts.filter(p => p.id !== post.id)
    if (duplicates.some(p => p.title === name)) name += ' · ' + post.id
    if (duplicates.some(p => p.description === description)) description = name + '。' + description
  }
  if (/^\/(talks|albums)\/[^/]+$/.test(path) && detail) {
    name = clean(detail.title) || '说说 · ' + clean(detail.createdAt || detail.id)
    description = clean(detail.description || detail.content).slice(0, 150) || name
  }
  if (missing || !name) {
    name = '页面未找到'
    description = '链接不存在或内容已撤下，请返回 BigChang 首页或浏览文章归档。'
    missing = true
  }
  const title = !missing && path === '/' ? 'BigChang · 刘畅的技术博客'
    : name === '欢迎来到 BigChang' ? name + ' · 刘畅的技术博客' : name + ' · BigChang'
  const url = site + path
  const image = missing ? fallback : post?.shareImage || shareImage(post?.cover)
  return {
    title, url, missing,
    name: {
      description, robots: missing || path === '/comments' ? 'noindex,follow' : 'index,follow',
      'twitter:card':'summary_large_image', 'twitter:title':title,
      'twitter:description':description, 'twitter:image':image,
      'twitter:image:alt':image === fallback ? 'BigChang 技术博客' : name
    },
    property: {
      'og:type':post && !missing ? 'article' : 'website', 'og:site_name':'BigChang', 'og:locale':'zh_CN',
      'og:title':title, 'og:description':description, 'og:url':url, 'og:image':image,
      'og:image:alt':image === fallback ? 'BigChang 技术博客' : name
    }
  }
}
