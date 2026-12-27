<script setup>
import { computed } from 'vue'
import { Github, Mail, Rss, ArrowRight } from 'lucide-vue-next'
import { useLibrary } from '../utils/library'
import { seriesFor } from '../utils/series.mjs'
import { games } from '../utils/projects.mjs'
import { mediaUrl } from '../utils/media.mjs'
import Series from '../components/Series.vue'
import Projects from '../components/Projects.vue'
import PostList from '../components/PostList.vue'
import Status from '../components/Status.vue'
const { posts, topics } = useLibrary()
const recent = computed(() => [...posts.value].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)).slice(0,5))
const series = computed(() => seriesFor(posts.value))
const hasTopics = computed(() => topics.value.some(([name]) => name !== '随笔'))
</script>
<template>
  <section class="hero">
    <div>
      <h1>你好，我是 BigChang<span class="ink">.</span></h1>
      <p>我是刘畅，来自华中科技大学。<br>这里记录我对 Java 后端、AI Agent 和独立开发的探索。</p>
      <div class="social">
        <a href="https://github.com/hust-changge" target="_blank" rel="noopener"><Github/>GitHub</a>
        <a href="mailto:18872617747@163.com"><Mail/>Email</a>
        <a href="/rss.xml"><Rss/>RSS</a>
      </div>
    </div>
    <img :src="mediaUrl('/desk.svg')" width="354" height="232" alt="">
  </section>
  <section class="home-block">
    <div class="section-head"><h2>最新文章</h2><RouterLink to="/archive">全部文章 <ArrowRight :size="16"/></RouterLink></div>
    <Status><PostList :items="recent"/></Status>
  </section>
  <section class="home-block" v-if="series.length || hasTopics">
    <div class="section-head"><h2>技术专栏</h2><RouterLink to="/topics">全部专栏 <ArrowRight :size="16"/></RouterLink></div>
    <Series :items="series"/>
    <div class="topic-list" v-if="hasTopics"><RouterLink v-for="[name, list] in topics.slice(0,6)" :to="{path:'/topics',query:{name}}" :key="name">{{ name }} <small>{{ list.length }}</small></RouterLink></div>
  </section>
  <section class="home-block">
    <div class="section-head"><h2>精选项目</h2><a href="https://github.com/hust-changge?tab=repositories" target="_blank" rel="noopener">更多项目 <ArrowRight :size="16"/></a></div>
    <Projects/>
  </section>
  <section class="home-block">
    <div class="section-head"><h2>小游戏试玩</h2><RouterLink to="/projects#games">全部游戏 <ArrowRight :size="16"/></RouterLink></div>
    <Projects :items="games.slice(0,4)"/>
  </section>
</template>
