<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { works } from '../../content/works'
import WorkCard from '../components/WorkCard.vue'
import AboutSection from '../components/AboutSection.vue'
import { useSeo } from '../seo'
import { formatFileSize } from '../downloads'
import { fetchStats, type StatsSummary } from '../stats'
useSeo('个人软件作品集', '师说 Laoshi 是学习、实践与分享中的个人软件作品集，收录课思库、智链中枢、岁岁时光、岁音、岁岁食光小厨房、岁影与滑溜溜。终身求知，以诚对话。', '/')
const active = ref('all')
const filters = [{ key: 'all', label: '全部' }, { key: 'desktop', label: '桌面端' }, { key: 'mobile', label: '移动端' }, { key: 'service', label: 'Web 服务' }]
const filtered = computed(() => works.filter(work => active.value === 'all' || work.category === active.value))
const downloadable = computed(() => works.flatMap(work => work.download.status === 'available' ? [{ work, items: work.download.items }] : []))
const stats = ref<StatsSummary | null>(null)
onMounted(async () => { stats.value = await fetchStats() })
const platforms = new Set(works.flatMap(work => work.platforms).filter(platform => platform !== 'API').map(platform => platform.startsWith('Web') ? 'Web' : platform)).size
</script>
<template>
  <section class="hero" aria-labelledby="hero-title">
    <div class="container hero-grid">
      <div class="hero-copy">
        <p class="hero-eyebrow">LAOSHI · 个人软件作品集</p>
        <h1 id="hero-title">终身<span class="hero-accent">求知</span>，<br>以诚<span class="hero-accent">对话</span>。</h1>
        <p class="hero-lead">在实践中学习，把所学做成作品；在交流中分享，让想法与理解相遇。</p>
        <div class="hero-actions"><a class="btn btn-primary" href="#works">浏览作品</a></div>
        <dl class="hero-stats">
          <div><dt>作品</dt><dd>{{ works.length }}</dd></div>
          <div><dt>覆盖平台</dt><dd>{{ platforms }}</dd></div>
          <div><dt>本地优先</dt><dd>{{ works.filter(work => work.localFirst).length }}</dd></div>
        </dl>
      </div>
      <aside class="hero-aside" aria-label="师说题记">
        <div class="hero-aside-rule" aria-hidden="true"></div>
        <p class="hero-vertical"><span>学无止境</span><span>彼此为师</span></p>
        <img class="hero-seal" src="/brand/laoshi-mark.svg" alt="师说印记" width="88" height="88">
        <p class="hero-aside-note">EST. 2026 · LEARN & SHARE</p>
      </aside>
    </div>
    <div class="container hero-foot"><span>Keep learning. Connect through dialogue.</span><span v-if="stats" class="visit-stats">今日 {{ stats.todayViews }} 次浏览 · 累计 {{ stats.totalVisitors }} 位访客</span><span>向下浏览 ↓</span></div>
  </section>
  <section id="works" class="section works" aria-labelledby="works-title">
    <div class="container">
      <header class="section-head">
        <span class="section-no" aria-hidden="true">01</span>
        <div class="section-title-group"><p class="section-kicker">SELECTED WORKS</p><h2 id="works-title">作品</h2></div>
        <p class="section-desc">{{ works.length }} 件作品，覆盖桌面、移动与 Web 服务。每一件都从一个真实的小问题开始。</p>
      </header>
      <div class="works-toolbar">
        <div class="filters" role="group" aria-label="按形态筛选作品">
          <button v-for="filter in filters" :key="filter.key" class="filter" :class="{ 'is-active': active === filter.key }" type="button" :aria-pressed="active === filter.key" @click="active = filter.key">{{ filter.label }} <span>{{ works.filter(work => filter.key === 'all' || work.category === filter.key).length }}</span></button>
        </div>
        <p class="filter-status" aria-live="polite">显示 {{ filtered.length }} 件作品</p>
      </div>
      <div class="works-grid"><WorkCard v-for="work in filtered" :key="work.slug" :work="work" :index="works.indexOf(work)" /></div>
    </div>
  </section>
  <section v-if="downloadable.length" id="downloads" class="section downloads" aria-labelledby="downloads-title">
    <div class="container">
      <header class="section-head">
        <span class="section-no" aria-hidden="true">02</span>
        <div class="section-title-group"><p class="section-kicker">DOWNLOADS</p><h2 id="downloads-title">下载</h2></div>
        <p class="section-desc">可直接获取的安装包，按平台选择。</p>
      </header>
      <div class="ledger-wrap">
        <table class="ledger">
          <thead><tr><th scope="col">作品</th><th scope="col">平台与文件</th><th scope="col">版本</th></tr></thead>
          <tbody>
            <tr v-for="{ work, items } in downloadable" :key="work.slug">
              <td data-label="作品"><RouterLink class="ledger-product" :to="`/work/${work.slug}/`"><img :src="work.logo" alt="" width="34" height="34" loading="lazy"><span><strong>{{ work.nameZh }}</strong><em>{{ work.nameEn }}</em></span></RouterLink></td>
              <td data-label="平台与文件"><div class="ledger-actions"><a v-for="item in items" :key="item.url" class="ledger-link" :href="item.url" target="_blank" rel="noopener noreferrer" :aria-label="`下载${work.nameZh} ${item.label}，${formatFileSize(item.size)}，在新窗口打开`">{{ item.label }} · {{ formatFileSize(item.size) }} ↓</a></div></td>
              <td data-label="版本"><span class="ledger-version">v{{ work.version }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="section-note">安装包由本站直接提供；未列出的作品暂未提供下载。</p>
    </div>
  </section>
  <AboutSection />
</template>
