// auth.api.js
import { api } from './api.js'

export const login = (email, password) =>
  api('/auth/login', { method: 'POST', body: { email, password } })

export const logout = () => api('/auth/logout', { method: 'POST' })
export const getMe = () => api('/auth/me')