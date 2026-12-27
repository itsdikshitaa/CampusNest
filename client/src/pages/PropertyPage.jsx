import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, BedDouble, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Heart, MapPin, MessageCircle, ShieldCheck, Star, UsersRound, Wifi } from 'lucide-react'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { useMarketplace } from '../auth/MarketplaceContext.jsx'
import { formatDate, formatDistance, formatMoney, haversineKm, localDate } from '../lib/format.js'

function CostCalculator({ rooms }) {
  const [roomId, setRoomId] = useState(rooms[0]?.id || '')
  const [months, setMonths] = useState(6)
  const [electricity, setElectricity] = useState(900)
  const room = rooms.find(item => item.id === roomId) || rooms[0]
  useEffect(() => { if (!rooms.some(item => item.id === roomId)) setRoomId(rooms[0]?.id || '') }, [rooms, roomId])
  if (!room) return <div className="cost-empty"><p>Room-by-room pricing is not published for this directory entry.</p></div>
  const monthlyExtras = (room.addOnCharges || []).filter(charge => charge.frequency === 'monthly').reduce((sum, charge) => sum + charge.amount, 0)
  const oneTimeExtras = (room.addOnCharges || []).filter(charge => charge.frequency === 'one-time').reduce((sum, charge) => sum + charge.amount, 0)
  const electricityCost = room.electricity?.billing === 'included' ? 0 : room.electricity?.billing === 'fixed' ? room.electricity.amount : Number(electricity || 0)
  const monthly = room.rent + monthlyExtras + electricityCost
  const moveIn = room.deposit + oneTimeExtras
  const total = moveIn + monthly * Number(months)
  return <div className="cost-calculator">
    <label className="calculator-select">Room option<select value={room.id} onChange={event => setRoomId(event.target.value)}>{rooms.map(item => <option value={item.id} key={item.id}>{item.name} · {formatMoney(item.rent)}/mo</option>)}</select></label>
    <div className="calculator-controls">
      <label>Stay length<select value={months} onChange={event => setMonths(Number(event.target.value))}>{[1, 3, 6, 9, 12].map(value => <option value={value} key={value}>{value} {value === 1 ? 'month' : 'months'}</option>)}</select></label>
      {room.electricity?.billing === 'metered' && <label>Monthly electricity estimate<input type="number" min="0" step="100" value={electricity} onChange={event => setElectricity(event.target.value)} /></label>}
    </div>
    <dl className="cost-breakdown">
      <div><dt>Rent · {months} months</dt><dd>{formatMoney(room.rent * months)}</dd></div>
      {monthlyExtras > 0 && <div><dt>Monthly add-ons · {months} months</dt><dd>{formatMoney(monthlyExtras * months)}</dd></div>}
      {electricityCost > 0 && <div><dt>Electricity estimate · {months} months</dt><dd>{formatMoney(electricityCost * months)}</dd></div>}
      <div><dt>Security deposit</dt><dd>{formatMoney(room.deposit)}</dd></div>
      {oneTimeExtras > 0 && <div><dt>One-time charges</dt><dd>{formatMoney(oneTimeExtras)}</dd></div>}
    </dl>
    <div className="cost-total"><span>Estimated total</span><strong>{formatMoney(total)}</strong></div>
    <p className="cost-caption">Planning estimate for the selected stay. Confirm charges with the owner before booking.</p>
  </div>
}

function VisitRequest({ property }) {
  const { user } = useAuth()
  const [desiredAt, setDesiredAt] = useState('')
  const [note, setNote] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      const result = await api.post('/visits', { propertyId: property.id, desiredAt: new Date(desiredAt).toISOString(), note })
      setStatus(`Visit requested for ${localDate(result.visit.desiredAt)}.`)
      setDesiredAt('')
      setNote('')
    } catch (reason) { setError(reason.message) }
  }
  if (!property.owner) return <div className="visit-unavailable"><MapPin size={19} /><p>This is a public directory reference. Use a source link to check current contact and visit options.</p></div>
  if (user?.role !== 'tenant') return <div className="visit-sign-in"><CalendarDays size={20} /><p>Sign in as a student to request a viewing.</p><Link className="button button-dark" to="/login">Sign in to schedule</Link></div>
  return <form className="visit-form" onSubmit={submit}>
    <label>Preferred date and time<input required type="datetime-local" value={desiredAt} min={new Date(Date.now() + 3600000).toISOString().slice(0, 16)} onChange={event => setDesiredAt(event.target.value)} /></label>
    <label>Message to the owner<textarea maxLength={700} rows="3" value={note} onChange={event => setNote(event.target.value)} placeholder="Tell them a little about your visit" /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    {status && <p className="form-success" role="status"><Check size={15} />{status} Track it from your account.</p>}
    <button className="button button-dark" type="submit"><CalendarDays size={17} />Request a visit</button>
  </form>
}

