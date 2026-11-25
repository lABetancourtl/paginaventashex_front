import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  getAudience,
  getCategoryViews,
  getRealtime,
  getProductViews,
  getTrafficByHour,
  getTrafficSummary,
  getTrafficTimeSeries,
} from '../services/analyticsService'
import { analyticsKeys } from '../queryKeys'
import type { AnalyticsRangeParams, TimeUnit } from '../types'

// Las estadísticas cambian poco de un minuto a otro: 5 minutos en caché
const common = { staleTime: 5 * 60 * 1000, placeholderData: keepPreviousData, retry: 1 }

export function useTrafficSummary(range: AnalyticsRangeParams) {
  return useQuery({ queryKey: analyticsKeys.summary(range), queryFn: () => getTrafficSummary(range), ...common })
}

export function useTrafficTimeSeries(range: AnalyticsRangeParams, unit: TimeUnit) {
  return useQuery({
    queryKey: analyticsKeys.timeseries(range, unit),
    queryFn: () => getTrafficTimeSeries(range, unit),
    ...common,
  })
}

export function useTrafficByHour(range: AnalyticsRangeParams) {
  return useQuery({ queryKey: analyticsKeys.hours(range), queryFn: () => getTrafficByHour(range), ...common })
}

export function useProductViews(range: AnalyticsRangeParams, limit = 10) {
  return useQuery({
    queryKey: analyticsKeys.products(range, limit),
    queryFn: () => getProductViews(range, limit),
    ...common,
  })
}

export function useCategoryViews(range: AnalyticsRangeParams) {
  return useQuery({ queryKey: analyticsKeys.categories(range), queryFn: () => getCategoryViews(range), ...common })
}

export function useAudience(range: AnalyticsRangeParams) {
  return useQuery({ queryKey: analyticsKeys.audience(range), queryFn: () => getAudience(range), ...common })
}

// Se actualiza sola cada 30 segundos (solo mientras la pestaña está visible)
export function useRealtime() {
  return useQuery({
    queryKey: analyticsKeys.realtime,
    queryFn: getRealtime,
    refetchInterval: 30_000,
    staleTime: 0,
    retry: 1,
  })
}
