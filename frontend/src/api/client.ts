/**
 * CNPM - QLHT API Client
 * Compatible with backend API specification (docs/API_contract.md)
 */

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

export interface ApiResponse<T> {
  data?: T
  message?: string
  success?: boolean
}

export type DataSourceMode = 'mock' | 'backend'

export type UnauthorizedHandler = () => void

// Bản cũ tự lưu 'mock' vào khóa này; giao diện không còn nút đổi chế độ nên phải bỏ giá trị cũ
const LEGACY_MODE_KEY = 'cnpm_datasource_mode'
const MODE_KEY = 'cnpm_datasource_mode_v2'

class ApiClient {
  private mode: DataSourceMode = 'backend'
  private backendAvailable: boolean = false
  private baseUrl: string = API_BASE_URL
  private token: string | null = null
  private unauthorizedHandlers: Set<UnauthorizedHandler> = new Set()
  private refreshInFlight: Promise<boolean> | null = null

  constructor() {
    // Check saved preference - default is 'backend'
    localStorage.removeItem(LEGACY_MODE_KEY)
    const savedMode = localStorage.getItem(MODE_KEY) as DataSourceMode
    if (savedMode === 'backend' || savedMode === 'mock') {
      this.mode = savedMode
    } else {
      this.mode = 'backend'
    }
    const savedToken = localStorage.getItem('cnpm_access_token')
    if (savedToken) {
      this.token = savedToken
    }
  }

  onUnauthorized(handler: UnauthorizedHandler): () => void {
    this.unauthorizedHandlers.add(handler)
    return () => {
      this.unauthorizedHandlers.delete(handler)
    }
  }

  notifyUnauthorized(): void {
    this.unauthorizedHandlers.forEach((handler) => {
      try {
        handler()
      } catch (err) {
        console.error('Error executing unauthorized handler:', err)
      }
    })
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:unauthorized'))
    }
  }

  getMode(): DataSourceMode {
    return this.mode
  }

  setMode(mode: DataSourceMode): void {
    this.mode = mode
    localStorage.setItem(MODE_KEY, mode)
  }

  setToken(token: string | null): void {
    this.token = token
    if (token) {
      localStorage.setItem('cnpm_access_token', token)
    } else {
      localStorage.removeItem('cnpm_access_token')
    }
  }

  getToken(): string | null {
    return this.token
  }

  isBackendAvailable(): boolean {
    return this.backendAvailable
  }

  setBackendAvailable(val: boolean): void {
    this.backendAvailable = val
  }

  async checkBackendHealth(): Promise<boolean> {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 2500)
      
      const healthUrl = this.baseUrl.replace(/\/api\/v1\/?$/, '/health')
      const res = await fetch(healthUrl, {
        method: 'GET',
        signal: controller.signal,
      }).catch(async () => {
        return fetch(`${this.baseUrl}/health`, {
          method: 'GET',
          signal: controller.signal,
        })
      })
      clearTimeout(timeoutId)
      this.backendAvailable = res.ok || res.status === 200
      return this.backendAvailable
    } catch {
      this.backendAvailable = false
      return false
    }
  }

  /** Đổi access token mới bằng cookie refresh; các request song song dùng chung một lần gọi. */
  private refreshAccessToken(): Promise<boolean> {
    this.refreshInFlight ??= fetch(`${this.baseUrl}/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return false
        const body = await res.json()
        this.setToken(body.accessToken)
        return true
      })
      .catch(() => false)
      .finally(() => {
        this.refreshInFlight = null
      })
    return this.refreshInFlight
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    return (await this.send(endpoint, options)).json()
  }

  /** Tải file: cùng cơ chế xác thực và làm mới token như request(). */
  async requestBlob(endpoint: string): Promise<Blob> {
    return (await this.send(endpoint)).blob()
  }

  /** Mở luồng SSE: cùng cơ chế xác thực và làm mới token như request(). */
  async requestStream(endpoint: string, options: RequestInit = {}): Promise<Response> {
    return this.send(endpoint, options)
  }

  private async send(endpoint: string, options: RequestInit = {}, isRetry = false): Promise<Response> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...(options.headers as Record<string, string> || {}),
    }

    let response: Response
    try {
      response = await fetch(url, {
        credentials: 'include',
        ...options,
        headers,
      })
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err
      const netErr = new Error(
        'Không thể kết nối đến máy chủ Backend. Vui lòng kiểm tra server API hoặc chuyển sang chế độ Mock.',
      )
      ;(netErr as any).status = 0
      throw netErr
    }

    if (!response.ok) {
      const isCredentialCall = ['/auth/login', '/auth/register', '/auth/logout'].some((p) => endpoint.includes(p))
      if (response.status === 401 && !isCredentialCall) {
        if (!isRetry && this.token && (await this.refreshAccessToken())) {
          return this.send(endpoint, options, true)
        }
        this.setToken(null)
        this.notifyUnauthorized()
      }
      const errorData = await response.json().catch(() => ({ message: response.statusText }))
      const message = errorData.message || (errorData.details ? JSON.stringify(errorData.details) : `API Error: ${response.status}`)
      const error = new Error(message)
      ;(error as any).status = response.status
      ;(error as any).details = errorData.details
      throw error
    }

    return response
  }
}

export const apiClient = new ApiClient()
