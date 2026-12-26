import React, { useState } from 'react'
import { genders, sharingTypes, preparePhoto, request } from './rooms.js'
import { campusForName, campuses, roomCity } from './search.js'

const fields = [
  ['name', 'Property name', 'text'],
  ['area', 'Locality', 'text'],
  ['distance', 'Distance (km)', 'number', 0, 100, 'any'],
  ['rent', 'Monthly rent per bed (₹)', 'number', 1, 1000000],
  ['deposit', 'Deposit (₹)', 'number', 0, 10000000],
  ['available', 'Available beds', 'number', 0, 500],
  ['email', 'Public contact email', 'email']
]

export default function ListingForm({ room, campus, onComplete, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [city, setCity] = useState(() => room ? roomCity(room) : campus?.city || '')
  const path = room ? '/' + room._id : ''

  async function remove() {
    setBusy(true)
    try {
      await request(path, 'DELETE', { version: room.version })
      onComplete(null, room._id)
    } catch (error) {
      setError(error.message)
      setBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const data = Object.fromEntries(form)
      data.college = campusForName(data.college)?.name || data.college
      for (const [name, , type] of fields) {
        if (type === 'number') data[name] = Number(data[name])
      }
      data.meals = form.has('meals')
      if (Boolean(data.latitude) !== Boolean(data.longitude)) {
        throw new Error('Provide both coordinates or leave both blank.')
      }
      data.location = data.latitude
        ? { latitude: Number(data.latitude), longitude: Number(data.longitude) }
        : null
      delete data.latitude
      delete data.longitude
      if (data.photo.size) data.photo = await preparePhoto(data.photo)
      else delete data.photo
      if (room) data.version = room.version
      const result = await request(path, room ? 'PUT' : 'POST', data)
      onComplete(result)
    } catch (error) {
      setError(error.message)
      setBusy(false)
    }
  }

  if (confirming) return <section className="panel">
    <h2 id="dialog-title">Delete {room.name}?</h2>
    <p>This permanently removes your listing and photo.</p>
    {error && <p role="alert">{error}</p>}
    <div className="actions">
      <button disabled={busy} onClick={() => setConfirming(false)}>Cancel</button>
      <button disabled={busy} className="danger" onClick={remove}>Delete listing</button>
    </div>
  </section>

  return <form className="panel" onSubmit={submit}>
    <h2 id="dialog-title">{room ? 'Edit listing' : 'List a room'}</h2>
    <p>Manage this listing from this browser. Set beds to 0 when full.</p>
    <fieldset className="form-grid" disabled={busy}>
      <label>Nearest college
        <input name="college" list="campus-names" required minLength={2} maxLength={70}
          placeholder="e.g. LPU" defaultValue={room?.college || campus?.name}
          onChange={event => {
            const matched = campusForName(event.target.value)
            if (matched) setCity(matched.city)
          }} />
        <datalist id="campus-names">
          {campuses.map(item => <option key={item.name} value={item.name}>{item.city}</option>)}
        </datalist>
      </label>
      <label>City
        <input name="city" required minLength={2} maxLength={70} value={city}
          placeholder="e.g. Phagwara" onChange={event => setCity(event.target.value)} />
      </label>
      {fields.map(([name, title, type, min, max, step]) =>
        <label key={name}>{title}
          <input name={name} type={type} defaultValue={room?.[name]} required
            min={min} max={max} step={step} minLength={2} maxLength={type === 'email' ? 254 : 70} />
        </label>)}
      <label>Room type
        <select name="sharing" defaultValue={room?.sharing}>
          {sharingTypes.map(type => <option key={type}>{type}</option>)}
        </select>
      </label>
      <label>Suitable for
        <select name="gender" defaultValue={room?.gender}>
          {genders.map(type => <option key={type}>{type}</option>)}
        </select>
      </label>
      <label className="check wide"><input type="checkbox" name="meals" defaultChecked={room?.meals} /> Meals included</label>
      <details className="wide">
        <summary>Property location for nearby searches (optional)</summary>
        <p>Use the public map coordinates of the PG. Students can find it from their location and other campuses.</p>
        <div className="form-grid">
          <label>Latitude
            <input name="latitude" type="number" step="any" min="-90" max="90" defaultValue={room?.location?.latitude} />
          </label>
          <label>Longitude
            <input name="longitude" type="number" step="any" min="-180" max="180" defaultValue={room?.location?.longitude} />
          </label>
        </div>
      </details>
      <label className="wide">Room description (optional)
        <textarea name="description" maxLength={500} defaultValue={room?.description} rows="2" />
      </label>
      <label className="wide">{room?.image ? 'Replace photo' : 'Room photo'} (optional)
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
      </label>
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <div className="actions">
      {room && <button type="button" className="remove" disabled={busy} onClick={() => setConfirming(true)}>Delete</button>}
      <button type="button" disabled={busy} onClick={onClose}>Cancel</button>
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : room ? 'Save changes' : 'Publish listing'}</button>
    </div>
  </form>
}
