import { useState } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'
import { api, queryString } from '../api.js'
import { PropertyGrid, PropertySkeletons } from '../components/PropertyGrid.jsx'

const defaultPreferences = { city: 'Phagwara', maxRent: '10000', genderPolicy: '', roomType: '', amenity: 'Study desk', pets: '', studyFriendly: 'true' }

export default function MatchesPage() {
  const [preferences, setPreferences] = useState(defaultPreferences)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  function update(key) { return event => setPreferences(current => ({ ...current, [key]: event.target.type === 'checkbox' ? event.target.checked ? 'true' : '' : event.target.value })) }
  async function match(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try { const result = await api.get(`/matches?${queryString(preferences)}`); setItems(result.items) }
    catch (reason) { setError(reason.message) }
    finally { setLoading(false) }
  }
  return <div className="page-wrap matches-page">
    <div className="page-title-row"><div><p className="eyebrow">A shorter path to the right room</p><h1>Find your <em>match.</em></h1><p>Tell us what matters. We’ll rank places against your preferences.</p></div><span className="match-mark"><Sparkles size={26} /></span></div>
    <form className="match-form" onSubmit={match}>
      <div className="match-form-intro"><p className="eyebrow">Your preferences</p><h2>What should we look for?</h2><p>Matching is a guide. Compare the details and choose what feels right.</p></div>
      <div className="match-fields">
        <label>City<select value={preferences.city} onChange={update('city')}><option value="Phagwara">Phagwara · LPU</option><option value="Bengaluru">Bengaluru</option><option value="">Any city</option></select></label>
        <label>Budget per month<input type="number" min="1000" step="500" value={preferences.maxRent} onChange={update('maxRent')} /></label>
        <label>Gender policy<select value={preferences.genderPolicy} onChange={update('genderPolicy')}><option value="">No preference</option><option value="women">Women only</option><option value="men">Men only</option><option value="co-ed">Co-ed</option></select></label>
        <label>Room type<select value={preferences.roomType} onChange={update('roomType')}><option value="">Any room</option><option value="private">Private</option><option value="double">Double sharing</option><option value="triple">Triple sharing</option><option value="dorm">Dorm</option></select></label>
        <label>Must-have amenity<select value={preferences.amenity} onChange={update('amenity')}><option value="">No preference</option>{['Wi-Fi', 'Meals', 'Laundry', 'Air conditioning', 'Study desk', 'Parking', 'Pet friendly'].map(value => <option value={value} key={value}>{value}</option>)}</select></label>
        <div className="match-checks"><label><input type="checkbox" checked={preferences.pets === 'true'} onChange={update('pets')} />Pet friendly</label><label><input type="checkbox" checked={preferences.studyFriendly === 'true'} onChange={update('studyFriendly')} />Study-friendly</label></div>
      </div>
      <button className="button button-dark" type="submit" disabled={loading}>{loading ? 'Finding matches…' : 'Show my matches'}<ArrowRight size={16} /></button>
    </form>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <PropertySkeletons count={3} /> : items.length > 0 ? <section className="match-results"><div className="section-heading"><div><p className="eyebrow">Based on your preferences</p><h2>Your strongest matches</h2></div></div><div className="match-result-list">{items.map(item => <div className="match-result" key={item.id}><span>{item.matchScore}%<small>match</small></span><div><strong>{item.name}</strong><p>{item.matchReasons?.join(' · ') || 'Matches your overall search preferences'}</p></div></div>)}</div><PropertyGrid items={items} /></section> : <div className="match-empty"><p>Set your preferences and select “Show my matches”.</p></div>}
  </div>
}
