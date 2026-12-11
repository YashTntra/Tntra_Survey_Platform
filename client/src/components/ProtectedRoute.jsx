// ProtectedRoute.jsx
import React from 'react'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({
  children, role, allowFirstLogin = false, signIn, firstPassword
}) {
  const { user, loading, error } = useAuth()

  if (loading) return <p>Checking your session…</p>
  if (error) return <p role="alert">{error}</p>
  if (!user) return signIn
  if (user.mustChangePassword && !allowFirstLogin) return firstPassword
  if (role && user.role !== role) return <p>You do not have access.</p>

  return children
}