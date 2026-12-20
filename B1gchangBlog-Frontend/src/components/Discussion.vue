<script setup>
import { onMounted, ref } from 'vue'
import { getTwikooEnvId, loadTwikoo } from '../utils/twikoo'
const issue = ref('')
onMounted(async () => {
  try {
    const api = await loadTwikoo()
    await api.init({envId:getTwikooEnvId(),el:'#comments',path:location.pathname})
  } catch { issue.value = '评论暂未开放' }
})
</script>
<template>
  <div id="comments"><p v-if="issue" class="muted">{{ issue }}，可以通过 <a class="link" href="mailto:18872617747@163.com">邮件</a> 联系我。</p></div>
</template>
