import { site } from '../src/utils/media.mjs'
import { indexedPaths, postUrl } from '../src/utils/pages.mjs'
import { seriesFor, seriesPath } from '../src/utils/series.mjs'

const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }
export const escape = value => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')
  .replace(/[&<>"']/g, c => entities[c])

function tags(meta) {
  const lines = ['<title>' + escape(meta.title) + '</title>', '<link rel="canonical" href="' + escape(meta.url) + '">']
  for (const attr of ['name','property']) {
    for (const [key, value] of Object.entries(meta[attr])) {
      lines.push('<meta ' + attr + '="' + key + '" content="' + escape(value) + '">')
    }
  }
  return lines.join('\n  ')
}

export function documentHtml(template, meta, body, initial) {
  // No executable inline data. Escape '<' even inside Markdown/code samples.
  const state = JSON.stringify(initial).replace(/</g, '\\u003c')
  return template.replace(/<title>.*?<\/title>|<meta name="description"[^>]*>|<link rel="canonical"[^>]*>|<div id="app"><\/div>/g, key => {
    if (key.startsWith('<title>')) return tags(meta)
    if (key.startsWith('<div')) return '<div id="app">' + body + '</div>\n  <script id="page-data" type="application/json">' + state + '</script>'
    return ''
  })
}

const xml = '<?xml version="1.0" encoding="utf-8"?>\n'
export function sitemap(posts) {
  const paths = [...indexedPaths, ...seriesFor(posts).map(seriesPath)]
  const urls = paths.map(path => '<url><loc>' + site + path + '</loc></url>')
  for (const post of posts) {
    const date = (post.updateTime || post.createTime || '').slice(0,10)
    const modified = date ? '<lastmod>' + escape(date) + '</lastmod>' : ''
    urls.push('<url><loc>' + site + escape(postUrl(post)) + '</loc>' + modified + '</url>')
  }
  return xml + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>'
}

export function rss(posts) {
  const items = posts.slice(0,30).map(post => {
    const link = site + escape(postUrl(post))
    const date = post.createTime || ''
    const pub = new Date(/(?:Z|[+-]\d\d:?\d\d)$/.test(date) ? date : date + '+08:00')
    return '<item><title>' + escape(post.title) + '</title><description>' + escape(post.description) +
      '</description><link>' + link + '</link><guid>' + link + '</guid>' +
      (Number.isFinite(+pub) ? '<pubDate>' + pub.toUTCString() + '</pubDate>' : '') + '</item>'
  })
  return xml + '<rss version="2.0"><channel><title>BigChang · 刘畅的技术博客</title><link>' + site +
    '/</link><description>Java 后端、AI Agent 开发与个人项目实践</description><language>zh-CN</language>\n' +
    items.join('\n') + '\n</channel></rss>'
}
