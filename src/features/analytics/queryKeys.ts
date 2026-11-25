import type { AnalyticsRangeParams, TimeUnit } from './types'

export const analyticsKeys = {
  all: ['analytics'] as const,
  summary: (range: AnalyticsRangeParams) => ['analytics', 'summary', range] as const,
  timeseries: (range: AnalyticsRangeParams, unit: TimeUnit) => ['analytics', 'timeseries', range, unit] as const,
  hours: (range: AnalyticsRangeParams) => ['analytics', 'hours', range] as const,
  products: (range: AnalyticsRangeParams, limit: number) => ['analytics', 'products', range, limit] as const,
  categories: (range: AnalyticsRangeParams) => ['analytics', 'categories', range] as const,
  audience: (range: AnalyticsRangeParams) => ['analytics', 'audience', range] as const,
  realtime: ['analytics', 'realtime'] as const,
}
