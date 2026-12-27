// Node 22+. Run against production or a deployed preview, without executing page JS:
//   node tests/public-pages.mjs [http://127.0.0.1:19000] [--live-images]
// --live-images uses production for /media/ only when the preview has no OSS proxy.
import assert from 'node:assert/strict'

const site = 'https://lcaiywh.xyz'
const args = process.argv.slice(2)
const base = new URL(args.find(arg => !arg.startsWith('--')) || site).origin
const series = new Map([
  ['/topics/ai-agent', 'AI Agent'], ['/topics/java-backend', 'Java 后端'], ['/topics/projects', '个人项目']
])
const isPost = path => /^\/posts\/[^/]+$/.test(path)
const images = new Map()
const seen = new Map()
const failures = []

async function get(url, status = 200) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) })
  assert.equal(response.status, status, url + ' HTTP ' + response.status + ', expected ' + status)
  return response
}

// Parse only the elements emitted by the site's templates. Decode text after stripping tags
// so escaped markup inside an article cannot be mistaken for actual navigation or metadata.
function decode(s) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
  return s.replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-f]+);/gi, (_, key) =>
    entities[key] ?? String.fromCodePoint(Number(key.slice(1).replace(/^x/i, '0x'))))
}
const text = s => decode(s.replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()
const elements = (source, tag) => [...source.matchAll(new RegExp('<' + tag + '\\b[^>]*>([\\s\\S]*?)</' + tag + '>', 'gi'))].map(m => m[1])
function one(values, label) {
  assert.equal(values.length, 1, label + ' count ' + values.length)
  assert.ok(values[0]?.trim(), 'Empty ' + label)
  return values[0]
}
function tags(source, name) {
  const found = source.matchAll(new RegExp('<' + name + '\\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>', 'gi'))
  return [...found].map(([tag]) => Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)]
      .map(([, key, a, b, c]) => [key.toLowerCase(), decode(a ?? b ?? c)])))
}
function pathOf(url) {
  const { origin, pathname } = new URL(url)
  assert.equal(origin, site)
  assert.equal(url, site + pathname)
  return pathname
}
function unique(label, value, path) {
  const key = label + ':' + value
  assert.ok(!seen.has(key), 'Duplicate ' + label + ' with ' + seen.get(key))
  seen.set(key, path)
}

async function checkImage(src) {
  const url = new URL(src)
  assert.ok([site, 'https://assets.lcaiywh.xyz'].includes(url.origin), 'Unexpected image origin ' + url.origin)
  const live = args.includes('--live-images') && url.pathname.startsWith('/media/')
  const target = url.origin === site && !live ? base + url.pathname + url.search : src
  const result = await get(target)
  const mime = result.headers.get('content-type')?.split(';')[0]
  const bytes = Buffer.from(await result.arrayBuffer())
  const formats = {
    'image/png': bytes.toString('hex', 0, 8) === '89504e470d0a1a0a',
    'image/jpeg': bytes.toString('hex', 0, 3) === 'ffd8ff',
    'image/webp': bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
    'image/avif': /^ftypavi[fs]/.test(bytes.toString('ascii', 4, 12)),
    'image/gif': bytes.toString('ascii', 0, 3) === 'GIF'
  }
  assert.ok(bytes.length > 32 && formats[mime], 'Invalid image ' + src + ' (' + mime + ')')
}

const [sitemap, rss] = await Promise.all(['/sitemap.xml', '/rss.xml'].map(async path => (await get(base + path)).text()))
const paths = elements(sitemap, 'loc').map(loc => pathOf(text(loc)))
const posts = paths.filter(isPost)
assert.ok(posts.length, 'No posts in sitemap')
assert.equal(new Set(paths).size, paths.length, 'Duplicate sitemap entries')
const items = elements(rss, 'item')
assert.match(text(one(elements(rss.split('<item>')[0], 'title'), 'channel title')), /^BigChang\b/)
const titles = new Map(items.map(item => [
  pathOf(text(one(elements(item, 'link'), 'RSS link'))), text(one(elements(item, 'title'), 'RSS title'))
]))
assert.equal(titles.size, items.length, 'Duplicate RSS links')
assert.equal(items.length, Math.min(30, posts.length), 'RSS item count')
for (const path of titles.keys()) assert.ok(posts.includes(path), 'RSS link absent from sitemap ' + path)
for (const path of ['/', '/archive', '/topics', '/projects', '/about', '/links', '/talks', '/albums', '/logs', ...series.keys()]) {
  if (!paths.includes(path)) failures.push('Missing from sitemap ' + path)
}

