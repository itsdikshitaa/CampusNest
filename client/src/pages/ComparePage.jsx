import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BedDouble, Check, X } from 'lucide-react'
import { api } from '../api.js'
import { useMarketplace } from '../auth/MarketplaceContext.jsx'
import { formatMoney } from '../lib/format.js'

export default function ComparePage() {
  const { compareIds, toggleCompare } = useMarketplace()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    if (!compareIds.length) { setItems([]); return }
    setLoading(true)
    Promise.all(compareIds.map(id => api.get(`/properties/${id}`).then(result => result.property).catch(() => null)))
      .then(properties => { if (active) setItems(properties.filter(Boolean)) })
      .catch(reason => { if (active) setError(reason.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [compareIds.join(',')])
  if (!compareIds.length) return <div className="page-wrap compare-page"><p className="eyebrow">Decision time</p><h1>Compare your <em>shortlist.</em></h1><div className="empty-state"><span className="empty-icon"><BedDouble size={22} /></span><h3>No homes selected yet</h3><p>Add up to three homes from Explore to see their details side by side.</p><Link className="button button-dark" to="/explore">Explore homes <ArrowRight size={16} /></Link></div></div>
  return <div className="page-wrap compare-page">
    <div className="page-title-row"><div><p className="eyebrow">Decision time</p><h1>Compare your <em>shortlist.</em></h1><p>Side-by-side details, all in one place.</p></div><Link className="text-link" to="/explore">Add another <ArrowRight size={15} /></Link></div>
    {error && <div className="error-panel" role="alert">{error}</div>}
    {loading && <div className="skeleton compare-skeleton" />}
    {!loading && items.length > 0 && <div className="compare-scroll"><table className="compare-table"><thead><tr><th>Details</th>{items.map(property => <th key={property.id}><div className="compare-property"><img src={property.photos?.[0]?.url || '/images/room-10.webp'} alt="" /><button aria-label={`Remove ${property.name}`} onClick={() => toggleCompare(property)}><X size={15} /></button><Link to={`/property/${property.slug}`}>{property.name}<ArrowRight size={13} /></Link><small>{property.locality}, {property.city}</small></div></th>)}</tr></thead><tbody>
      <CompareRow label="Monthly rent">{items.map(item => <td key={item.id}>{item.startingRent != null ? <><strong>{item.advertisedRentIsStartingAt && !item.rooms?.length ? 'From ' : ''}{formatMoney(item.startingRent)}</strong><small>{item.rooms?.length ? ' per bed / month' : ` ${item.rentBasis || ''}`}</small></> : '—'}</td>)}</CompareRow>
      <CompareRow label="Gender policy">{items.map(item => <td key={item.id}>{item.genderPolicy === 'co-ed' ? 'Co-ed' : item.genderPolicy === 'women' ? 'Women only' : 'Men only'}</td>)}</CompareRow>
      <CompareRow label="Available beds">{items.map(item => <td key={item.id}>{item.availableBeds || '—'}</td>)}</CompareRow>
      <CompareRow label="Room types">{items.map(item => <td key={item.id}>{item.rooms?.length ? [...new Set(item.rooms.map(room => room.type))].join(', ') : 'Not listed'}</td>)}</CompareRow>
      <CompareRow label="Rating">{items.map(item => <td key={item.id}>{item.rating ? `★ ${item.rating} (${item.reviewCount})` : 'No reviews'}</td>)}</CompareRow>
      <CompareRow label="Owner verification">{items.map(item => <td key={item.id}>{item.ownerVerified ? <span className="compare-yes"><Check size={15} />Verified</span> : '—'}</td>)}</CompareRow>
      <CompareRow label="Amenities">{items.map(item => <td key={item.id}><div className="compare-amenities">{item.amenities?.length ? item.amenities.map(amenity => <span key={amenity}>{amenity}</span>) : '—'}</div></td>)}</CompareRow>
      <CompareRow label="House rules">{items.map(item => <td key={item.id}>{item.houseRules?.length ? item.houseRules.join(' · ') : '—'}</td>)}</CompareRow>
      </tbody></table></div>}
  </div>
}

function CompareRow({ label, children }) { return <tr><th scope="row">{label}</th>{children}</tr> }