function ReviewSection({ property, reviews, onSubmitted }) {
  const { user } = useAuth()
  const [rating, setRating] = useState(5)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    try {
      await api.post(`/properties/${property.id}/reviews`, { rating, title, body })
      setSent(true)
      setBody('')
      onSubmitted()
    } catch (reason) { setError(reason.message) }
  }
  return <section className="detail-section review-section" id="reviews">
    <div className="detail-section-heading"><div><p className="eyebrow">Student notes</p><h2>Reviews and ratings</h2></div>{property.rating && <span className="large-rating"><Star size={16} fill="currentColor" />{property.rating}<small> · {property.reviewCount} reviews</small></span>}</div>
    {reviews.length ? <div className="review-list">{reviews.map(review => <article className="review-item" key={review.id}><div className="review-avatar">{review.author?.slice(0, 1).toUpperCase()}</div><div><div className="review-byline"><strong>{review.author}</strong><span>{localDate(review.createdAt)}</span></div><div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}<span>{'★'.repeat(5 - review.rating)}</span></div>{review.title && <h3>{review.title}</h3>}<p>{review.body}</p></div></article>)}</div> : <p className="muted-copy">No approved reviews yet. Be the first to share your experience.</p>}
    {user?.role === 'tenant' && <form className="review-form" onSubmit={submit}>
      <h3>Share your experience</h3>
      <label>Your rating<select value={rating} onChange={event => setRating(Number(event.target.value))}>{[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value} {value === 1 ? 'star' : 'stars'}</option>)}</select></label>
      <label>Short title<input value={title} maxLength={100} onChange={event => setTitle(event.target.value)} placeholder="What stood out?" /></label>
      <label>Your review<textarea required minLength={20} maxLength={1800} rows="4" value={body} onChange={event => setBody(event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}{sent && <p className="form-success"><Check size={15} />Review sent for moderation.</p>}
      <button className="button button-outline" type="submit"><MessageCircle size={16} />Submit review</button>
    </form>}
  </section>
}

