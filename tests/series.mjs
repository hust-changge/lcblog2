import assert from 'node:assert/strict'
import test from 'node:test'
import { categories, seriesFor, seriesPath } from '../B1gchangBlog-Frontend/src/utils/series.mjs'

test('series link to the published articles in the supplied order', () => {
  const posts = ['6c0087', 'a113c0', '22293f', 'b2ee70', '2296c5', 'fe3410'].map(id => ({ id }))
  const entries = seriesFor(posts).map(item => [seriesPath(item), item.title, item.posts.map(p => p.id)])
  assert.deepEqual(entries, [
    ['/topics/ai-agent', 'AI Agent', ['6c0087', 'a113c0', '22293f']],
    ['/topics/java-backend', 'Java 后端', ['22293f']],
    ['/topics/projects', '个人项目', ['22293f', 'b2ee70']]
  ])
})

test('drafts, removed posts and empty series produce no links', () => {
  const draft = { id: '22293f', editing: true, tags: ['AI Agent', '个人项目'] }
  assert.deepEqual(seriesFor([draft, { id: 'fe3410' }]), [])
  const [only] = seriesFor([draft, { id: 'b2ee70' }])
  assert.equal(only.slug, 'projects')
  assert.deepEqual(only.posts, [{ id: 'b2ee70' }])
  assert.deepEqual(seriesFor([]), [])
})

test('new posts can join multiple series via explicit categories and tags without duplicates', () => {
  const blog = { id: 'new', category: '个人项目', tags: '["mcp", "AI Agent", "Spring Boot", "个人项目"]' }
  const service = { id: 'other', tags: 'Java 后端， SpringBoot' }
  assert.deepEqual(categories(blog), ['个人项目', 'mcp', 'AI Agent', 'Spring Boot'])
  assert.deepEqual(seriesFor([blog, service]).map(item => item.posts), [[blog], [blog, service], [blog]])
  assert.deepEqual(seriesFor([{ id: 'x', category: ['JavaScript'], tags: 'AI' }]), [])
})
