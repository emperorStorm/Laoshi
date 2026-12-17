import { works } from '../content/works'

export interface StatsSummary {
  todayViews: number
  todayVisitors: number
  totalViews: number
  totalVisitors: number
}

const VISITOR_KEY = 'laoshi:visitor-id'
const knownSlugs = new Set(works.map(work => work.slug))
const VISIT_ENDPOINT = '/api/v1/stats/visit'
const SUMMARY_ENDPOINT = '/api/v1/stats/summary'

function normalizePath(path: string): string | null {
  if (path === '/') return '/'
  if (path === '/about' || path === '/about/') return '/about/'
  const match = path.match(/^\/work\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/)
  if (match && knownSlugs.has(match[1])) return `/work/${match[1]}/`
  return null
}

function getVisitorId(): string {
  if (typeof window === 'undefined') return ''
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY)
    if (existing && /^[A-Za-z0-9_-]{8,128}$/.test(existing)) return existing
    const created = typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
    window.localStorage.setItem(VISITOR_KEY, created)
    return created
  } catch {
    return ''
  }
}

function isSummary(value: unknown): value is StatsSummary {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return ['todayViews', 'todayVisitors', 'totalViews', 'totalVisitors']
    .every(key => typeof item[key] === 'number' && Number.isFinite(item[key]) && (item[key] as number) >= 0)
}

export function recordVisit(path: string): void {
  if (typeof window === 'undefined') return
  const normalized = normalizePath(path)
  const visitorId = getVisitorId()
  if (!normalized || !visitorId) return
  void fetch(VISIT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: normalized, visitorId }),
    keepalive: true,
  }).catch(() => {})
}

export async function fetchStats(): Promise<StatsSummary | null> {
  if (typeof window === 'undefined') return null
  try {
    const response = await fetch(SUMMARY_ENDPOINT, { headers: { Accept: 'application/json' } })
    if (!response.ok) return null
    const data: unknown = await response.json()
    return isSummary(data) ? data : null
  } catch {
    return null
  }
}
