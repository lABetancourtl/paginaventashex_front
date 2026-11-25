import { apiGet } from '../../../api/client'
import type {
  AnalyticsRangeParams,
  Audience,
  Realtime,
  CategoryViews,
  HourBucket,
  ProductViews,
  TimeSeriesPoint,
  TimeUnit,
  TrafficSummary,
} from '../types'

const baseUrl = '/admin/analytics'

export function getTrafficSummary(range: AnalyticsRangeParams): Promise<TrafficSummary> {
  return apiGet<TrafficSummary>(`${baseUrl}/summary`, range)
}

export function getTrafficTimeSeries(range: AnalyticsRangeParams, unit: TimeUnit): Promise<TimeSeriesPoint[]> {
  return apiGet<TimeSeriesPoint[]>(`${baseUrl}/timeseries`, { ...range, unit })
}

export function getTrafficByHour(range: AnalyticsRangeParams): Promise<HourBucket[]> {
  return apiGet<HourBucket[]>(`${baseUrl}/hours`, range)
}

export function getProductViews(range: AnalyticsRangeParams, limit: number): Promise<ProductViews[]> {
  return apiGet<ProductViews[]>(`${baseUrl}/products`, { ...range, limit })
}

export function getCategoryViews(range: AnalyticsRangeParams): Promise<CategoryViews[]> {
  return apiGet<CategoryViews[]>(`${baseUrl}/categories`, range)
}

export function getAudience(range: AnalyticsRangeParams): Promise<Audience> {
  return apiGet<Audience>(`${baseUrl}/audience`, range)
}

export function getRealtime(): Promise<Realtime> {
  return apiGet<Realtime>(`${baseUrl}/realtime`)
}
