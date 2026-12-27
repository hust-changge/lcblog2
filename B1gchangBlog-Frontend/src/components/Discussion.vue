<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { request } from '../api'

const path = useRoute().path.replace(/\/+$/, '') || '/'
const comments = ref([])
const ready = ref(false)
const loading = ref(true)
const issue = ref('')
const message = ref('')
const submitting = ref(false)
const replying = ref(null)
const form = reactive({ author:'', email:'', website:'', content:'', homepage:'' })

// Keep nested conversations in arrival order under the original comment.
const threads = computed(() => {
  const byId = new Map(comments.value.map(item => [item.id, item]))
  const roots = new Map(comments.value.filter(item => !byId.has(item.parentId))
    .map(item => [item.id, { ...item, replies:[] }]))
  for (const item of comments.value) {
    const parent = byId.get(item.parentId)
    if (!parent) continue
    let root = parent
    const seen = new Set()
    while (byId.has(root.parentId) && !seen.has(root.id)) {
      seen.add(root.id)
      root = byId.get(root.parentId)
    }
    roots.get(root.id)?.replies.push({ ...item, replyTo:parent.author })
  }
  return [...roots.values()]
})

onMounted(async () => {
  try {
    const saved = JSON.parse(localStorage.getItem('comment-author') || '{}')
    for (const key of ['author', 'email', 'website']) {
      if (typeof saved?.[key] === 'string') form[key] = saved[key]
    }
  } catch { /* Browser storage is optional. */ }
  ready.value = true
  try {
    const response = await request('GET', '/api/comment/list?path=' + encodeURIComponent(path))
    if (response.code !== 200) throw Error()
    comments.value = response.data || []
  } catch { issue.value = '留言暂时加载不出来' }
  finally { loading.value = false }
})

async function submit() {
  if (submitting.value) return
  submitting.value = true
  message.value = ''
  try {
    const response = await request('POST', '/api/comment/add', {
      ...form, path, parentId:replying.value?.id
    })
    if (response.code !== 200) {
      message.value = response.message || '提交失败'
      return
    }
    try {
      const { author, email, website } = form
      localStorage.setItem('comment-author', JSON.stringify({ author, email, website }))
    } catch { /* The comment has already been submitted. */ }
    form.content = ''
    replying.value = null
    message.value = '收到啦，审核通过后就会显示。'
  } catch { message.value = '提交失败，稍后再试' }
  finally { submitting.value = false }
}
</script>
<template>
  <section id="comments" class="discussion">
    <h2>{{ path==='/comments' ? '最新留言' : '留言' }} <small v-if="comments.length">{{ comments.length }}</small></h2>
    <p v-if="issue" class="muted">{{ issue }}，可以通过 <a class="link" href="mailto:18872617747@163.com">邮件</a> 联系我。</p>
    <form v-if="ready" class="comment-form" @submit.prevent="submit">
      <p v-if="replying" class="replying">回复 {{ replying.author }} <button type="button" class="link" @click="replying=null">取消</button></p>
      <div class="comment-fields">
        <input v-model="form.author" required maxlength="40" placeholder="昵称（必填）" autocomplete="nickname">
        <input v-model="form.email" type="email" maxlength="190" placeholder="邮箱（选填，不公开）" autocomplete="email">
        <input v-model="form.website" type="url" maxlength="200" placeholder="网址（选填）" autocomplete="url">
      </div>
      <input v-model="form.homepage" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
      <textarea v-model="form.content" required maxlength="2000" rows="4" placeholder="说点什么吧，留言审核后显示"></textarea>
      <div class="comment-actions">
        <span class="muted" role="status">{{ message }}</span>
        <button class="send" :disabled="submitting">{{ submitting ? '提交中…' : '提交留言' }}</button>
      </div>
    </form>
    <p v-else class="muted">留言需要启用 JavaScript，也可以通过 <a class="link" href="mailto:18872617747@163.com">邮件</a> 联系我。</p>
    <p v-if="!loading && !issue && !comments.length" class="muted">还没有留言，来抢沙发吧。</p>
    <ol class="comment-list">
      <li v-for="item in threads" :key="item.id">
        <article class="comment">
          <header>
            <a v-if="/^https?:\/\//i.test(item.website)" :href="item.website" target="_blank" rel="noopener nofollow ugc">{{ item.author }}</a>
            <b v-else>{{ item.author }}</b>
            <span v-if="item.owner" class="owner-tag">博主</span>
            <time>{{ item.createdAt }}</time>
            <button type="button" class="link" @click="replying=item">回复</button>
          </header>
          <p>{{ item.content }}</p>
        </article>
        <ol v-if="item.replies.length" class="comment-replies">
          <li v-for="reply in item.replies" :key="reply.id">
            <article class="comment">
              <header>
                <a v-if="/^https?:\/\//i.test(reply.website)" :href="reply.website" target="_blank" rel="noopener nofollow ugc">{{ reply.author }}</a>
                <b v-else>{{ reply.author }}</b>
                <span v-if="reply.owner" class="owner-tag">博主</span>
                <span v-if="reply.parentId!==item.id" class="muted">回复 {{ reply.replyTo }}</span>
                <time>{{ reply.createdAt }}</time>
                <button type="button" class="link" @click="replying=reply">回复</button>
              </header>
              <p>{{ reply.content }}</p>
            </article>
          </li>
        </ol>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.discussion {margin-top:48px}
.discussion h2 {margin-bottom:18px}
.discussion h2 small {color:var(--muted);font-size:15px;font-weight:500}
.comment-form {display:grid;gap:12px;margin-bottom:30px}
.comment-fields {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.comment-form input,.comment-form textarea {width:100%;min-width:0;padding:10px 13px;border:1px solid var(--rule);border-radius:9px;background:var(--paper);font:inherit;color:inherit}
.comment-form textarea {resize:vertical;min-height:96px}
.comment-form input:focus,.comment-form textarea:focus {outline:none;border-color:var(--accent)}
.comment-form .trap {position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.comment-actions {display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:14px}
.send {background:var(--accent);color:#fff;padding:9px 20px;border-radius:9px;font-weight:600}
.send:hover {color:#fff;opacity:.9}
.replying {font-size:14px;color:var(--muted)}
.comment-list,.comment-replies {list-style:none;padding:0;margin:0}
.comment-list>li {padding:18px 0;border-top:1px solid var(--rule)}
.comment-replies {margin:12px 0 0 22px;padding-left:16px;border-left:2px solid var(--rule);display:grid;gap:14px}
.comment header {display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px;margin-bottom:6px}
.comment header time {color:var(--muted);font-size:13px}
.comment header button {margin-left:auto;font-size:13px}
.comment p {white-space:pre-wrap;word-break:break-word;font-size:15px}
.owner-tag {font-size:12px;padding:1px 7px;border-radius:6px;background:var(--soft);color:var(--accent)}
@media (max-width:640px) {
  .comment-fields {grid-template-columns:1fr}
}
</style>
