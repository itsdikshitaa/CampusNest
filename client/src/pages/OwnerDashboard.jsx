import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BedDouble, Building2, CalendarDays, Check, ChevronDown, CirclePlus, Clock3, Edit3, ExternalLink, MapPin, Plus, ShieldCheck, Trash2, UsersRound, X } from 'lucide-react'
import { api } from '../api.js'
import { localDate, formatMoney } from '../lib/format.js'

const amenityOptions = ['Wi-Fi', 'Meals', 'Laundry', 'Housekeeping', 'Power backup', 'Air conditioning', 'Study desk', 'Parking', 'CCTV', 'Gym', 'Common kitchen', 'Pet friendly', 'Water purifier']
const blankProperty = { name: '', description: '', address: '', locality: '', city: 'Phagwara', state: 'Punjab', campus: 'Lovely Professional University', latitude: '', longitude: '', genderPolicy: 'co-ed', amenities: [], photos: [], houseRules: [], petsAllowed: false, studyFriendly: true }

function PropertyEditor({ property, onClose, onSaved }) {
  const [form, setForm] = useState(() => property ? {
    ...property,
    latitude: property.latitude ?? '', longitude: property.longitude ?? '',
    photos: property.photos || [], houseRules: property.houseRules || [], amenities: property.amenities || []
  } : blankProperty)
  const [photoUrl, setPhotoUrl] = useState(property?.photos?.map(photo => photo.url).join('\n') || '/images/room-10.webp')
  const [rulesText, setRulesText] = useState(property?.houseRules?.join('\n') || 'Quiet hours after 10:30 pm')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function field(key) { return event => setForm(current => ({ ...current, [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value })) }
  function toggleAmenity(value) { setForm(current => ({ ...current, amenities: current.amenities.includes(value) ? current.amenities.filter(item => item !== value) : [...current.amenities, value] })) }
  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const body = { ...form, latitude: form.latitude === '' ? undefined : Number(form.latitude), longitude: form.longitude === '' ? undefined : Number(form.longitude), photos: photoUrl.split('\n').map(value => value.trim()).filter(Boolean).slice(0, 12).map((url, position) => ({ url, alt: `Room at ${form.name}`, position })), houseRules: rulesText.split('\n').map(value => value.trim()).filter(Boolean) }
    delete body.rooms; delete body._id; delete body.__v; delete body.id; delete body.owner; delete body.ownerName; delete body.ownerVerified; delete body.startingRent; delete body.totalBeds; delete body.availableBeds; delete body.rating; delete body.reviewCount; delete body.createdAt; delete body.updatedAt; delete body.approvalStatus; delete body.isVerified; delete body.isDirectory; delete body.isDemo; delete body.slug; delete body.rejectionReason; delete body.location; delete body.sources; delete body.sourceCheckedAt; delete body.advertisedRent; delete body.rentBasis; delete body.isActive
    try {
      if (property) await api.patch(`/owner/properties/${property.id}`, body)
      else await api.post('/owner/properties', body)
      onSaved()
      onClose()
    } catch (reason) { setError(reason.message); setBusy(false) }
  }
  return <div className="editor-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <form className="property-editor" onSubmit={save} aria-label={property ? 'Edit property' : 'Add a property'}>
      <div className="editor-heading"><div><p className="eyebrow">{property ? 'Property details' : 'New property'}</p><h2>{property ? 'Update your home' : 'Add a place to stay'}</h2></div><button type="button" className="icon-button" aria-label="Close editor" onClick={onClose}><X size={20} /></button></div>
      <p className="editor-note">New and edited listings return to pending review before students can see them.</p>
      <div className="editor-grid">
        <label className="wide">Property name<input required minLength="3" maxLength="100" value={form.name} onChange={field('name')} placeholder="e.g. Green Valley House" /></label>
        <label>Locality<input required minLength="2" maxLength="100" value={form.locality} onChange={field('locality')} placeholder="Green Valley" /></label>
        <label>City<input required minLength="2" maxLength="80" value={form.city} onChange={field('city')} /></label>
        <label className="wide">Street address<input required minLength="4" maxLength="220" value={form.address} onChange={field('address')} placeholder="Street, neighbourhood, city" /></label>
        <label>Nearest campus<input required minLength="2" maxLength="100" value={form.campus} onChange={field('campus')} /></label>
        <label>Gender policy<select value={form.genderPolicy} onChange={field('genderPolicy')}><option value="women">Women only</option><option value="men">Men only</option><option value="co-ed">Co-ed</option></select></label>
        <label className="wide">About this property<textarea required minLength="20" maxLength="1600" rows="4" value={form.description} onChange={field('description')} placeholder="Describe rooms, shared spaces and what makes the location useful." /></label>
        <fieldset className="editor-amenities wide"><legend>Amenities</legend><div>{amenityOptions.map(value => <label key={value}><input type="checkbox" checked={form.amenities.includes(value)} onChange={() => toggleAmenity(value)} />{value}</label>)}</div></fieldset>
        <label>Photo URLs, one per line<textarea rows="3" value={photoUrl} onChange={event => setPhotoUrl(event.target.value)} placeholder="https://… or /images/room-10.webp" /></label>
        <label>House rules, one per line<textarea rows="3" value={rulesText} onChange={event => setRulesText(event.target.value)} /></label>
        <label>Latitude<input required type="number" step="any" min="-90" max="90" value={form.latitude} onChange={field('latitude')} /></label>
        <label>Longitude<input required type="number" step="any" min="-180" max="180" value={form.longitude} onChange={field('longitude')} /></label>
        <div className="wide coordinate-guide"><p>Add the exact property pin so students can see their distance. In Google Maps, search the address and copy the coordinates shown for the property marker.</p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([form.address, form.locality, form.city].filter(Boolean).join(', '))}`} target="_blank" rel="noreferrer"><MapPin size={15} />Find this address in Google Maps <ExternalLink size={13} /></a></div>
        <div className="editor-checks wide"><label><input type="checkbox" checked={form.petsAllowed} onChange={field('petsAllowed')} />Pets allowed</label><label><input type="checkbox" checked={form.studyFriendly} onChange={field('studyFriendly')} />Study-friendly</label></div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="editor-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-dark" disabled={busy}>{busy ? 'Saving…' : property ? 'Save changes' : 'Submit for review'}<ArrowRight size={16} /></button></div>
    </form>
  </div>
}

function RoomManager({ property, onChanged }) {
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [room, setRoom] = useState({ name: '', type: 'double', capacity: 2, rent: 8000, deposit: 10000, billing: 'included', amount: 0, chargeName: '', chargeAmount: 0, chargeFrequency: 'monthly' })
  function update(key) { return event => setRoom(current => ({ ...current, [key]: ['capacity', 'rent', 'deposit', 'amount', 'chargeAmount'].includes(key) ? Number(event.target.value) : event.target.value })) }
  async function addRoom(event) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      await api.post(`/owner/properties/${property.id}/rooms`, { name: room.name, type: room.type, capacity: room.capacity, rent: room.rent, deposit: room.deposit, electricity: { billing: room.billing, amount: room.amount }, addOnCharges: room.chargeName ? [{ name: room.chargeName, amount: room.chargeAmount, frequency: room.chargeFrequency }] : [], amenities: ['Study desk'] })
      setAdding(false); setRoom(current => ({ ...current, name: '' })); onChanged()
    } catch (reason) { setError(reason.message) }
    finally { setBusy(false) }
  }
  async function removeRoom(item) {
    if (!window.confirm(`Remove ${item.name}?`)) return
    try { await api.delete(`/owner/rooms/${item.id}`); onChanged() } catch (reason) { setError(reason.message) }
  }
  async function changeCapacity(item, change) {
    try { await api.patch(`/owner/rooms/${item.id}`, { capacity: item.capacity + change }) ; onChanged() } catch (reason) { setError(reason.message) }
  }
  return <div className="room-manager">
    {error && <p className="form-error" role="alert">{error}</p>}
    {property.rooms?.map(item => <OwnerRoom key={item.id} room={item} onRemove={() => removeRoom(item)} onCapacity={changeCapacity} onChanged={onChanged} />)}
    {adding ? <form className="room-add-form" onSubmit={addRoom}>
      <div className="room-add-heading"><h4>Add room type</h4><button type="button" className="icon-button" aria-label="Close room form" onClick={() => setAdding(false)}><X size={16} /></button></div>
      <div className="room-add-grid"><label>Room name<input required minLength="2" maxLength="80" value={room.name} onChange={update('name')} placeholder="Double sharing" /></label><label>Type<select value={room.type} onChange={update('type')}><option value="private">Private</option><option value="double">Double</option><option value="triple">Triple</option><option value="dorm">Dorm</option><option value="suite">Suite</option></select></label><label>Bed count<input required type="number" min="1" max="20" value={room.capacity} onChange={update('capacity')} /></label><label>Rent per bed / month<input required type="number" min="1" value={room.rent} onChange={update('rent')} /></label><label>Security deposit<input required type="number" min="0" value={room.deposit} onChange={update('deposit')} /></label><label>Electricity<select value={room.billing} onChange={update('billing')}><option value="included">Included</option><option value="metered">Metered</option><option value="fixed">Fixed monthly</option></select></label>{room.billing === 'fixed' && <label>Monthly electricity<input type="number" min="0" value={room.amount} onChange={update('amount')} /></label>}<label>Add-on charge<input value={room.chargeName} onChange={update('chargeName')} placeholder="Laundry, meals…" /></label><label>Charge amount<input type="number" min="0" value={room.chargeAmount} onChange={update('chargeAmount')} /></label><label>Charge frequency<select value={room.chargeFrequency} onChange={update('chargeFrequency')}><option value="monthly">Monthly</option><option value="one-time">One time</option></select></label></div>
      <button className="button button-dark button-small" disabled={busy}>{busy ? 'Adding…' : 'Add room'}<Plus size={15} /></button>
    </form> : <button className="add-room-button" onClick={() => setAdding(true)}><CirclePlus size={17} />Add room type</button>}
  </div>
}

function OwnerRoom({ room, onRemove, onCapacity, onChanged }) {
  const [open, setOpen] = useState(false)
  const [beds, setBeds] = useState([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(() => ({ name: room.name, type: room.type, rent: room.rent, deposit: room.deposit, billing: room.electricity?.billing || 'included', electricity: room.electricity?.amount || 0, charges: room.addOnCharges || [] }))
  useEffect(() => {
    if (!open) return
    let current = true
    setLoading(true)
    setError('')
    api.get(`/owner/rooms/${room.id}/beds`)
      .then(result => { if (current) setBeds(result.items) })
      .catch(reason => { if (current) setError(reason.message) })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [open, room.capacity, room.id])
  async function showBeds() {
    setOpen(value => !value)
  }
  async function changeBedStatus(bed, body) {
    setError('')
    try {
      const result = await api.patch(`/owner/beds/${bed.id}`, body)
      setBeds(current => current.map(item => item.id === bed.id ? { ...item, ...result.bed, ...body } : item))
      onChanged()
    } catch (reason) { setError(reason.message) }
  }
  function update(key) { return event => setForm(current => ({ ...current, [key]: ['rent', 'deposit', 'electricity'].includes(key) ? Number(event.target.value) : event.target.value })) }
  function updateCharge(index, key, value) { setForm(current => ({ ...current, charges: current.charges.map((charge, position) => position === index ? { ...charge, [key]: key === 'amount' ? Number(value) : value } : charge) })) }
  async function saveRoom(event) {
    event.preventDefault(); setSaving(true); setError('')
    try {
      await api.patch(`/owner/rooms/${room.id}`, { name: form.name, type: form.type, rent: form.rent, deposit: form.deposit, electricity: { billing: form.billing, amount: form.electricity }, addOnCharges: form.charges })
      setEditing(false)
      onChanged()
    } catch (reason) { setError(reason.message) }
    finally { setSaving(false) }
  }
  return <article className="owner-room">
    <button className="owner-room-summary" onClick={showBeds} aria-expanded={open}><span className="room-icon"><BedDouble size={19} /></span><span><strong>{room.name}</strong><small>{room.capacity} beds · {formatMoney(room.rent)} / bed / month</small></span><span className="room-vacancy">{room.availableBeds} open</span><ChevronDown size={17} /></button>
    {open && <div className="owner-room-details">{loading ? <p>Loading bed status…</p> : <>
      {error && <p className="form-error">{error}</p>}
      <div className="capacity-controls"><span>Room capacity</span><button type="button" onClick={() => onCapacity(room, -1)} disabled={room.capacity <= 1}>−</button><strong>{room.capacity}</strong><button type="button" onClick={() => onCapacity(room, 1)} disabled={room.capacity >= 20}>+</button><button type="button" className="room-edit-toggle" onClick={() => setEditing(value => !value)}><Edit3 size={13} />{editing ? 'Close settings' : 'Edit type & pricing'}</button><button type="button" className="danger-link" onClick={onRemove}><Trash2 size={14} />Remove room</button></div>
      {editing && <form className="room-settings-form" onSubmit={saveRoom}><label>Room name<input value={form.name} onChange={update('name')} required /></label><label>Room type<select value={form.type} onChange={update('type')}><option value="private">Private</option><option value="double">Double sharing</option><option value="triple">Triple sharing</option><option value="dorm">Dorm</option><option value="suite">Suite</option></select></label><label>Rent per bed / month<input type="number" min="1" value={form.rent} onChange={update('rent')} /></label><label>Security deposit<input type="number" min="0" value={form.deposit} onChange={update('deposit')} /></label><label>Electricity<select value={form.billing} onChange={update('billing')}><option value="included">Included</option><option value="metered">Metered</option><option value="fixed">Fixed monthly</option></select></label>{form.billing === 'fixed' && <label>Monthly amount<input type="number" min="0" value={form.electricity} onChange={update('electricity')} /></label>}<div className="charge-editor wide"><strong>Add-on charges</strong>{form.charges.map((charge, index) => <div key={index}><input aria-label="Charge name" value={charge.name} onChange={event => updateCharge(index, 'name', event.target.value)} /><input aria-label="Charge amount" type="number" min="0" value={charge.amount} onChange={event => updateCharge(index, 'amount', event.target.value)} /><select aria-label="Charge frequency" value={charge.frequency} onChange={event => updateCharge(index, 'frequency', event.target.value)}><option value="monthly">Monthly</option><option value="one-time">One time</option></select><button type="button" className="danger-link" onClick={() => setForm(current => ({ ...current, charges: current.charges.filter((_, position) => position !== index) }))}><X size={13} />Remove</button></div>)}<button type="button" className="add-room-button" onClick={() => setForm(current => ({ ...current, charges: [...current.charges, { name: '', amount: 0, frequency: 'monthly' }] }))}><Plus size={14} />Add a charge</button></div><button className="button button-small button-dark" disabled={saving}>{saving ? 'Saving…' : 'Save room settings'}</button></form>}
      <div className="bed-status-list">{beds.map(bed => <div className="bed-editor" key={bed.id}><strong>{bed.label}</strong><select aria-label={`${bed.label} occupancy`} value={bed.status} onChange={event => changeBedStatus(bed, { status: event.target.value })}><option value="available">Available</option><option value="reserved">Reserved</option><option value="occupied">Occupied</option><option value="maintenance">Maintenance</option></select><select aria-label={`${bed.label} bed type`} value={bed.type} onChange={event => changeBedStatus(bed, { type: event.target.value, status: bed.status })}><option value="single">Single</option><option value="bunk-lower">Bunk · lower</option><option value="bunk-upper">Bunk · upper</option></select><input aria-label={`${bed.label} availability date`} type="date" value={bed.availableFrom ? String(bed.availableFrom).slice(0, 10) : ''} onChange={event => changeBedStatus(bed, { availableFrom: event.target.value || null, status: bed.status })} /></div>)}</div>
    </>}</div>}
  </article>
}

function VisitInbox({ visits, onChange }) {
  const [error, setError] = useState('')
  async function decide(visit, status) {
    setError('')
    try { await api.patch(`/owner/visits/${visit.id}`, { status }); onChange() } catch (reason) { setError(reason.message) }
  }
  return <section className="owner-panel visits-panel"><div className="panel-heading"><div><p className="eyebrow">Stay in touch</p><h2>Visit requests</h2></div><span className="panel-count">{visits.filter(visit => visit.status === 'pending').length} pending</span></div>{error && <p className="form-error">{error}</p>}{visits.length ? visits.map(visit => <article className="visit-card" key={visit.id}><div className="visit-date"><CalendarDays size={17} /><span>{localDate(visit.desiredAt)}</span></div><div><strong>{visit.tenant?.name || 'Student'}</strong><small>{visit.property?.name} · {visit.tenant?.email}</small>{visit.note && <p>“{visit.note}”</p>}{visit.ownerNote && <p className="muted-copy">{visit.ownerNote}</p>}</div><span className={`status-pill status-${visit.status}`}>{visit.status}</span>{visit.status === 'pending' && <div className="visit-actions"><button className="button button-small button-dark" onClick={() => decide(visit, 'accepted')}><Check size={14} />Accept</button><button className="button button-small button-quiet" onClick={() => decide(visit, 'rejected')}><X size={14} />Decline</button></div>}{visit.status === 'accepted' && <button className="button button-small button-outline" onClick={() => decide(visit, 'completed')}>Mark complete</button>}</article>) : <div className="dashboard-empty"><CalendarDays size={20} /><p>New viewing requests will show up here.</p></div>}</section>
}

export default function OwnerDashboard() {
  const [properties, setProperties] = useState([])
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [openProperty, setOpenProperty] = useState('')
  const refresh = async () => {
    setError('')
    try {
      const [owned, requested] = await Promise.all([api.get('/owner/properties'), api.get('/owner/visits')])
      setProperties(owned.items); setVisits(requested.items)
    } catch (reason) { setError(reason.message) }
    finally { setLoading(false) }
  }
  useEffect(() => { refresh() }, [])
  async function archive(property) {
    if (!window.confirm(`Remove ${property.name} from Explore?`)) return
    try { await api.delete(`/owner/properties/${property.id}`); refresh() } catch (reason) { setError(reason.message) }
  }
  if (loading) return <div className="page-wrap dashboard-loading"><div className="skeleton skeleton-line" /><div className="skeleton dashboard-skeleton" /><div className="skeleton dashboard-skeleton" /></div>
  return <div className="page-wrap owner-dashboard">
    <div className="dashboard-heading"><div><p className="eyebrow">Owner studio</p><h1>Make it easy to <em>come home.</em></h1><p>Keep your listing, rooms and visit requests up to date.</p></div><button className="button button-dark" onClick={() => setEditing({ create: true })}><Plus size={17} />Add property</button></div>
    <div className="owner-stats"><div><Building2 size={18} /><span><strong>{properties.length}</strong><small>Properties</small></span></div><div><BedDouble size={18} /><span><strong>{properties.reduce((sum, item) => sum + item.availableBeds, 0)}</strong><small>Open beds</small></span></div><div><CalendarDays size={18} /><span><strong>{visits.filter(visit => visit.status === 'pending').length}</strong><small>Visit requests</small></span></div></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="owner-panel listings-panel"><div className="panel-heading"><div><p className="eyebrow">Your portfolio</p><h2>Properties</h2></div><span className="panel-count">{properties.length} total</span></div>
      {properties.length ? properties.map(property => <article className="owner-property" key={property.id}>
        <img src={property.photos?.[0]?.url || '/images/room-10.webp'} alt="" />
        <div className="owner-property-main"><div className="owner-property-heading"><div><h3>{property.name}</h3><p><MapPin size={14} />{property.locality}, {property.city}</p></div><span className={`status-pill status-${property.approvalStatus}`}>{property.approvalStatus}</span></div>
          <div className="owner-property-stats"><span><BedDouble size={14} />{property.availableBeds} of {property.totalBeds} beds available</span><span><ShieldCheck size={14} />{property.isVerified ? 'Verified' : 'Verification pending'}</span><span><UsersRound size={14} />{property.genderPolicy}</span></div>
          {property.rejectionReason && <p className="rejection-note">Review note: {property.rejectionReason}</p>}
          <div className="owner-property-actions"><button onClick={() => setEditing(property)}><Edit3 size={14} />Edit details</button><button onClick={() => setOpenProperty(openProperty === property.id ? '' : property.id)}><BedDouble size={14} />Manage rooms <ChevronDown size={14} /></button><Link to={`/property/${property.slug}`}><ExternalLink size={14} />Preview listing</Link><button className="danger-link" onClick={() => archive(property)}><Trash2 size={14} />Remove</button></div>
          {openProperty === property.id && <RoomManager property={property} onChanged={refresh} />}
        </div>
      </article>) : <div className="dashboard-empty"><Building2 size={22} /><h3>Your property list is empty</h3><p>Add a property to set up room types, beds and pricing.</p><button className="button button-dark" onClick={() => setEditing({ create: true })}>Add your first property <ArrowRight size={16} /></button></div>}
    </section>
    <VisitInbox visits={visits} onChange={refresh} />
    <div className="owner-review-note"><Clock3 size={16} /><p>New property submissions and edits are reviewed before they appear in public search. Bed status changes are reflected in vacancy counts as soon as they save.</p></div>
    {editing && <PropertyEditor property={editing.create ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />}
  </div>
}
