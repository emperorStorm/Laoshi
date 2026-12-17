import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { works } from '../content/works'
const seen = new Set<string>()
function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message) }
for (const work of works) {
  const label = `[${work.slug}]`
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(work.slug) && !seen.has(work.slug), `${label} slug 格式错误或重复`)
  seen.add(work.slug)
  for (const key of ['nameZh', 'nameEn', 'version', 'tagline', 'summary', 'logoAlt'] as const) assert(work[key].trim(), `${label} ${key} 不能为空`)
  assert(['desktop', 'mobile', 'service'].includes(work.category), `${label} category 无效`)
  assert(work.features.length && work.platforms.length && work.stack.length, `${label} 功能、平台和技术栈不能为空`)
  if (work.previewUrl) {
    const url = new URL(work.previewUrl)
    assert(url.protocol === 'https:' && url.hostname === 'laoshi.chat' && url.pathname.startsWith('/prototype/'), `${label} previewUrl 必须使用自有域名原型路径`)
    assert(!url.username && !url.password && !url.search && !url.hash, `${label} previewUrl 不得包含凭据、查询或片段`)
    assert(existsSync(resolve('public', url.pathname.slice(1), 'index.html')), `${label} previewUrl 对应的原型不存在 ${work.previewUrl}`)
  }
  assert(!/github|获取源码|在线原型|前往仓库/i.test(JSON.stringify(work)), `${label} 不得包含 GitHub 或源码入口文案`)
  const download = work.download
  assert(['available', 'soon', 'unavailable'].includes(download.status), `${label} download.status 无效`)
  assert(download.note.trim(), `${label} download.note 不能为空`)
  if (download.status === 'available') {
    assert(download.items.length, `${label} 可下载作品必须提供下载项`)
    for (const item of download.items) {
      assert(item.label.trim(), `${label} 下载项名称不能为空`)
      const url = new URL(item.url)
      assert(url.protocol === 'https:' && url.hostname === 'package.laoshi.chat', `${label} 下载地址必须使用 OSS HTTPS 域名`)
      assert(!url.username && !url.password && !url.search && !url.hash, `${label} 下载地址不得包含凭据、查询或片段`)
      assert(!/github\.(com|io)$/i.test(url.hostname), `${label} 下载地址不得指向 GitHub`)
    }
  }
  for (const color of [work.accent, work.accentSoft]) assert(/^#[a-f0-9]{6}$/i.test(color), `${label} 颜色无效`)
  for (const image of [work.logo, ...work.shots.map(shot => shot.src)]) {
    assert(/^\/(brand|shots)\/[^.][^\s]*$/.test(image) && !image.includes('..'), `${label} 图片路径无效 ${image}`)
    assert(existsSync(resolve('public', image.slice(1))), `${label} 图片不存在 ${image}`)
  }
  for (const shot of work.shots) assert(shot.alt.trim() && shot.width > 0 && shot.height > 0, `${label} 截图说明或尺寸无效`)
}
console.log(`内容校验通过：${works.length} 件作品`)
