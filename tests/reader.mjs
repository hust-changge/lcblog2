import assert from 'node:assert/strict'
import test from 'node:test'
import { article, checkedImage, publicPosts, pageData, withLabels } from '../B1gchangBlog-Frontend/server/content.mjs'
import { documentHtml, rss, sitemap } from '../B1gchangBlog-Frontend/server/output.mjs'
import { pageMeta, publicPost } from '../B1gchangBlog-Frontend/src/utils/pages.mjs'
import { fallback } from '../B1gchangBlog-Frontend/src/utils/media.mjs'

const record = { id:'abc', editing:false, createTime:'2026-12-19T23:12:34', title:'New article',content:'body' }
test('paging, editing state, updates, withdrawal and mismatched detail',async () => {
  const rows = [{...record,id:'draft',title:'secret',editing:true}, {...record,id:'unknown',editing:null}, record]
  const read = async path => ({ total:rows.length, rows:[rows[Number(path.split('=').pop())-1]] })
  const list = await publicPosts(read)
  assert.deepEqual(list.map(p => p.id),['abc'])
  assert.equal(list[0].content,undefined)
  assert.doesNotMatch(rss(list) + sitemap(list), /draft|secret|unknown/)
  assert.match(rss(list), /19 Dec 2026 15:12:34 GMT/)
  assert.match(list[0].description,/New article/)
  assert.equal(await pageData('/posts/draft',list,() => assert.fail('must not read unlisted post')),null)
  assert.equal(await article('abc',async () => rows[0]),null)
  assert.equal(await article('abc',async () => ({...record,id:'different'})),null)
  assert.equal(await article('abc',async () => null),null)
  rows[2] = {...record,title:'Edited'}
  assert.match(rss(await publicPosts(read)),/Edited/)
  rows[2].editing = true
  assert.deepEqual(await publicPosts(read),[])
  await assert.rejects(publicPosts(async () => ({total:2,rows:[record]})),/Incomplete/)
})

test('labels update with the revision and cannot resurrect an unpublished article',async () => {
  const posts = await withLabels([{...record}],async () => ({...record,tags:'Spring Boot'}))
  assert.match(sitemap(posts),/topics\/java-backend/)
  const edited = await withLabels([{...record,updateTime:'v2'}],async () => ({...record,tags:'MCP'}))
  assert.doesNotMatch(sitemap(edited),/topics\/java-backend/)
  assert.match(sitemap(edited),/topics\/ai-agent/)
  assert.deepEqual(await withLabels([],() => assert.fail()),[])
  assert.deepEqual(await withLabels([{...record}],async () => ({...record,editing:true})),[])
})

test('escape HTML, script data and feed text independently',() => {
  const source = {...record,title:'"&</title><script>alert(1)</script>',description:'</script><img src=x> $&'}
  const meta = pageMeta('/posts/abc',[source],source)
  const result = documentHtml('<title>Old</title><div id="app"></div>',meta,'<article>hello</article>',{detail:source})
  assert.doesNotMatch(result,/<script>alert|<img src=x>/)
  assert.equal(JSON.parse(result.match(/type="application\/json">(.*?)<\/script>/)[1]).detail.title,source.title)
  assert.match(rss([source]),/&amp;&lt;\/title&gt;/)
  assert.equal(pageMeta('/posts/abc',[],null,true).name.robots,'noindex,follow')
  const welcome = publicPost({...record,title:'欢迎来到 B1gchangBlog',content:'B1gchangBlog'})
  assert.equal(welcome.title,'欢迎来到 BigChang')
  assert.equal(welcome.content,'B1gchangBlog')
})

test('missing or broken covers use the brand PNG without probing arbitrary URLs', async () => {
  const cover = '/media/covers/2026/12/21/fdfb2de1-5935-45c8-ae06-164711e09101.png'
  for (const value of [null, 'https://untrusted.test/x.png', 'javascript:alert(1)', '//localhost/admin']) {
    assert.equal(await checkedImage(value,() => assert.fail()),fallback)
  }
  assert.equal(await checkedImage(cover,async () => new Response(null,{status:404})),fallback)
  assert.equal(await checkedImage(cover,async () => new Response(null,{headers:{'content-type':'text/html'}})),fallback)
  assert.equal(await checkedImage(cover,async () => new Response(null,{headers:{'content-type':'image/png'}})),'https://lcaiywh.xyz' + cover)
})

test('posts with matching titles and blurbs have distinct metadata',() => {
  const posts = [publicPost(record), publicPost({...record,id:'xyz'})]
  const first = pageMeta('/posts/abc',posts)
  const second = pageMeta('/posts/xyz',posts)
  assert.notEqual(first.title,second.title)
  assert.notEqual(first.name.description,second.name.description)
})
