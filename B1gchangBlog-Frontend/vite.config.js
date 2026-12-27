import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 本地访问 Twikoo 云函数：浏览器直连会 CORS，走同源代理转发
const twikooProxy = {
  '/twikoo-proxy': {
    target: 'http://127.0.0.1:18080',
    changeOrigin: true,
    secure: true,
    rewrite: (path) => {
      const p = path.replace(/^\/twikoo-proxy/, '')
      return p || '/'
    }
  }
}

const proxy = {
  '/api': {
    target: 'http://127.0.0.1:18080',
    changeOrigin: true,
    rewrite: path => path.replace(/^\/api/, '')
  },
  ...twikooProxy
}

// https://vitejs.dev/config/
export default defineConfig(({mode}) => ({
  plugins: [vue()],
  base: mode === 'edge' ? './' : '/',
  ssr: { noExternal:[/.*/], format:'esm' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: { proxy },
  preview: { proxy }
}))
