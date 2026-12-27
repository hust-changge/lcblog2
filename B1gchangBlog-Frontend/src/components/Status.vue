<script setup>
import { useLibrary } from '../utils/library'
const { error, loading, loadPosts, posts } = useLibrary()
</script>
<template>
  <p v-if="loading" role="status">正在加载文章…</p>
  <p v-else-if="error" role="alert">无法读取文章。<button class="link" @click="loadPosts">重试</button></p>
  <p v-else-if="!posts.length" class="muted">还没有发布文章。</p>
  <slot v-else />
</template>
