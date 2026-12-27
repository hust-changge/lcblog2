export const categories = post => {
  const list = [post.category, post.tags].flatMap(v => {
    if (!v) return []
    if (Array.isArray(v)) return v
    try {
      const array = JSON.parse(v)
      if (Array.isArray(array)) return array
    } catch { /* Comma-separated tags are also supported. */ }
    return String(v).split(/[,，;；|]/)
  })
  return [...new Set(list.map(s => String(s).trim()).filter(Boolean))]
}

// Some historical tags are broad (the subscription guide is tagged AI Agent).
// Keep the curated selections for these articles and classify future posts by tags.
const curated = new Set(['6c0087','a113c0','22293f','b2ee70','2296c5','fe3410'])
const series = [
  {
    slug: 'ai-agent', title: 'AI Agent',
    description: '从 Agent Loop 到 MCP，看看 AI 怎样选择工具、执行任务。',
    ids: ['6c0087', 'a113c0', '22293f'],
    tags: ['AI Agent', 'Agent Loop', 'MCP']
  },
  {
    slug: 'java-backend', title: 'Java 后端',
    description: '用 Java 和 Spring Boot 搭建服务，连接前端和数据。',
    ids: ['22293f'],
    tags: ['Java 后端', 'Java后端', 'Spring Boot', 'SpringBoot']
  },
  {
    slug: 'projects', title: '个人项目',
    description: '从自己的需求出发，记录独立开发时遇到的问题和取舍。',
    ids: ['22293f', 'b2ee70'],
    tags: ['个人项目', '独立开发']
  }
]

export const seriesPath = item => '/topics/' + item.slug

export function seriesFor(posts) {
  const published = posts.filter(post => post.id && !post.editing)
    .map(post => ({ post, labels: categories(post).map(tag => tag.toLowerCase()) }))
  return series.map(({ slug, title, description, ids, tags }) => ({
    slug, title, description,
    posts: published.filter(({ post, labels }) =>
      ids.includes(post.id) || (!curated.has(post.id) && tags.some(tag => labels.includes(tag.toLowerCase())))
    ).map(({ post }) => post)
  })).filter(item => item.posts.length)
}
