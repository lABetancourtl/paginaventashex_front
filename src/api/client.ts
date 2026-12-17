import axios from 'axios'
import type { ApiResponse } from '../types/api'
import type { AxiosRequestConfig } from 'axios'
import { loadSession } from '../features/auth/services/authStorage' // NUEVO
import { loadCartToken } from '../features/cart/services/cartTokenStorage'

// ─── Error propio de la aplicación ───────────────────────────
export class ApiRequestError extends Error {
  code: string
  status: number | null

  constructor(message: string, code: string, status: number | null) {
    super(message)
    this.name = 'ApiRequestError'
    this.code = code
    this.status = status
  }
}

// ─── Instancia única de Axios ────────────────────────────────
export const http = axios.create({
  baseURL: '/api',
  timeout: 10000,
  paramsSerializer: { indexes: null },
})

// ─── NUEVO: puerto para reaccionar a un 401 ──────────────────
// El cliente no sabe qué hacer ante un 401; quien lo registre decide.
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler
}

// ─── Traducir cualquier error de Axios a ApiRequestError ─────
function toApiRequestError(error: unknown): ApiRequestError {
  if (!axios.isAxiosError(error)) {
    return new ApiRequestError('Error inesperado', 'UNKNOWN', null)
  }

  if (!error.response) {
    return new ApiRequestError(
      'No se pudo conectar con el servidor. Revisa tu conexión.',
      'NETWORK_ERROR',
      null,
    )
  }

  const status = error.response.status
  const body = error.response.data as ApiResponse<unknown> | undefined

  if (body?.error) {
    return new ApiRequestError(body.error.message, body.error.code, status)
  }

  if (status === 401) {
    return new ApiRequestError('Debes iniciar sesión para continuar.', 'UNAUTHORIZED', status)
  }
  if (status === 403) {
    return new ApiRequestError('No tienes permiso para realizar esta acción.', 'FORBIDDEN', status)
  }
  if (status === 404) {
    return new ApiRequestError('El recurso solicitado no existe.', 'NOT_FOUND', status)
  }
  // El servidor corta el cuerpo antes de llegar a la API: no trae el formato estándar
  if (status === 413) {
    return new ApiRequestError('El archivo es demasiado grande para subirlo.', 'PAYLOAD_TOO_LARGE', status)
  }
  if (status === 429) {
    return new ApiRequestError(
      'Demasiados intentos. Espera un momento antes de volver a intentar.',
      'TOO_MANY_REQUESTS',
      status,
    )
  }
  if (status >= 500) {
    return new ApiRequestError(
      'El servidor no está disponible. Intenta más tarde.',
      'SERVER_ERROR',
      status,
    )
  }

  return new ApiRequestError('Ocurrió un error inesperado.', 'UNKNOWN', status)
}

// ─── NUEVO: interceptor de request ───────────────────────────
// Se ejecuta ANTES de cada petición y agrega el token si existe
http.interceptors.request.use((config) => {
  const session = loadSession()

  if (session) {
    config.headers.Authorization = `Bearer ${session.token}`
  } else if (usesCartToken(config.url)) {
    // Invitado: el carrito se identifica con su token (también al finalizar la compra).
    // Con sesión no se envía (salvo en /cart/merge, que lo pone explícitamente)
    const cartToken = loadCartToken()
    if (cartToken) config.headers['X-Cart-Token'] = cartToken
  }

  return config
})

function usesCartToken(url: string | undefined): boolean {
  return url === '/cart' || url?.startsWith('/cart/') === true || url === '/checkout'
}

// ─── Interceptor de respuesta (MODIFICADO) ───────────────────
// ─── Interceptor de respuesta ────────────────────────────────
http.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiRequestError(error)

    // ¿La petición llevaba token? Solo en ese caso el 401 significa
    // "tu sesión ya no es válida". Sin token, es un error de credenciales.
    const sentToken =
      axios.isAxiosError(error) && Boolean(error.config?.headers?.Authorization)

    if (apiError.status === 401 && sentToken) {
      onUnauthorized?.()
    }

    return Promise.reject(apiError)
  },
)

// ─── Desenvolver el ApiResponse<T> ───────────────────────────
function unwrap<T>(body: ApiResponse<T>): T {
  if (!body.success) {
    throw new ApiRequestError(
      body.error?.message ?? 'Error en la respuesta del servidor',
      body.error?.code ?? 'UNKNOWN',
      body.statusCode,
    )
  }

  return body.data as T
}

// ─── Helper para peticiones GET ──────────────────────────────
export async function apiGet<T>(url: string, params?: object): Promise<T> {
  const response = await http.get<ApiResponse<T>>(url, { params })
  return unwrap(response.data)
}

// ─── Helper para peticiones POST ─────────────────────────────
export async function apiPost<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const response = await http.post<ApiResponse<T>>(url, data, config)
  return unwrap(response.data)
}

// ─── Helper para peticiones PUT ──────────────────────────────
export async function apiPut<T>(url: string, data?: unknown): Promise<T> {
  const response = await http.put<ApiResponse<T>>(url, data)
  return unwrap(response.data)
}

// ─── Helper para peticiones PATCH ────────────────────────────
export async function apiPatch<T>(url: string, data?: unknown): Promise<T> {
  const response = await http.patch<ApiResponse<T>>(url, data)
  return unwrap(response.data)
}

// ─── Helper para peticiones DELETE ───────────────────────────
export async function apiDelete<T>(url: string): Promise<T> {
  const response = await http.delete<ApiResponse<T>>(url)
  return unwrap(response.data)
}

// ─── Helper para subir archivos (multipart/form-data) ────────
interface UploadOptions {
  timeout?: number
  onProgress?: (percent: number) => void
}

export async function apiPostForm<T>(
  url: string,
  formData: FormData,
  options: UploadOptions = {},
): Promise<T> {
  return sendForm<T>('post', url, formData, options)
}

// Igual, pero con PUT (reemplaza un archivo existente)
export async function apiPutForm<T>(url: string, formData: FormData, options: UploadOptions = {}): Promise<T> {
  return sendForm<T>('put', url, formData, options)
}

async function sendForm<T>(
  method: 'post' | 'put',
  url: string,
  formData: FormData,
  { timeout = 60000, onProgress }: UploadOptions,
): Promise<T> {
  const response = await http.request<ApiResponse<T>>({
    method,
    url,
    data: formData,
    // Subir un archivo tarda más que una petición normal
    timeout,
    onUploadProgress: (event) => {
      if (event.total) {
        onProgress?.(Math.round((event.loaded / event.total) * 100))
      }
    },
  })
  return unwrap(response.data)
}