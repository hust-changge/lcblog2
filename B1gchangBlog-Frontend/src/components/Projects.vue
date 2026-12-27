<script setup>
import { ArrowUpRight, BookOpen, Gamepad2, Zap } from 'lucide-vue-next'
import { projects } from '../utils/projects.mjs'

defineProps({ items: { type: Array, default: () => projects } })
const url = item => item.play || 'https://github.com/hust-changge/' + item.repo
</script>
<template>
  <div class="projects">
    <a v-for="item in items" :key="item.name" :href="url(item)" target="_blank" rel="noopener">
      <div class="project-name">
        <Gamepad2 v-if="item.play" class="bolt"/>
        <BookOpen v-else-if="item.icon === 'book'" class="ink"/><Zap v-else class="bolt"/>
        <h3>{{ item.name }}</h3><ArrowUpRight class="out" :size="18"/>
      </div>
      <p>{{ item.text }}</p>
      <small>{{ item.tech }}<span v-if="item.play" class="play-tag">在线试玩</span></small>
    </a>
  </div>
</template>
