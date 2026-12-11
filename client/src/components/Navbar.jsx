// Navbar.jsx
import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

export default function Navbar({ onSignedOut }) {
  const { user, signOut } = useAuth()
  const [error, setError] = useState('')

  if (!user) return null

  async function handleSignOut() {
    setError('')
    try {
      await signOut()
      onSignedOut()
    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <nav aria-label="Account">
      <span>{user.name}</span>
      <button type="button" onClick={handleSignOut}>Sign out</button>
      {error && <p role="alert">{error}</p>}
    </nav>
  )
}