import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownWideNarrow, ArrowRight, LocateFixed, MapPin, Search, SlidersHorizontal, X } from 'lucide-react'
import { api, queryString } from '../api.js'
import { PropertyGrid, PropertySkeletons } from '../components/PropertyGrid.jsx'
import { useMarketplace } from '../auth/MarketplaceContext.jsx'

const blankFilters = { q: '', city: '', minRent: '', maxRent: '', genderPolicy: '', roomType: '', amenity: '', pets: '', studyFriendly: '', sort: 'recommended' }
const amenities = ['Wi-Fi', 'Meals', 'Laundry', 'Air conditioning', 'Study desk', 'Parking', 'Pet friendly']

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState(() => ({ ...blankFilters, ...Object.fromEntries(searchParams.entries()), city: searchParams.get('city') || 'Phagwara' }))
  const [result, setResult] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [locationError, setLocationError] = useState('')
  const { location: origin, locationStatus, requestLocation } = useMarketplace()
  const [page, setPage] = useState(1)
  const [mobileFilters, setMobileFilters] = useState(false)
  const params = useMemo(() => ({ ...filters, page, limit: 24 }), [filters, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      api.get(`/properties?${queryString(params)}`).then(data => setResult(current => page > 1 ? { ...data, items: [...current.items, ...data.items] } : data)).catch(reason => setError(reason.message)).finally(() => setLoading(false))
    }, 180)
    const shareable = { ...filters }
    delete shareable.sort
    setSearchParams(Object.fromEntries(Object.entries(shareable).filter(([, value]) => value)), { replace: true })
    return () => clearTimeout(timer)
  }, [params])

  const set = key => event => { setPage(1); setFilters(current => ({ ...current, [key]: event.target.value })) }
  function clearFilters() {
    setPage(1)
    setFilters({ ...blankFilters, city: 'Phagwara' })
    setLocationError('')
  }
  async function findNearby() {
    setLocationError('')
    const value = await requestLocation()
    if (!value) setLocationError('Location permission was unavailable. You can still search by area.')
  }

  return <div className="page-wrap explore-page">
    <div className="page-title-row">
      <div><p className="eyebrow">Find your next home</p><h1>Explore student <em>homes.</em></h1><p>Start near LPU, then widen the search to other cities.</p></div>
      <button className={'button button-outline locate-button' + (origin ? ' selected' : '')} onClick={findNearby} disabled={locationStatus === 'requesting'}><LocateFixed size={17} />{locationStatus === 'requesting' ? 'Finding you…' : origin ? 'Location on' : 'Near me'}</button>
    </div>
    {locationError && <p className="inline-alert" role="status">{locationError}</p>}
    <div className="explore-toolbar">
      <label className="explore-search"><Search size={18} /><input value={filters.q} onChange={set('q')} placeholder="Search a place, campus or PG" aria-label="Search homes" />{filters.q && <button onClick={() => setFilters(current => ({ ...current, q: '' }))} aria-label="Clear search"><X size={16} /></button>}</label>
      <button className="filter-toggle" onClick={() => setMobileFilters(value => !value)}><SlidersHorizontal size={17} /> Filters</button>
      <label className="sort-select"><ArrowDownWideNarrow size={16} /><span>Sort</span><select aria-label="Sort properties" value={filters.sort} onChange={set('sort')}><option value="recommended">Recommended</option><option value="rent">Lowest rent</option><option value="rating">Top rated</option><option value="vacancy">Most available</option></select></label>
    </div>
    <div className="explore-layout">
      <aside className={'filter-sidebar' + (mobileFilters ? ' filter-sidebar-open' : '')} aria-label="Search filters">
        <div className="filter-head"><h2>Filters</h2><button onClick={clearFilters}>Clear all</button><button className="filter-close" aria-label="Close filters" onClick={() => setMobileFilters(false)}><X size={18} /></button></div>
        <label className="filter-label">City<select value={filters.city} onChange={set('city')}><option value="">All cities</option><option value="Phagwara">Phagwara · LPU</option><option value="Bengaluru">Bengaluru</option></select></label>
        <fieldset><legend>Monthly budget</legend><div className="range-inputs"><label><span>From</span><input type="number" min="0" step="500" placeholder="₹ 0" value={filters.minRent} onChange={set('minRent')} /></label><label><span>To</span><input type="number" min="0" step="500" placeholder="No limit" value={filters.maxRent} onChange={set('maxRent')} /></label></div></fieldset>
        <label className="filter-label">Room type<select value={filters.roomType} onChange={set('roomType')}><option value="">Any room</option><option value="private">Private</option><option value="double">Double sharing</option><option value="triple">Triple sharing</option><option value="dorm">Dorm</option><option value="suite">Suite</option></select></label>
        <label className="filter-label">Gender policy<select value={filters.genderPolicy} onChange={set('genderPolicy')}><option value="">Any policy</option><option value="women">Women only</option><option value="men">Men only</option><option value="co-ed">Co-ed</option></select></label>
        <label className="filter-label">Amenity<select value={filters.amenity} onChange={set('amenity')}><option value="">Any amenity</option>{amenities.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="check-row"><input type="checkbox" checked={filters.pets === 'true'} onChange={event => setFilters(current => ({ ...current, pets: event.target.checked ? 'true' : '' }))} />Pet friendly</label>
        <label className="check-row"><input type="checkbox" checked={filters.studyFriendly === 'true'} onChange={event => setFilters(current => ({ ...current, studyFriendly: event.target.checked ? 'true' : '' }))} />Study-friendly</label>
        <div className="filter-map-note"><MapPin size={16} /><p>Distances are calculated in your browser from your device location and each listing’s map pin. Your location stays on this device.</p></div>
      </aside>
      <section className="results-area" aria-live="polite">
        <div className="results-heading"><div><h2>{filters.city === 'Phagwara' ? 'Homes around LPU' : filters.city ? `Homes in ${filters.city}` : 'Student homes'}</h2><p>{loading ? 'Finding homes…' : `${result.total} ${result.total === 1 ? 'place' : 'places'} to explore`}</p></div><Link to="/matches">Match my needs <ArrowRight size={15} /></Link></div>
        {error && <div className="error-panel" role="alert"><strong>Could not load homes.</strong><span>{error}</span><button className="button button-outline" onClick={() => setFilters(current => ({ ...current }))}>Try again</button></div>}
        {loading && !error ? <PropertySkeletons /> : !error && <PropertyGrid items={result.items} origin={origin} emptyTitle="No homes match those filters" emptyText="Clear one or two filters to see more student homes." />}
        {!loading && result.pages > page && <div className="pagination"><button className="button button-outline" onClick={() => { setPage(value => value + 1); document.querySelector('.results-heading')?.scrollIntoView({ behavior: 'smooth' }) }}>Show more homes <ArrowRight size={16} /></button></div>}
      </section>
    </div>
  </div>
}
