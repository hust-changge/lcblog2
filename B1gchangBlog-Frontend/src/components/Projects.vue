<script setup>
import { ArrowUpRight, BookOpen, Zap } from 'lucide-vue-next'
import { projects } from '../utils/library'
</script>
<template>
  <div class="projects">
    <a v-for="item in projects" :key="item.repo" :href="'https://github.com/hust-changge/'+item.repo" target="_blank" rel="noopener">
      <div class="project-name">
        <BookOpen v-if="item.icon === 'book'" class="ink"/><Zap v-else class="bolt"/>
        <h3>{{ item.name }}</h3><ArrowUpRight class="out" :size="18"/>
      </div>
      <p>{{ item.text }}</p>
      <small>{{ item.tech }}</small>
    </a>
  </div>
</template>
