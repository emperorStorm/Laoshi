<script setup lang="ts">
import type { Work } from '../../content/types'
defineProps<{ work: Work; compact?: boolean }>()
</script>
<template>
  <div class="work-content" :class="{ 'is-compact': compact }">
    <section class="drawer-section"><p class="drawer-summary">{{ work.summary }}</p></section>
    <template v-if="compact">
      <section class="drawer-section"><h2 class="drawer-label">关键词 <span>TAGS</span></h2><ul class="chip-list"><li v-for="tag in work.featureTags" :key="tag">{{ tag }}</li></ul></section>
      <section v-if="work.shots.length" class="drawer-section"><h2 class="drawer-label">界面一览 <span>PREVIEW</span></h2><div class="shot-list"><figure v-for="shot in work.shots.slice(0, 1)" :key="shot.src"><img :src="shot.src" :alt="shot.alt" :width="shot.width" :height="shot.height" loading="lazy" decoding="async"><figcaption>{{ shot.alt }}</figcaption></figure></div></section>
    </template>
    <template v-else>
      <section class="drawer-section"><h2 class="drawer-label">能力清单 <span>CAPABILITIES</span></h2><ol class="capability-list"><li v-for="(feature, index) in work.features" :key="feature"><span>{{ String(index + 1).padStart(2, '0') }}</span><p>{{ feature }}</p></li></ol></section>
      <div class="drawer-meta-grid"><section><h2 class="drawer-label">平台与形态 <span>PLATFORMS</span></h2><ul class="chip-list"><li v-for="platform in work.platforms" :key="platform">{{ platform }}</li></ul><p class="drawer-local">{{ work.localFirst ? '本地优先：核心数据默认保存在自己的设备上。' : '需要服务端支持：数据与能力由作品自身的服务提供。' }}</p></section><section><h2 class="drawer-label">技术栈 <span>STACK</span></h2><p class="stack-line">{{ work.stack.join(' · ') }}</p></section></div>
      <section v-if="work.shots.length" class="drawer-section"><h2 class="drawer-label">界面一览 <span>PREVIEW</span></h2><div class="shot-list"><figure v-for="shot in work.shots" :key="shot.src"><img :src="shot.src" :alt="shot.alt" :width="shot.width" :height="shot.height" loading="lazy" decoding="async"><figcaption>{{ shot.alt }}</figcaption></figure></div></section>
    </template>
  </div>
</template>
