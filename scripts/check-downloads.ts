import { works } from '../content/works'

const failures: string[] = []
async function check(url: string, label: string, expectedSize?: number) {
  try {
    const response = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) })
    if (response.status !== 200) {
      failures.push(`${label}: HTTP ${response.status}`)
      return
    }
    const length = Number(response.headers.get('content-length'))
    if (expectedSize !== undefined && Number.isFinite(length) && length !== expectedSize) {
      failures.push(`${label}: 大小不一致，页面记录 ${expectedSize}，OSS 实际 ${length}`)
    }
  } catch (error) {
    failures.push(`${label}: ${(error as Error).message}`)
  }
}

for (const work of works) {
  if (work.download.status !== 'available') continue
  for (const item of work.download.items) {
    await check(item.url, `${work.nameZh} · ${item.label}`, item.size)
  }
  if (work.updateManifest) {
    try {
      const response = await fetch(work.updateManifest, { signal: AbortSignal.timeout(15000) })
      if (response.status !== 200) {
        failures.push(`${work.nameZh} · 更新清单: HTTP ${response.status}`)
      } else {
        const manifest = await response.json() as { version?: string }
        if (manifest.version && manifest.version !== work.version) {
          failures.push(`${work.nameZh} · 版本不一致：页面 v${work.version}，OSS 清单 v${manifest.version}`)
        }
      }
    } catch (error) {
      failures.push(`${work.nameZh} · 更新清单: ${(error as Error).message}`)
    }
  }
}

if (failures.length) {
  console.error('下载巡检失败：')
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}
console.log('下载巡检通过：所有可用安装包和更新清单均与页面一致')
