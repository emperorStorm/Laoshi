<script setup lang="ts">
import type { Work } from '../../content/types'
defineProps<{ work: Work }>()
</script>
<template>
  <section v-if="work.download.status === 'available'" class="work-actions" aria-label="下载">
    <h2 class="drawer-label">下载 <span>DOWNLOADS</span></h2>
    <div class="download-links">
      <a v-for="item in work.download.items" :key="item.url" class="btn btn-primary" :href="item.url" target="_blank" rel="noopener noreferrer" :aria-label="`下载${work.nameZh} ${item.label}`">{{ item.label }} ↓</a>
    </div>
    <p class="drawer-action-note">{{ work.download.note }}</p>
  </section>
  <section v-else class="work-actions work-actions-empty" aria-label="下载状态">
    <p class="download-status">{{ work.download.status === 'soon' ? '安装包准备中' : '暂未提供下载' }}</p>
    <p class="drawer-action-note">{{ work.download.note }}</p>
  </section>
</template>
