import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Check, Clock3, MapPin, X } from 'lucide-react'
import { api } from '../api.js'
import { localDate } from '../lib/format.js'

const labels = { pending: 'Waiting for owner', accepted: 'Visit confirmed', rejected: 'Owner declined', cancelled: 'Cancelled', completed: 'Visit complete' }

export default function VisitsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = () => api.get('/visits').then(result => setItems(result.items)).catch(reason => setError(reason.message)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])
  async function cancel(visit) {
    if (!window.confirm('Cancel this visit request?')) return
    try { await api.patch(`/visits/${visit.id}/cancel`, {}); await load() } catch (reason) { setError(reason.message) }
  }
  return <div className="page-wrap visits-page">
    <div className="page-title-row"><div><p className="eyebrow">Keep your plans together</p><h1>My <em>visits.</em></h1><p>Follow a viewing request from the first message to the visit.</p></div><span className="match-mark"><CalendarDays size={23} /></span></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <div className="skeleton dashboard-skeleton" /> : items.length ? <div className="tenant-visit-list">{items.map(visit => <article className="tenant-visit" key={visit.id}><div className="visit-status-icon">{visit.status === 'accepted' || visit.status === 'completed' ? <Check size={19} /> : visit.status === 'rejected' || visit.status === 'cancelled' ? <X size={19} /> : <Clock3 size={19} />}</div><div className="tenant-visit-main"><div className="visit-date"><CalendarDays size={15} />{localDate(visit.desiredAt)}</div><h2><Link to={`/property/${visit.property?.slug || ''}`}>{visit.property?.name || 'Property unavailable'}</Link></h2><p><MapPin size={15} />{visit.property?.locality}, {visit.property?.city}</p>{visit.note && <blockquote>{visit.note}</blockquote>}{visit.ownerNote && <p className="owner-message">Owner: {visit.ownerNote}</p>}</div><span className={`status-pill status-${visit.status}`}>{labels[visit.status] || visit.status}</span>{['pending', 'accepted'].includes(visit.status) && <button className="button button-small button-quiet" onClick={() => cancel(visit)}>Cancel request</button>}</article>)}</div> : <div className="empty-state"><span className="empty-icon"><CalendarDays size={22} /></span><h3>No visits requested yet</h3><p>Open a property and send the owner a preferred time to visit.</p><Link className="button button-dark" to="/explore">Explore homes</Link></div>}
  </div>
}
