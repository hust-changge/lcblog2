import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from '../src/App.vue'
import { makeRouter } from '../src/router'
import { createLibrary } from '../src/utils/library'
import { pageMeta, isPublic, publicPost } from '../src/utils/pages.mjs'
import { edge } from '../src/utils/media.mjs'
import { pageData, publicPosts, article, request, withLabels } from './content.mjs'
import { documentHtml, sitemap, rss } from './output.mjs'

const root = process.env.WEB_ROOT || 'dist'
const useEdge = process.env.BLOG_CDN === '1'
const template = readFileSync(root + '/index.html','utf8')
  .replace('./avatar.svg', (useEdge ? edge : '') + '/avatar.svg')
  .replace(
    /(src|href)="\.?(\/assets\/[\w.-]+\.(js|css))"/g,
    (_, attr, path, kind) => {
      if (!useEdge) return attr + '="' + path + '"'
      const hash = createHash('sha384').update(readFileSync(root + path)).digest('base64')
      const retry = kind === 'js'
        ? "const s=document.createElement('script');s.type='module';s.src=this.dataset.local;s.integrity=this.integrity;document.head.append(s)"
        : 'this.href=this.dataset.local'
      return attr + '="' + edge + path + '" integrity="sha384-' + hash + '" data-local="' + path +
        '" onerror="this.onerror=null;' + retry + '"' + (kind === 'css' ? ' crossorigin="anonymous"' : '')
    })
if (!template.includes('<div id="app"></div>')) throw Error('Unexpected client template')

async function respond(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  function send(status, body, type = 'text/html') {
    res.writeHead(status, {'Content-Type':type + '; charset=utf-8'})
    res.end(req.method === 'HEAD' ? undefined : body)
  }
  if (!['GET','HEAD'].includes(req.method)) return send(405, '')
  const url = new URL(req.url, 'http://localhost')
  const path = url.pathname
  if (path === '/fc' || path === '/index.html' || (path !== '/' && path.endsWith('/') && !path.startsWith('//'))) {
    res.setHeader('Location', (path === '/fc' ? '/talks' : path === '/index.html' ? '/' : path.replace(/\/+$/, '')) + url.search)
    return send(308,'')
  }

  // The public Spring endpoints share a mapper with the admin UI. Keep drafts
  // out of the two reader endpoints, without touching /api/admin or the database.
  if (path === '/api/post/get' || path === '/api/post/list') {
    const id = url.searchParams.get('id')
    let data
    if (path.endsWith('/get')) data = id ? await article(id) : null
    else {
      data = await request('/post/list' + url.search)
      data.rows = data.rows.filter(isPublic).map(publicPost)
    }
    return send(200, JSON.stringify({code:200,message:'操作成功',data}), 'application/json')
  }

  const posts = await withLabels(await publicPosts())
  if (path === '/sitemap.xml') return send(200,sitemap(posts),'application/xml')
  if (path === '/rss.xml') return send(200,rss(posts),'application/rss+xml')
  const detail = await pageData(path, posts)
  const missing = path.startsWith('/posts/') && !detail
  const meta = pageMeta(path, posts, detail, missing)
  if (meta.missing) {
    res.setHeader('X-Robots-Tag','noindex')
    return send(404, documentHtml(template, meta,
      '<main class="wrap page"><h1>页面未找到</h1><p>内容不存在或已经撤下。</p><a class="link" href="/archive">返回文章归档</a></main>',
      {path, posts:[], missing:true}).replace(/<script type="module"[^>]*><\/script>/g,''))
  }
  const initial = { path, posts, detail }
  const router = makeRouter()
  const app = createSSRApp(App).provide('library',createLibrary(initial)).use(router)
  await router.push(path + url.search)
  await router.isReady()
  const body = await renderToString(app)
  send(200,documentHtml(template,meta,body,initial))
}

createServer((req,res) => respond(req,res).catch(error => {
  console.error('Render failure:',error.name, error.message)
  res.writeHead(503, {'Content-Type':'text/html; charset=utf-8','Retry-After':'30','X-Robots-Tag':'noindex'})
  res.end('<!doctype html><html lang="zh-CN"><title>暂时无法访问 · BigChang</title><h1>暂时无法访问</h1><p>请稍后重试。</p></html>')
})).listen(Number(process.env.PORT || 18083),'127.0.0.1')
