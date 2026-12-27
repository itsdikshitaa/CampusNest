import { useEffect, useState } from 'react'
import { BadgeCheck, Building2, Check, Clock3, MessageSquareText, ShieldCheck, UsersRound, X } from 'lucide-react'
import { api } from '../api.js'
import { formatMoney, localDate } from '../lib/format.js'

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null)
  const [queue, setQueue] = useState({ properties: [], reviews: [] })
  const [owners, setOwners] = useState([])
  const [catalog, setCatalog] = useState([])
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const refresh = async () => {
    setError('')
    try {
      const [counts, pending, users, listings] = await Promise.all([api.get('/admin/overview'), api.get('/admin/queue'), api.get('/admin/users?limit=100'), api.get('/admin/properties?status=approved')])
      setOverview(counts.counts); setQueue(pending); setAccounts(users.items); setOwners(users.items.filter(user => user.role === 'owner')); setCatalog(listings.items)
    } catch (reason) { setError(reason.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [])
  async function moderate(kind, item, status) {
    setBusyId(item.id)
    setError('')
    try {
      const path = kind === 'property' ? `/admin/properties/${item.id}` : `/admin/reviews/${item.id}`
      await api.patch(path, { status, note: status === 'rejected' ? 'Please provide accurate, complete listing details.' : '' })
      await refresh()
    } catch (reason) { setError(reason.message) }
    finally { setBusyId('') }
  }
  async function verify(kind, item, value) {
    setBusyId(item.id)
    setError('')
    try {
      await api.patch(kind === 'property' ? `/admin/properties/${item.id}/verification` : `/admin/users/${item.id}`, kind === 'property' ? { isVerified: value } : { isVerified: value })
      await refresh()
    } catch (reason) { setError(reason.message) }
    finally { setBusyId('') }
  }
  async function changeAccountStatus(account) {
    setBusyId(account.id)
    setError('')
    try { await api.patch(`/admin/users/${account.id}`, { isVerified: account.isVerified, status: account.status === 'active' ? 'suspended' : 'active' }); await refresh() }
    catch (reason) { setError(reason.message) }
    finally { setBusyId('') }
  }
  if (loading) return <div className="page-wrap dashboard-loading"><div className="skeleton skeleton-line" /><div className="skeleton dashboard-skeleton" /></div>
  return <div className="page-wrap admin-dashboard">
    <div className="dashboard-heading"><div><p className="eyebrow">Admin workspace</p><h1>Keep the marketplace <em>trustworthy.</em></h1><p>Review listings and student feedback, then verify owners and properties.</p></div><span className="admin-mark"><ShieldCheck size={27} /></span></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="admin-stats"><Stat icon={Building2} label="Listings to review" value={overview?.pendingProperties || 0} /><Stat icon={MessageSquareText} label="Reviews to review" value={overview?.pendingReviews || 0} /><Stat icon={UsersRound} label="Active owners" value={overview?.owners || 0} /><Stat icon={Clock3} label="Visit requests" value={overview?.pendingVisits || 0} /></div>
    <section className="owner-panel admin-queue"><div className="panel-heading"><div><p className="eyebrow">Marketplace quality</p><h2>Property review queue</h2></div><span className="panel-count">{queue.properties.length} pending</span></div>
      {queue.properties.length ? queue.properties.map(property => <article className="admin-property-review" key={property.id}><img src={property.photos?.[0]?.url || '/images/room-10.webp'} alt="" /><div className="admin-review-main"><div className="owner-property-heading"><div><h3>{property.name}</h3><p>{property.locality}, {property.city} · {property.ownerName || 'Owner unavailable'}</p></div><small>{localDate(property.createdAt)}</small></div><p>{property.description}</p><div className="admin-review-details"><span>{property.genderPolicy}</span>{property.startingRent != null && <span>From {formatMoney(property.startingRent)}</span>}<span>{property.photos?.length || 0} photos</span>{property.isDemo && <span>Sample listing</span>}</div><div className="admin-review-actions"><button className="button button-small button-dark" disabled={busyId === property.id} onClick={() => moderate('property', property, 'approved')}><Check size={14} />Approve</button><button className="button button-small button-quiet" disabled={busyId === property.id} onClick={() => moderate('property', property, 'rejected')}><X size={14} />Reject</button></div></div></article>) : <div className="dashboard-empty"><Check size={20} /><p>All property submissions have been reviewed.</p></div>}
    </section>
    <section className="owner-panel owner-verification"><div className="panel-heading"><div><p className="eyebrow">Property assurance</p><h2>Approved properties</h2></div><span className="panel-count">{catalog.length} active</span></div>{catalog.length ? catalog.map(property => <article className="owner-user-row" key={property.id}><img className="admin-thumb" src={property.photos?.[0]?.url || '/images/room-10.webp'} alt="" /><div><strong>{property.name}</strong><small>{property.locality}, {property.city} · {property.ownerName || 'Directory or sample listing'}</small></div><span className={`status-pill ${property.isVerified ? 'status-approved' : 'status-pending'}`}>{property.isVerified ? 'verified' : 'unverified'}</span><button className="button button-small button-outline" disabled={busyId === property.id} onClick={() => verify('property', property, !property.isVerified)}><BadgeCheck size={14} />{property.isVerified ? 'Remove mark' : 'Verify property'}</button></article>) : <div className="dashboard-empty"><Building2 size={20} /><p>Approved listings will appear here for verification.</p></div>}</section>
    <section className="owner-panel admin-queue"><div className="panel-heading"><div><p className="eyebrow">Student voice</p><h2>Review moderation</h2></div><span className="panel-count">{queue.reviews.length} pending</span></div>
      {queue.reviews.length ? queue.reviews.map(review => <article className="admin-review" key={review.id}><div className="admin-review-top"><div><strong>{review.title || 'Student review'}</strong><span>{review.rating} / 5 stars · {review.tenant?.name || 'Student'} · {review.property?.name}</span></div><small>{localDate(review.createdAt)}</small></div><p>{review.body}</p><div className="admin-review-actions"><button className="button button-small button-dark" disabled={busyId === review.id} onClick={() => moderate('review', review, 'approved')}><Check size={14} />Publish review</button><button className="button button-small button-quiet" disabled={busyId === review.id} onClick={() => moderate('review', review, 'rejected')}><X size={14} />Reject</button></div></article>) : <div className="dashboard-empty"><MessageSquareText size={20} /><p>No student reviews are waiting for moderation.</p></div>}
    </section>
    <section className="owner-panel owner-verification"><div className="panel-heading"><div><p className="eyebrow">Account controls</p><h2>Marketplace users</h2></div><span className="panel-count">{accounts.length} recent</span></div>{accounts.length ? accounts.map(account => <article className="owner-user-row" key={account.id}><div className="review-avatar">{account.name.slice(0, 1).toUpperCase()}</div><div><strong>{account.name}</strong><small>{account.email} · {account.role} · Joined {localDate(account.createdAt)}</small></div><span className={`status-pill status-${account.status}`}>{account.status}</span><button className="button button-small button-quiet" disabled={busyId === account.id || account.role === 'admin'} onClick={() => changeAccountStatus(account)}>{account.status === 'active' ? 'Suspend' : 'Reactivate'}</button></article>) : <div className="dashboard-empty"><UsersRound size={20} /><p>Accounts will appear here.</p></div>}</section>
    <section className="owner-panel owner-verification"><div className="panel-heading"><div><p className="eyebrow">Identity and trust</p><h2>Owner verification</h2></div><span className="panel-count">{owners.length} owners</span></div>{owners.length ? owners.map(owner => <article className="owner-user-row" key={owner.id}><div className="review-avatar">{owner.name.slice(0, 1).toUpperCase()}</div><div><strong>{owner.name}</strong><small>{owner.email} · Joined {localDate(owner.createdAt)}</small></div><span className={`status-pill status-${owner.status}`}>{owner.status}</span><button className="button button-small button-outline" disabled={busyId === owner.id} onClick={() => verify('owner', owner, !owner.isVerified)}><BadgeCheck size={14} />{owner.isVerified ? 'Remove verification' : 'Verify owner'}</button></article>) : <div className="dashboard-empty"><UsersRound size={20} /><p>Owner accounts will appear here.</p></div>}</section>
  </div>
}

function Stat({ icon: Icon, label, value }) { return <div className="admin-stat"><Icon size={18} /><strong>{value}</strong><span>{label}</span></div> }