export default function PropertyPage() {
  const { identifier } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [photoIndex, setPhotoIndex] = useState(0)
  const { user } = useAuth()
  const { savedIds, toggleSaved, compareIds, toggleCompare } = useMarketplace()
  const load = useCallback(() => {
    api.get(`/properties/${identifier}`).then(result => { setData(result); setError('') }).catch(reason => setError(reason.message)).finally(() => setLoading(false))
  }, [identifier])
  useEffect(() => { setLoading(true); load() }, [load])
  useEffect(() => { const timer = setInterval(load, 30000); return () => clearInterval(timer) }, [load])
  const property = data?.property
  const { location: userLocation } = useMarketplace()
  const photos = property?.photos?.length ? property.photos : [{ url: '/images/room-10.webp', alt: `Sample room at ${property?.name}` }]
  const hasMapPin = property?.latitude != null && property?.longitude != null
  const mapLink = hasMapPin
    ? `https://www.google.com/maps/search/?api=1&query=${property.latitude},${property.longitude}`
    : property ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([property.name, property.address].filter(Boolean).join(', '))}` : '#'
  const save = () => property && toggleSaved(property)
  const compare = () => property && toggleCompare(property)
  const available = useMemo(() => property?.rooms?.reduce((sum, room) => sum + room.availableBeds, 0) || 0, [property])
  if (loading) return <div className="page-wrap detail-loading"><div className="skeleton detail-skeleton" /><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line short" /></div>
  if (error || !property) return <div className="page-wrap"><div className="error-panel"><strong>Could not open this home.</strong><span>{error || 'The listing may have been removed.'}</span><Link className="button button-outline" to="/explore"><ArrowLeft size={16} /> Back to explore</Link></div></div>
  return <div className="page-wrap property-detail">
    <Link className="back-link" to="/explore"><ArrowLeft size={16} />Back to homes</Link>
    <div className="detail-title-row"><div><p className="eyebrow">{property.locality} · {property.city}</p><h1>{property.name}</h1><p className="detail-subline"><MapPin size={16} />{property.address}{userLocation && property.latitude != null && property.longitude != null && <> · {formatDistance(haversineKm(userLocation.latitude, userLocation.longitude, property.latitude, property.longitude))} from you</>}{property.rating && <> · <Star size={15} fill="currentColor" /> {property.rating} ({property.reviewCount})</>}</p></div><div className="detail-actions"><button className="button button-outline" aria-pressed={compareIds.includes(property.id)} onClick={compare}><span>{compareIds.includes(property.id) ? '✓' : '+'}</span> Compare</button><button className="button button-outline" aria-pressed={savedIds.includes(property.id)} onClick={save}><Heart size={17} fill={savedIds.includes(property.id) ? 'currentColor' : 'none'} />{savedIds.includes(property.id) ? 'Saved' : 'Save'}</button></div></div>
    {(property.isDemo || property.isDirectory || property.isVerified) && <div className="detail-tags">{property.isDemo && <span className="tag tag-demo">Sample listing · illustrative rooms and pricing</span>}{property.isDirectory && <span className="tag tag-directory">Public directory reference · sample photos · confirm details with source</span>}{property.isVerified && <span className="tag tag-verified"><ShieldCheck size={13} />Owner verified</span>}</div>}
    <div className="detail-gallery">
      <div className="gallery-main"><img src={photos[photoIndex]?.url} alt={photos[photoIndex]?.alt || `Room photo ${photoIndex + 1} at ${property.name}`} />{photos.length > 1 && <div className="gallery-controls"><button aria-label="Previous photo" onClick={() => setPhotoIndex(index => (index - 1 + photos.length) % photos.length)}><ChevronLeft size={20} /></button><span>{photoIndex + 1} / {photos.length}</span><button aria-label="Next photo" onClick={() => setPhotoIndex(index => (index + 1) % photos.length)}><ChevronRight size={20} /></button></div>}</div>
      <div className="gallery-side">{photos.slice(1, 3).map((photo, index) => <button key={photo.url} onClick={() => setPhotoIndex(index + 1)}><img src={photo.url} alt={photo.alt || `Room photo ${index + 2}`} /></button>)}{photos.length < 3 && <div className="gallery-caption"><span>CampusNest</span><strong>Find a room<br />to make yours.</strong><small>Student homes · LPU first</small></div>}</div>
    </div>
    <div className="detail-columns">
      <div className="detail-main-column">
        <section className="detail-section overview-section"><div className="overview-owner"><div className="owner-avatar"><UsersRound size={21} /></div><div><h2>{property.ownerName || (property.isDirectory ? 'Public directory listing' : 'CampusNest sample home')}</h2><p>{property.ownerVerified ? 'Verified property owner' : property.isDirectory ? 'Source links available below' : 'Student accommodation'}</p></div></div><p className="property-description">{property.description}</p>
          {property.advertisedRent != null && !property.rooms?.length && <div className="advertised-rent"><span>{property.advertisedRentIsStartingAt ? 'Published starting price' : 'Published listing price'}</span><strong>{formatMoney(property.advertisedRent)}<small> {property.rentBasis}</small></strong></div>}
          {property.amenities?.length > 0 && <><h3 className="subheading">What this place offers</h3><div className="amenity-list">{property.amenities.map(item => <span key={item}><Check size={15} />{item}</span>)}</div></>}
          {property.houseRules?.length > 0 && <><h3 className="subheading">House rules</h3><ul className="rules-list">{property.houseRules.map(rule => <li key={rule}>{rule}</li>)}</ul></>}
          <a className="map-link" target="_blank" rel="noreferrer" href={mapLink}><MapPin size={16} />{hasMapPin ? 'Open exact pin in Google Maps' : 'Search in Google Maps'} <ArrowUpRight size={15} /></a>
          {property.sources?.length > 0 && <div className="source-links"><p>Directory sources</p>{property.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.name}<ArrowUpRight size={14} /></a>)}</div>}
        </section>
        <section className="detail-section room-section"><div className="detail-section-heading"><div><p className="eyebrow">Space to settle in</p><h2>Rooms and availability</h2></div>{available > 0 && <span className="available-pill"><span />{available} beds available</span>}</div>
          {property.rooms?.length ? <div className="room-list">{property.rooms.map(room => <article className="room-row" key={room.id}><div className="room-icon"><BedDouble size={21} /></div><div className="room-row-info"><h3>{room.name}</h3><p>{room.capacity}-bed capacity · {room.type} sharing{room.amenities?.length ? ` · ${room.amenities.join(', ')}` : ''}</p></div><div className="room-row-price"><strong>{formatMoney(room.rent)}</strong><small>per bed / month</small><span>{room.availableBeds ? `${room.availableBeds} available` : room.upcomingBeds ? `${room.upcomingBeds} available from ${formatDate(room.nextAvailableFrom)}` : 'No beds currently open'}</span></div></article>)}</div> : <p className="muted-copy">Room types and vacancy counts have not been published for this directory entry.</p>}
        </section>
        <ReviewSection property={property} reviews={data.reviews || []} onSubmitted={() => setTimeout(load, 500)} />
      </div>
      <aside className="detail-side-column">
        <section className="side-panel cost-panel"><div className="side-panel-heading"><div><p className="eyebrow">Plan your budget</p><h2>True cost estimate</h2></div><span className="calculator-symbol">₹</span></div><CostCalculator rooms={property.rooms || []} /></section>
        <section className="side-panel visit-panel"><div className="side-panel-heading"><div><p className="eyebrow">See it for yourself</p><h2>Schedule a visit</h2></div><CalendarDays size={20} /></div><VisitRequest property={property} /></section>
        {property.owner && <div className="owner-trust-note"><ShieldCheck size={17} /><p>Listing submitted by an owner. CampusNest reviews new and edited listings before publishing.</p></div>}
        {property.isDirectory && <div className="owner-trust-note"><Clock3 size={17} /><p>Prices, rooms and vacancy may change. Check the linked source for current information.</p></div>}
      </aside>
    </div>
  </div>
}
