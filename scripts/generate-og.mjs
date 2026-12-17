import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { works } from '../content/works.ts'

const root = process.cwd()
const outDir = resolve(root, 'public/og')
await mkdir(outDir, { recursive: true })

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

function imageDataUrl(path) {
  const full = resolve(root, 'public', path.slice(1))
  const ext = path.split('.').pop().toLowerCase()
  const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : 'image/svg+xml'
  return readFile(full).then(data => `data:${mime};base64,${data.toString('base64')}`)
}

function pageHtml({ eyebrow, title, subtitle, footer, logo, accent, background, meta = [] }) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box} html,body{margin:0;width:1200px;height:630px;overflow:hidden}
    body{background:${background || '#f5efe3'};color:#211d18;font-family:"Songti SC","Noto Serif SC","STSong","SimSun","Arial Unicode MS",serif;position:relative}
    body:before{content:"";position:absolute;inset:0;background:radial-gradient(600px 360px at 100% 0%,rgba(255,255,255,.65),transparent 70%)}
    .wrap{position:relative;height:100%;padding:70px 76px 58px;display:flex;flex-direction:column}
    .top{display:flex;align-items:center;justify-content:space-between;font:11px/1.5 ui-monospace,Menlo,monospace;letter-spacing:.2em;color:#756c5f;text-transform:uppercase}
    .brand{display:flex;align-items:center;gap:12px;font:600 20px/1 "Songti SC","STSong","SimSun","Arial Unicode MS",serif;letter-spacing:.08em;color:#211d18;text-transform:none}
    .brand img{width:38px;height:38px;border-radius:7px}
    .main{flex:1;display:flex;align-items:center;gap:64px;padding-top:24px}
    .copy{flex:1;min-width:0}
    .logo{width:116px;height:116px;padding:18px;background:#fffaf0;border:1px solid rgba(33,29,24,.12);border-radius:24px;object-fit:contain;margin-bottom:28px}
    .kicker{font:12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.18em;color:${accent || '#b33a2b'};text-transform:uppercase;margin-bottom:16px}
    h1{font-size:76px;line-height:1.15;margin:0;font-weight:600;letter-spacing:.02em}
    .sub{margin:22px 0 0;font-size:25px;line-height:1.6;color:#5c5448;max-width:860px}
    .meta{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
    .meta span{font:12px/1.5 ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#5c5448;border:1px solid rgba(33,29,24,.18);border-radius:4px;padding:7px 11px;background:rgba(251,247,238,.65)}
    .foot{display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(33,29,24,.16);padding-top:18px;font:12px/1.5 ui-monospace,Menlo,monospace;letter-spacing:.1em;color:#756c5f}
    .rule{position:absolute;right:76px;top:186px;width:6px;height:150px;background:${accent || '#b33a2b'};opacity:.75}
  </style></head><body><div class="wrap">
    <div class="top"><div class="brand"><img src="${logo}">师说 · Laoshi</div><span>个人软件作品集</span></div>
    <div class="main"><div class="copy">${eyebrow ? `<div class="kicker">${eyebrow}</div>` : ''}<img class="logo" src="${logo}"><h1>${escapeHtml(title)}</h1><p class="sub">${escapeHtml(subtitle)}</p>${meta.length ? `<div class="meta">${meta.map(item => `<span>${escapeHtml(item)}</span>`).join('')}</div>` : ''}</div></div>
    <div class="rule"></div>
    <div class="foot"><span>${escapeHtml(footer)}</span><span>终身求知 · 以诚对话</span></div>
  </div></body></html>`
}

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })

const homeLogo = await imageDataUrl('/brand/laoshi-mark.svg')
const homeHtml = pageHtml({
  eyebrow: 'LAOSHI · PORTFOLIO',
  title: '终身求知，以诚对话。',
  subtitle: `七件软件作品，覆盖桌面、移动与 Web 服务。`,
  footer: `${works.length} 件作品 · laoshi.chat`,
  logo: homeLogo
})
await page.setContent(homeHtml, { waitUntil: 'load' })
await page.screenshot({ path: resolve(outDir, 'laoshi.png') })

for (const work of works) {
  const logo = await imageDataUrl(work.logo)
  const html = pageHtml({
    eyebrow: `SELECTED WORKS · ${work.categoryLabel}`,
    title: work.nameZh,
    subtitle: work.tagline,
    footer: `${work.nameEn} · v${work.version}`,
    logo,
    accent: work.accent,
    background: work.accentSoft,
    meta: work.featureTags.slice(0, 3)
  })
  await page.setContent(html, { waitUntil: 'load' })
  await page.screenshot({ path: resolve(outDir, `${work.slug}.png`) })
}
await browser.close()
console.log(`分享图已生成：${works.length + 1} 张`)
