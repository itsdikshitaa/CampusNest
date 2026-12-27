import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MoveRight } from 'lucide-react'
import { api } from '../api.js'
import { useMarketplace } from '../auth/MarketplaceContext.jsx'
import { PropertyGrid, PropertySkeletons } from '../components/PropertyGrid.jsx'

export default function SavedPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { savedIds } = useMarketplace()
  useEffect(() => {
    api.get('/wishlist').then(result => setItems(result.items)).catch(reason => setError(reason.message)).finally(() => setLoading(false))
  }, [savedIds.length])
  return <div className="page-wrap saved-page">
    <div className="page-title-row"><div><p className="eyebrow">Your shortlist</p><h1>Saved <em>homes.</em></h1><p>Keep the places you like together while you decide.</p></div><span className="saved-count"><Heart size={16} />{savedIds.length} saved</span></div>
    {error && <div className="error-panel" role="alert"><span>{error}</span></div>}
    {loading ? <PropertySkeletons /> : !error && <PropertyGrid items={items} emptyTitle="Your shortlist starts here" emptyText="Save a home while you explore, then come back to compare the details." />}
    {!loading && !items.length && <Link className="saved-browse" to="/explore">Browse student homes <MoveRight size={17} /></Link>}
  </div>
}
