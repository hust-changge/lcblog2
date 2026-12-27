export const site = 'https://lcaiywh.xyz'
export const edge = 'https://assets.lcaiywh.xyz/blog'
const oss = 'https://b1gchangblog-images.oss-cn-shanghai.aliyuncs.com'
const upload = /^\/media\/(?:images|covers|talks)\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9-]{36}\.(?:jpg|jpeg|gif|png|webp|avif|mp4|webm)$/
const asset = /^\/assets\/[\w.-]+\.(?:jpg|jpeg|gif|png|webp|avif|svg|mp4|webm)$/

function localPath(value) {
  if (typeof value !== 'string') return ''
  if (value.startsWith(oss + '/')) value = '/media' + value.slice(oss.length)
  else if (value.startsWith(site + '/')) value = value.slice(site.length)
  else if (value.startsWith(edge + '/')) value = value.slice(edge.length)
  return upload.test(value) || asset.test(value) || /^\/(?:avatar|desk)\.svg(?:\?v=\d+)?$/.test(value) ? value : ''
}

export const video = value => /\.(mp4|webm)$/.test(localPath(value))
export const fallback = site + '/bigchang-card.png'
export function shareImage(cover) {
  const path = localPath(cover)
  return upload.test(path) && !video(path) ? site + path : fallback
}

export function mediaUrl(value) {
  const path = localPath(value)
  return path && typeof location !== 'undefined' && location.origin === site ? edge + path : value
}

export function recoverMedia({target}) {
  if (!['IMG','VIDEO'].includes(target.tagName) || !target.src.startsWith(edge + '/')) return
  const path = localPath(target.src)
  if (path) target.src = path
}

export function enhanceMedia(root) {
  for (const node of root.querySelectorAll('img[src],a[href]')) {
    const key = node.tagName === 'IMG' ? 'src' : 'href'
    const src = node.getAttribute(key)
    if (video(src) && (key === 'src' || node.parentElement?.childNodes.length === 1)) {
      const player = document.createElement('video')
      Object.assign(player, { controls:true, playsInline:true, preload:'metadata', src:mediaUrl(src) })
      player.style.maxWidth = '100%'
      node.replaceWith(player)
    } else node.setAttribute(key,mediaUrl(src))
  }
}
