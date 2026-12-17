export interface WorkDownloadItem {
  label: string
  url: string
  size: number
  hint?: string
}

export type WorkDownload =
  | { status: 'available'; items: WorkDownloadItem[]; note: string }
  | { status: 'soon' | 'unavailable'; note: string }

export interface Work {
  slug: string
  nameZh: string
  nameEn: string
  version: string
  category: 'desktop' | 'mobile' | 'service'
  categoryLabel: string
  localFirst: boolean
  tagline: string
  summary: string
  features: string[]
  featureTags: string[]
  platforms: string[]
  stack: string[]
  accent: string
  accentSoft: string
  logo: string
  logoAlt: string
  shots: { src: string; alt: string; width: number; height: number }[]
  download: WorkDownload
  previewUrl?: string
  updateManifest?: string
}
