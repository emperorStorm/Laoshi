import { useHead } from '@unhead/vue'

export const defaultShareImage = {
  src: '/og/laoshi.png',
  width: 1200,
  height: 630,
  alt: '师说 Laoshi 个人软件作品集'
}

export type ShareImage = typeof defaultShareImage

interface SeoOptions {
  image?: ShareImage
  jsonLd?: Record<string, unknown>
}

export function useSeo(title: string, description: string, path: string, noindex = false, options: SeoOptions = {}) {
  const canonical = __SITE_URL__ ? `${__SITE_URL__}${path}` : ''
  const image = options.image ?? defaultShareImage
  const imageUrl = canonical ? `${__SITE_URL__}${image.src}` : ''
  useHead({
    title: `${title} · 师说 Laoshi`,
    meta: [
      { name: 'description', content: description },
      { property: 'og:title', content: `${title} · 师说 Laoshi` },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'zh_CN' },
      { name: 'twitter:card', content: 'summary_large_image' },
      ...(canonical ? [{ property: 'og:url', content: canonical }] : []),
      ...(imageUrl ? [
        { property: 'og:image', content: imageUrl },
        { property: 'og:image:width', content: String(image.width) },
        { property: 'og:image:height', content: String(image.height) },
        { property: 'og:image:alt', content: image.alt },
        { name: 'twitter:image', content: imageUrl },
        { name: 'twitter:image:alt', content: image.alt },
      ] : []),
      ...(noindex ? [{ name: 'robots', content: 'noindex, nofollow' }] : []),
    ],
    link: canonical ? [{ rel: 'canonical', href: canonical }] : [],
    script: options.jsonLd ? [{ type: 'application/ld+json', innerHTML: JSON.stringify(options.jsonLd) }] : [],
  })
}
