<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { dateOf, posts, topics } from '../utils/library'
import Projects from '../components/Projects.vue'
import PostList from '../components/PostList.vue'
import Status from '../components/Status.vue'
const route = useRoute()
const years = computed(() => [...new Set(posts.value.map(p=>dateOf(p).slice(0,4)))])
const selection = computed(() => topics.value.find(([name])=>route.query.name===name) || topics.value[0])
</script>
<template>
  <div class="page">
    <template v-if="route.path==='/projects'">
      <h1>项目</h1><Projects/>
      <a class="link" href="https://github.com/hust-changge?tab=repositories">在 GitHub 查看所有仓库 ↗</a>
    </template>
    <template v-else-if="route.path==='/archive'">
      <h1>文章归档</h1>
      <Status>
        <section v-for="year in years" :key="year" class="year">
          <h2>{{ year }}</h2>
          <PostList :items="posts.filter(p=>dateOf(p).startsWith(year))"/>
        </section>
      </Status>
    </template>
    <template v-else>
      <h1>专栏</h1>
      <Status>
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
