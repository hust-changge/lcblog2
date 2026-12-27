<script setup>
import { Pin, Star } from 'lucide-vue-next'
import { postUrl, dateOf, categories } from '../utils/library'
defineProps({ items:Array })
</script>
<template>
  <article class="post-row" v-for="p in items" :key="p.id">
    <slot :post="p"/>
    <div class="post-heading">
      <h3><RouterLink :to="postUrl(p)">{{ p.title }}</RouterLink>
        <span class="badge" v-if="p.pinned"><Pin :size="13"/>置顶</span>
        <span class="badge" v-else-if="p.featured"><Star :size="13"/>推荐</span>
      </h3>
      <time :datetime="dateOf(p)">{{ dateOf(p) }}</time>
    </div>
    <p v-if="p.description">{{ p.description }}</p>
    <div class="tags" v-if="categories(p).length"><RouterLink v-for="tag in categories(p)" :key="tag" :to="{path:'/topics', query:{name:tag}}"># {{ tag }}</RouterLink></div>
  </article>
</template>
