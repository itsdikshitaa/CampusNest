import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api.get('/auth/me').then(result => setUser(result.user)).catch(() => setUser(null)).finally(() => setLoading(false))
  }, [])

  async function login(email, password) {
    const result = await api.post('/auth/login', { email, password })
    setUser(result.user)
    return result.user
  }
  async function register(form) {
    const result = await api.post('/auth/register', form)
    setUser(result.user)
    return result.user
  }
  async function logout() {
    try { await api.post('/auth/logout', {}) } finally { setUser(null) }
  }

  const value = useMemo(() => ({ user, loading, login, register, logout, setUser }), [user, loading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider.')
  return value
}
