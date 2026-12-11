import React, { createContext, useContext, useEffect, useState } from 'react'
import * as authApi from '../api/auth.api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function refreshUser() {
    try {
      const result = await authApi.getMe()
      setUser(result.user)
      return result.user
    } catch (error) {
      if (error.status !== 401) throw error
      setUser(null)
      return null
    }
  }

  useEffect(() => {
    refreshUser()
      .catch(error => setError(error.message))
      .finally(() => setLoading(false))
  }, [])

  async function signIn(email, password) {
    const result = await authApi.login(email, password)
    setUser(result.user)
    return result.user
  }

  async function signOut() {
    await authApi.logout()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, signIn, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}