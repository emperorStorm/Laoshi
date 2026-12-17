<script setup lang="ts">
import { works } from '../../content/works'
import WorkContent from '../components/WorkContent.vue'
import WorkActions from '../components/WorkActions.vue'
import { useSeo } from '../seo'
const props = defineProps<{ slug: string }>()
const work = works.find(work => work.slug === props.slug)!
const download = work.download
const shareImage = { src: `/og/${work.slug}.png`, width: 1200, height: 630, alt: `${work.nameZh} · ${work.tagline}` }
useSeo(work.nameZh, work.summary, `/work/${work.slug}/`, false, {
  image: shareImage,
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: work.nameZh,
    alternateName: work.nameEn,
    description: work.summary,
    softwareVersion: work.version,
    applicationCategory: work.categoryLabel,
    operatingSystem: work.platforms.join('、'),
    url: __SITE_URL__ ? `${__SITE_URL__}/work/${work.slug}/` : undefined,
    image: __SITE_URL__ ? `${__SITE_URL__}${shareImage.src}` : undefined
  }
})
</script>
<template>
  <article class="container work-page" :style="{ '--accent': work.accent, '--accent-soft': work.accentSoft }">
    <RouterLink class="back-link" to="/#works">← 返回全部作品</RouterLink>
    <header class="work-page-head">
      <img :src="work.logo" :alt="work.logoAlt" width="84" height="84">
      <div><p class="section-kicker">{{ work.categoryLabel }} · v{{ work.version }}</p><h1>{{ work.nameZh }}</h1><p class="work-subtitle">{{ work.nameEn }} · {{ work.tagline }}</p></div>
    </header>
    <div class="work-layout">
      <div class="work-main"><WorkContent :work="work" /></div>
      <aside v-if="download.status === 'available'" class="work-download" aria-label="下载安装包"><WorkActions class="is-sidebar" :work="work" /></aside>
    </div>
    <p v-if="download.status !== 'available'" class="work-download-status">{{ download.status === 'soon' ? '安装包准备中' : '暂未提供下载' }}：{{ download.note }}</p>
  </article>
</template>
