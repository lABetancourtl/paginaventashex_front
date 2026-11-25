export type TimeUnit = 'Hour' | 'Day' | 'Month'

export interface AnalyticsRangeParams {
  from: string // yyyy-MM-dd (día de Colombia)
  to: string
}

export interface TrafficTotals {
  visitors: number
  visits: number
  pageviews: number
  avgVisitDurationSeconds: number
  bounceRate: number // 0-100
  pagesPerVisit: number
}

export interface TrafficSummary {
  from: string
  to: string
  current: TrafficTotals
  previous: TrafficTotals
}

export interface TimeSeriesPoint {
  date: string // Inicio del intervalo, hora de Colombia, sin zona
  visitors: number
  pageviews: number
}

export interface HourBucket {
  hour: number
  visitors: number
  pageviews: number
}

export interface ProductViews {
  productId: number
  name: string | null
  categoryId: number | null
  categoryName: string | null
  exists: boolean
  views: number
}

export interface CategoryViews {
  categoryId: number | null
  name: string
  slug: string | null
  views: number
  totalViews: number
  productViews: number
  subcategories: CategoryViews[]
}

export interface AudienceItem {
  value: string // "mobile" | "computer" | "tablet", código ISO de país o nombre de ciudad; vacío = desconocido
  visitors: number
  percent: number
}

export interface Audience {
  totalVisitors: number
  devices: AudienceItem[]
  countries: AudienceItem[]
  cities: AudienceItem[]
}

export interface Realtime {
  activeVisitors: number
}
