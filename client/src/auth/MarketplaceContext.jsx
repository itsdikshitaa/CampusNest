import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api.js'
import { useAuth } from './AuthContext.jsx'

const MarketplaceContext = createContext(null)

export function MarketplaceProvider({ children }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [savedIds, setSavedIds] = useState([])
  const [compareIds, setCompareIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('campusnest-compare') || '[]') } catch { return [] }
  })
  const [location, setLocation] = useState(null)
  const [locationStatus, setLocationStatus] = useState('idle')
  const requestedLocation = useRef(false)
  async function requestLocation() {
    if (!navigator.geolocation) { setLocationStatus('unsupported'); return null }
    setLocationStatus('requesting')
    return new Promise(resolve => navigator.geolocation.getCurrentPosition(({ coords }) => {
      const value = { latitude: coords.latitude, longitude: coords.longitude }
      setLocation(value); setLocationStatus('ready'); resolve(value)
    }, () => { setLocationStatus('denied'); resolve(null) }, { timeout: 12000, maximumAge: 30000 }))
  }
  useEffect(() => {
    if (requestedLocation.current) return
    requestedLocation.current = true
    requestLocation()
  }, [])
  useEffect(() => {
    if (user?.role === 'tenant') api.get('/wishlist').then(result => setSavedIds(result.items.map(item => item.id))).catch(() => setSavedIds([]))
    else setSavedIds([])
  }, [user?.id, user?.role])

  async function toggleSaved(property) {
    if (!user) { navigate('/login'); return }
    if (user.role !== 'tenant') return
    const exists = savedIds.includes(property.id)
    setSavedIds(current => exists ? current.filter(id => id !== property.id) : [...current, property.id])
    try {
      if (exists) await api.delete(`/wishlist/${property.id}`)
      else await api.post(`/wishlist/${property.id}`, {})
    } catch {
      setSavedIds(current => exists ? [...current, property.id] : current.filter(id => id !== property.id))
    }
  }

  function toggleCompare(property) {
    setCompareIds(current => {
      const next = current.includes(property.id) ? current.filter(id => id !== property.id)
        : current.length >= 3 ? [...current.slice(1), property.id] : [...current, property.id]
      localStorage.setItem('campusnest-compare', JSON.stringify(next))
      return next
    })
  }

  const value = useMemo(() => ({ savedIds, compareIds, toggleSaved, toggleCompare, location, locationStatus, requestLocation }), [savedIds, compareIds, user?.id, location, locationStatus])
  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>
}

export function useMarketplace() {
  const value = useContext(MarketplaceContext)
  if (!value) throw new Error('useMarketplace must be used inside MarketplaceProvider.')
  return value
}
