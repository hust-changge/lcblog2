<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { mediaUrl, video } from '../utils/media.mjs'
import { useLibrary } from '../utils/library'
import { updateHead } from '../router'
import * as api from '../api'
import Discussion from '../components/Discussion.vue'
const route = useRoute()
const name = route.name
const path = route.path
const loading = ref(false)
const failed = ref(false)
const { initial, posts } = useLibrary()
const data = ref(initial.path === route.path ? initial.detail : null)
const page = ref(1)
const id = encodeURIComponent(route.params.id || '')
const sources = {
  关于: api.fetchAboutAnimeList, 更新日志:api.fetchLogs,
  说说:()=>api.fetchTalks(page.value,10), 说说详情:()=>api.fetchTalkById(id),
  相册:api.fetchAlbums, 相册详情:()=>api.fetchAlbumById(id), 友链:api.fetchLinks
}
function photos(images) {
  if (Array.isArray(images)) return images
  try { const urls=JSON.parse(images);return Array.isArray(urls)?urls:[] } catch {return []}
}
async function load() {
  if (!sources[name]) return
  failed.value = false
  loading.value = true
  try {
    const response = await sources[name]()
    if(response.code !== 200) throw Error()
    data.value = response.data
    if (id && route.path === path) updateHead(path,posts.value,data.value)
  } catch {failed.value = true}
  finally {loading.value = false}
}
onMounted(() => { if (!data.value) load() })
</script>
<template>
  <div class="page extra">
    <h1>{{ data?.title || name }}</h1>
    <section v-if="name==='关于'" class="prose">
      <p>你好，我是刘畅，也叫 BigChang，来自华中科技大学。</p>
      <p>我在学习 Java 后端开发，关注 Spring、数据库、缓存和消息队列，也在探索 RAG、MCP 和多智能体协作。写代码之外，我喜欢健身、打瓦和 CS。</p>
      <p><a href="https://github.com/hust-changge">GitHub</a>　<a href="mailto:18872617747@163.com">18872617747@163.com</a></p>
      <template v-if="data?.length"><h2>追番</h2><div class="photos"><img v-for="item in data" :key="item.id" :src="mediaUrl(item.imageUrl)" :alt="item.title || item.name"></div></template>
    </section>
    <Discussion v-else-if="name==='留言'"/>
    <p v-else-if="!sources[name]"><RouterLink class="link" to="/">返回首页</RouterLink></p>
    <p v-else-if="loading">加载中…</p>
    <p v-else-if="failed">加载失败。<button class="link" @click="load">重试</button></p>
    <p v-else-if="!data || data.length===0 || data.rows?.length===0" class="muted">暂时没有内容。</p>
    <template v-else-if="name==='友链'">
      <section v-for="group in data" :key="group.classId">
        <h2>{{ group.className }}</h2>
        <template v-for="site in group.linkList" :key="site.id">
          <a v-if="/^https?:\/\//i.test(site.link)" class="friend" :href="site.link" target="_blank" rel="noopener">
            <img v-if="site.avatar" :src="mediaUrl(site.avatar)" width="42" height="42" alt="">
            <div><h3>{{ site.name }} ↗</h3><p>{{ site.descr }}</p></div>
          </a>
        </template>
      </section>
    </template>
    <div v-else-if="name==='相册'" class="photos">
      <RouterLink v-for="album in data" :key="album.id" :to="'/albums/'+album.id">
        <img v-if="album.coverImages?.length" :src="mediaUrl(album.coverImages[0])" alt="">
        <h3>{{ album.title }}</h3><p>{{ album.description }}</p>
      </RouterLink>
    </div>
    <template v-else-if="name==='相册详情'">
      <p>{{ data.description }}</p>
      <div class="photos"><template v-for="photo in data.photos?.filter(p => /^(https?:\/\/|\/(?!\/))/i.test(p.imageUrl))" :key="photo.id">
        <video v-if="video(photo.imageUrl)" :src="mediaUrl(photo.imageUrl)" controls playsinline preload="metadata"/>
        <a v-else :href="mediaUrl(photo.imageUrl)" target="_blank" rel="noopener"><img :src="mediaUrl(photo.imageUrl)" :alt="photo.caption || '照片'">{{ photo.caption }}</a></template></div>
    </template>
    <template v-else-if="name==='更新日志'">
      <section v-for="log in data" :key="log.id"><time>{{ log.date }}</time><h2>{{ log.version }}</h2><ul><li v-for="change in log.changes" :key="change">{{ change }}</li></ul></section>
    </template>
    <template v-else>
      <article v-for="talk in data.rows || [data]" :key="talk.id" class="note">
        <RouterLink class="link" :to="'/talks/'+talk.id">{{ talk.createdAt?.replace('T',' ') }}</RouterLink>
        <p>{{ talk.content }}</p>
        <div class="photos"><template v-for="url in photos(talk.images)" :key="url"><video v-if="video(url)" :src="mediaUrl(url)" controls playsinline preload="metadata"/><img v-else :src="mediaUrl(url)" alt="说说配图" loading="lazy"></template></div>
      </article>
      <div v-if="data.total>10" class="pager">
        <button :disabled="page===1" @click="page--;load()">上一页</button>{{ page }}
        <button :disabled="page*10>=data.total" @click="page++;load()">下一页</button>
      </div>
      <Discussion v-if="name==='说说详情'"/>
    </template>
  </div>
</template>

<style scoped>
.photos video {max-width:100%;height:auto}
</style>
