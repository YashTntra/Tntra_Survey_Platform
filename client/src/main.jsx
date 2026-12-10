import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'

function App() {
  const [status, setStatus] = useState('Checking API connection…')

  useEffect(() => {
    fetch('/api/health')
      .then(response => {
        if (!response.ok) throw new Error('Health check failed')
        return response.json()
      })
      .then(() => setStatus('API connected'))
      .catch(() => setStatus('API unavailable'))
  }, [])

  return <main><h1>Tntra Pulse</h1><p role="status">{status}</p></main>
}

createRoot(document.getElementById('root')).render(<App />)
