import { Link } from 'react-router-dom'
import { ArrowRight, SearchX } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { useMarketplace } from '../auth/MarketplaceContext.jsx'
import PropertyCard from './PropertyCard.jsx'

export function PropertyGrid({ items, origin, emptyTitle = 'No homes found', emptyText = 'Try another area or clear a filter.' }) {
  const { user } = useAuth()
  const { savedIds, compareIds, toggleSaved, toggleCompare, location } = useMarketplace()
  if (!items.length) return <div className="empty-state">
    <span className="empty-icon"><SearchX size={24} /></span><h3>{emptyTitle}</h3><p>{emptyText}</p>
    <Link className="button button-quiet" to="/explore">Browse all homes <ArrowRight size={16} /></Link>
  </div>
  return <div className="property-grid">
    {items.map(property => <PropertyCard key={property.id} property={property} origin={origin || location}
      saved={savedIds.includes(property.id)} compare={compareIds.includes(property.id)}
      onSave={() => toggleSaved(property)} onCompare={() => toggleCompare(property)} />)}
  </div>
}

export function PropertySkeletons({ count = 6 }) {
  return <div className="property-grid" aria-label="Loading homes" aria-busy="true">
    {Array.from({ length: count }, (_, index) => <div className="property-skeleton" key={index}>
      <div /><span /><span /><span />
    </div>)}
  </div>
}
