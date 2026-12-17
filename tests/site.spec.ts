import { test, expect } from '@playwright/test'
import { works } from '../content/works'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/stats/**', route => {
    if (route.request().url().endsWith('/summary')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ todayViews: 12, todayVisitors: 5, totalViews: 86, totalVisitors: 35 }) })
    }
    return route.fulfill({ status: 204 })
  })
})

test('首页筛选、统计读数与整卡进入详情', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  const visits: string[] = []
  page.on('request', request => {
    if (request.url().endsWith('/api/v1/stats/visit') && request.method() === 'POST') visits.push(request.postData() ?? '')
  })
  await page.goto('/')
  await expect(page).toHaveTitle('个人软件作品集 · 师说 Laoshi')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('终身求知，以诚对话。')
  await expect(page.getByRole('link', { name: '师说 Laoshi 首页' })).toBeVisible()
  await expect(page.locator('.work-card')).toHaveCount(7)
  await expect(page.locator('.work-card .card-actions')).toHaveCount(0)
  await expect(page.locator('.work-card button')).toHaveCount(0)
  await expect(page.locator('.work-card').getByRole('link', { name: '详情', exact: true })).toHaveCount(0)
  await expect(page.locator('.work-card').getByRole('button', { name: /预览/ })).toHaveCount(0)
  await expect(page.locator('.visit-stats')).toHaveText('今日 12 次浏览 · 累计 35 位访客')
  await expect.poll(() => visits).toContainEqual(expect.stringContaining('"path":"/"'))
  await page.getByRole('button', { name: '移动端 3' }).click()
  await expect(page.locator('.work-card')).toHaveCount(3)
  await expect(page.locator('.filter-status')).toHaveText('显示 3 件作品')
  await page.locator('[data-slug="suimelody"] .card-hit').click()
  await expect(page).toHaveURL(/\/work\/suimelody\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('岁音')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('岁音')
  expect(errors).toEqual([])
})

test('所有详情、关于、原型入口、旧深链与无效地址', async ({ page }) => {
  const externalGithubRequests: string[] = []
  const prototypeErrors: string[] = []
  page.on('request', request => { if (/github/i.test(request.url())) externalGithubRequests.push(request.url()) })
  page.on('pageerror', error => prototypeErrors.push(error.message))
  for (const work of works) {
    const response = await page.goto(`/work/${work.slug}/`)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(work.nameZh)
    const broken = await page.locator('img').evaluateAll(images => images.filter(image => !(image as HTMLImageElement).complete || (image as HTMLImageElement).naturalWidth === 0).map(image => image.getAttribute('src')))
    expect(broken.filter(image => image?.startsWith('/brand/'))).toEqual([])
    await expect(page.locator('a[href*="github"]')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(/GitHub|获取源码|在线原型|前往仓库/i)
    const preview = page.locator('.preview-link')
    if (work.previewUrl) {
      await expect(preview).toHaveCount(1)
      await expect(preview).toHaveAttribute('href', work.previewUrl)
      await expect(preview).toHaveAttribute('target', '_blank')
      await expect(preview).toHaveAttribute('aria-label', new RegExp(`在线预览${work.nameZh}.*在新窗口打开`))
    } else {
      await expect(preview).toHaveCount(0)
    }
    if (work.download.status === 'available') {
      const links = page.locator('.work-actions .download-links a')
      await expect(links).toHaveCount(work.download.items.length)
      expect(await links.evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')))).toEqual(work.download.items.map(item => item.url))
      expect(await links.evaluateAll(anchors => anchors.filter(anchor => anchor.classList.contains('btn-primary')).length)).toBe(0)
      await expect(links.first()).toContainText(/MB|KB/)
      await expect(links.first()).toHaveAttribute('aria-label', /在新窗口打开/)
      await expect(links.first().locator('.download-arrow svg')).toBeVisible()
      await expect(page.locator('.work-actions')).toBeVisible()
      if (work.download.items.some(item => item.hint)) await expect(page.locator('.download-hints')).toContainText('解压后将 .app 移入“应用程序”')
    } else {
      await expect(page.locator('.work-actions a')).toHaveCount(0)
      if (work.previewUrl) await expect(page.locator('.work-download')).toBeVisible()
      else await expect(page.locator('.work-download')).toHaveCount(0)
      await expect(page.locator('.work-download-status')).toBeVisible()
    }
    await expect(page.locator('.shot-empty')).toHaveCount(0)
    if (work.shots.length === 0) await expect(page.getByRole('heading', { name: '界面一览' })).toHaveCount(0)
    else await expect(page.getByRole('heading', { name: '界面一览' })).toBeVisible()
    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent()
    expect(JSON.parse(jsonLd!)).toMatchObject({ '@type': 'SoftwareApplication', name: work.nameZh, softwareVersion: work.version })
  }
  await page.goto('/about/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('关于师说')
  await expect(page.locator('a[href*="github"]')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(/GitHub|获取源码|在线原型|前往仓库/i)
  await page.goto('/#product=suimelody')
  await expect(page).toHaveURL(/\/work\/suimelody\/$/)
  if (!process.env.TEST_URL) {
    for (const [path, title] of [['/prototype/coscool/', '课思库 - 系统原型预览'], ['/prototype/sui-time/', '岁岁时光']] as const) {
      const prototype = await page.goto(path)
      expect(prototype?.status()).toBe(200)
      await expect(page).toHaveTitle(title)
    }
    expect(externalGithubRequests).toEqual([])
    expect(prototypeErrors).toEqual([])
    expect((await page.goto('/work/not-a-work/'))?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('这页还没有写下。')
    expect((await page.goto('/assets/missing.js'))?.status()).toBe(404)
  }
})

test('手机菜单、减少动效与布局', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/work/sui-time/')
  const box = async (selector: string) => {
    const rect = await page.locator(selector).boundingBox()
    if (!rect) throw new Error(`未找到布局元素：${selector}`)
    return rect
  }
  expect((await box('.work-download')).y).toBeLessThan((await box('.work-main')).y)
  await expect(page.locator('.preview-link')).toBeVisible()
  await page.goto('/')
  const menu = page.getByRole('button', { name: '打开菜单', exact: true })
  await expect(menu).toBeVisible()
  await menu.click()
  await expect(page.locator('#site-nav')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await page.locator('#site-nav').getByRole('link', { name: '03 关于' }).click()
  await expect(page).toHaveURL(/\/about\/$/)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  for (const route of ['/', '/work/hualiuliu/', '/work/suimelody/', '/work/coscool/', '/about/']) {
    await page.goto(route)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.locator('a[href*="github"]')).toHaveCount(0)
  }
  await page.goto('/')
  await page.screenshot({ path: '/tmp/laoshi-app-mobile.png', fullPage: true })
})

test('桌面布局、下载区与无脚本预渲染', async ({ page, browser }) => {
  const downloadable = works.flatMap(work => work.download.status === 'available' ? [work] : [])
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(page.locator('a[href*="github"]')).toHaveCount(0)
  await expect(page.locator('body')).not.toContainText(/GitHub|获取源码|在线原型|前往仓库/i)
  await expect(page.locator('.card-download, .card-download.is-disabled')).toHaveCount(0)
  await expect(page.locator('.ledger tbody tr')).toHaveCount(downloadable.length)
  expect(await page.locator('.ledger .ledger-link').evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href')))).toEqual(downloadable.flatMap(work => work.download.status === 'available' ? work.download.items.map(item => item.url) : []))
  await expect(page.locator('.ledger .ledger-link.btn-primary')).toHaveCount(0)
  await page.locator('[data-slug="coscool"] .card-hit').click()
  await expect(page).toHaveURL(/\/work\/coscool\/$/)
  await page.goBack()
  await page.screenshot({ path: '/tmp/laoshi-app-desktop.png', fullPage: true })
  if (!process.env.TEST_URL) {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const staticPage = await context.newPage()
    await staticPage.goto('http://127.0.0.1:4173/')
    await expect(staticPage.locator('.work-card')).toHaveCount(7)
    await expect(staticPage.locator('a[href*="github"]')).toHaveCount(0)
    await expect(staticPage.locator('.work-card .card-actions')).toHaveCount(0)
    await staticPage.goto('http://127.0.0.1:4173/work/coscool/')
    await expect(staticPage.getByRole('heading', { level: 1 })).toHaveText('课思库')
    await staticPage.goto('http://127.0.0.1:4173/work/hualiuliu/')
    await expect(staticPage.getByRole('heading', { level: 1 })).toHaveText('滑溜溜')
    await context.close()
  }
})
