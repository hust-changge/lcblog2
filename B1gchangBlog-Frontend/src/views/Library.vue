<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLibrary, dateOf } from '../utils/library'
import { seriesFor, seriesPath } from '../utils/series.mjs'
import { games, gameCollection } from '../utils/projects.mjs'
import { mediaUrl } from '../utils/media.mjs'
import Series from '../components/Series.vue'
import Projects from '../components/Projects.vue'
import PostList from '../components/PostList.vue'
import Status from '../components/Status.vue'
const { posts, topics } = useLibrary()
const route = useRoute()
const series = computed(() => seriesFor(posts.value))
const current = computed(() => series.value.find(item => item.slug === route.params.slug))
const projectSeries = computed(() => series.value.find(item => item.slug === 'projects'))
const years = computed(() => [...new Set(posts.value.map(p=>dateOf(p).slice(0,4)))])
const selection = computed(() => topics.value.find(([name])=>route.query.name===name) || topics.value[0])
</script>
<template>
  <div class="page">
    <template v-if="route.path==='/projects'">
      <h1>项目</h1><Projects/>
      <div class="project-links">
        <RouterLink v-if="projectSeries" class="link" :to="seriesPath(projectSeries)">个人项目 · {{ projectSeries.posts.length }} 篇开发记录 →</RouterLink>
        <a class="link" href="https://github.com/hust-changge?tab=repositories">在 GitHub 查看所有仓库 ↗</a>
      </div>
      <section id="games" class="games">
        <h2>小游戏</h2>
        <p class="games-lead">都是我自己做的原创小游戏，点开就能在浏览器里玩，手机上体验更好。</p>
        <Projects :items="games"/>
        <a class="link" :href="gameCollection" target="_blank" rel="noopener">游戏合集：全部海报和扫码试玩 ↗</a>
      </section>
    </template>
    <template v-else-if="route.path==='/archive'">
      <h1>文章归档</h1>
      <Status>
        <section v-for="year in years" :key="year" class="year">
          <h2>{{ year }}</h2>
          <PostList :items="posts.filter(p=>dateOf(p).startsWith(year))" v-slot="{ post }">
            <img v-if="post.cover" class="archive-cover" :src="mediaUrl(post.cover)" alt="" loading="lazy" decoding="async" width="168" height="96">
          </PostList>
        </section>
      </Status>
    </template>
    <template v-else-if="route.params.slug">
      <RouterLink to="/topics" class="link">← 全部专栏</RouterLink>
      <Status>
        <template v-if="current">
          <header class="series-intro">
            <h1>{{ current.title }}</h1>
            <p>{{ current.description }}</p>
          </header>
          <PostList :items="current.posts"/>
        </template>
        <h1 v-else>专栏未找到</h1>
      </Status>
    </template>
    <template v-else>
      <h1>专栏</h1>
      <Status>
        <Series :items="series"/>
        <div class="library">
          <nav class="topic-list" aria-label="文章主题">
            <RouterLink v-for="[name,list] in topics" :key="name" :to="{path:'/topics',query:{name}}" :class="{chosen:name===selection[0]}">
              {{ name }} <small>{{ list.length }}</small>
            </RouterLink>
          </nav>
          <section><h2>{{ selection[0] }}</h2><PostList :items="selection[1]"/></section>
        </div>
      </Status>
    </template>
  </div>
</template>