async function checkPage(path) {
  const response = await get(base + path)
  assert.match(response.headers.get('content-type') || '', /^text\/html\b/)
  assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /noindex/i)
  const html = (await response.text()).replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  const head = one(elements(html, 'head'), 'head')
  const title = text(one(elements(head, 'title'), 'title'))
  const metas = tags(head, 'meta')
  const meta = key => one(metas.filter(m => (m.property || m.name) === key).map(m => m.content), key)
  const description = meta('description')
  const canonical = one(tags(head, 'link').filter(l => l.rel === 'canonical').map(l => l.href), 'canonical')
  assert.equal(canonical, site + path)
  assert.match(title, /\bBigChang\b/)
  assert.doesNotMatch(title, /B1gchangBlog/i)
  assert.ok(!metas.some(m => m.name === 'robots' && /noindex/i.test(m.content)), 'Blocked by robots')
  unique('title', title, path)
  unique('description', description, path)
  assert.equal(meta('og:site_name'), 'BigChang')
  assert.equal(meta('og:url'), canonical)
  assert.equal(meta('og:type'), isPost(path) ? 'article' : 'website')
  assert.equal(meta('twitter:card'), 'summary_large_image')
  const image = meta('og:image')
  for (const prefix of ['og:', 'twitter:']) {
    assert.equal(meta(prefix + 'title'), title)
    assert.equal(meta(prefix + 'description'), description)
    assert.equal(meta(prefix + 'image'), image)
  }
  if (!images.has(image)) images.set(image, checkImage(image))
  await images.get(image)

  const main = one(elements(html, 'main'), 'main')
  const heading = text(elements(main, 'h1')[0] || '')
  assert.ok(heading, 'Missing visible heading')
  const links = tags(main, 'a').filter(a => a.href).map(a => new URL(a.href, canonical))
    .filter(url => url.origin === site).map(url => url.pathname)
  if (isPost(path)) {
    assert.ok(title.includes(heading), 'Post heading differs from title')
    if (titles.has(path)) assert.equal(heading, titles.get(path), 'RSS title differs from heading')
    if (path === '/posts/fe3410') assert.match(heading, /欢迎来到\s*BigChang\b/)
    const body = one(elements(main, 'article'), 'article').split(/<\/h1>/i).slice(1).join('')
    assert.ok(['p', 'li', 'pre', 'blockquote'].some(tag => elements(body, tag).some(el => text(el))), 'No readable body')
    console.log('OK', path, heading)
  } else if (series.has(path)) {
    assert.equal(heading, series.get(path))
    const entries = links.filter(isPost)
    assert.ok(entries.length && entries.every(link => posts.includes(link)), 'Empty series or unpublished link')
    console.log('OK', path, entries.length, 'posts')
  } else if (path === '/' || path === '/topics') {
    for (const link of series.keys()) assert.ok(links.includes(link), 'Missing series link ' + link)
  } else if (path === '/archive') {
    for (const link of posts) assert.ok(links.includes(link), 'Missing archive link ' + link)
  }
}

const queue = [...paths]
async function worker() {
  while (queue.length) {
    const path = queue.shift()
    try { await checkPage(path) }
    catch (error) { failures.push(path + ' ' + error.message) }
  }
}
await Promise.all([worker(), worker(), worker()])
try { await get(base + '/posts/definitely-missing-bigchang', 404) }
catch (error) { failures.push(error.message) }
console.log(base, 'sitemap', paths.length, 'posts', posts.length, 'RSS', items.length, 'images', images.size, 'failures', failures.length)
if (failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
}
