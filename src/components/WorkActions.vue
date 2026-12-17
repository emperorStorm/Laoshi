<script setup lang="ts">
import type { Work } from '../../content/types'
import { formatFileSize } from '../downloads'
defineProps<{ work: Work; compact?: boolean }>()
</script>
<template>
  <section v-if="work.download.status === 'available'" class="work-actions" :class="{ 'is-compact': compact }" aria-label="下载">
    <h2 v-if="!compact" class="drawer-label">下载 <span>DOWNLOADS</span></h2>
    <div class="download-links">
      <a v-for="item in work.download.items" :key="item.url" class="download-link" :href="item.url" target="_blank" rel="noopener noreferrer" :aria-label="`下载${work.nameZh} ${item.label}，${formatFileSize(item.size)}，在新窗口打开`">
        <span class="download-text"><span class="download-label">{{ item.label }}</span><span class="download-meta">{{ formatFileSize(item.size) }}</span></span>
        <span class="download-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14m0 0 6-6m-6 6-6-6"/></svg></span>
      </a>
    </div>
    <p v-if="!compact" class="drawer-action-note">{{ work.download.note }}</p>
    <ul v-if="!compact && work.download.items.some(item => item.hint)" class="download-hints">
      <li v-for="item in work.download.items.filter(item => item.hint)" :key="item.url"><strong>{{ item.label }}</strong>{{ item.hint }}</li>
    </ul>
  </section>
</template>
