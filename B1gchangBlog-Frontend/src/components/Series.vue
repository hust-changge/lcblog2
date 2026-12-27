<script setup>
import { ArrowRight } from 'lucide-vue-next'
import { seriesPath } from '../utils/series.mjs'

defineProps({ items: Array })
</script>

<template>
  <nav v-if="items.length" class="series" aria-label="内容系列">
    <RouterLink v-for="item in items" :key="item.slug" :to="seriesPath(item)">
      <div><strong>{{ item.title }}</strong><small>{{ item.posts.length }} 篇</small><ArrowRight :size="16" aria-hidden="true"/></div>
      <p>{{ item.description }}</p>
    </RouterLink>
  </nav>
</template>
