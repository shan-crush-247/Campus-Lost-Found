import { demoApi } from './demoStore.js'

const API_URL = import.meta.env.VITE_API_URL || ''
const TOKEN_KEY = 'campus-lost-found-token'

const getToken = () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* storage blocked; session lasts until reload */ }
}

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${API_URL}/api${path}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`)
  return data
}

const remoteApi = {
  mode: 'server',
  async restore() {
    if (!getToken()) return null
    try { return await request('/auth/me') } catch { setToken(null); return null }
  },
  async login(credentials) {
    const { token, user } = await request('/auth/login', { method: 'POST', body: credentials })
    setToken(token)
    return user
  },
  async register(details) {
    const { token, user } = await request('/auth/register', { method: 'POST', body: details })
    setToken(token)
    return user
  },
  async logout() { setToken(null) },
  updateProfile(fields, photo) {
    const form = new FormData()
    Object.entries(fields).forEach(([key, value]) => form.append(key, value ?? ''))
    if (photo) form.append('photo', photo, 'profile.jpg')
    return request('/me', { method: 'PATCH', form })
  },
  stats: () => request('/stats'),
  listItems: () => request('/items'),
  getItem: (id) => request(`/items/${id}`),
  getMatches: (id) => request(`/items/${id}/matches`),
  createItem(fields, imageFile) {
    const form = new FormData()
    Object.entries(fields).forEach(([key, value]) => form.append(key, value))
    if (imageFile) form.append('image', imageFile)
    return request('/items', { method: 'POST', form })
  },
  cancelItem: (id) => request(`/items/${id}/cancel`, { method: 'POST' }),
  deleteItem: (id) => request(`/items/${id}`, { method: 'DELETE' }),
  claimItem: (id, evidence) => request(`/items/${id}/claims`, { method: 'POST', body: { evidence } }),
  myItems: () => request('/me/items'),
  myClaims: () => request('/me/claims'),
  notifications: () => request('/notifications'),
  markRead: (ids) => request('/notifications/read', { method: 'POST', body: { ids } }),
  adminClaims: () => request('/admin/claims'),
  reviewClaim: (id, status, note) => request(`/admin/claims/${id}`, { method: 'PATCH', body: { status, note } }),
  setItemStatus: (id, status, note) => request(`/admin/items/${id}/status`, { method: 'PATCH', body: { status, note } }),
}

// Use the real API when it answers; otherwise run entirely in the browser.
export async function connect() {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2500)
    const response = await fetch(`${API_URL}/api/health`, { signal: controller.signal })
    clearTimeout(timer)
    if (response.ok && (await response.json()).ok) return remoteApi
  } catch { /* server unavailable */ }
  return demoApi
}

export const imageSrc = (url) => (!url || url.startsWith('data:') || url.startsWith('http') ? url : `${API_URL}${url}`)
