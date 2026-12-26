import React, { useEffect, useRef, useState } from 'react'
import { Building2, GraduationCap, LocateFixed, MapPin, Search, X } from 'lucide-react'
import { formatKm } from './search.js'

const icons = { college: GraduationCap, area: MapPin, name: Building2 }

export default function LocationSearch({ filters, setFilters, discovery, refresh, onLocation }) {
  const [expanded, setExpanded] = useState(false)
  const [active, setActive] = useState(-1)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')
  const input = useRef(null)
  const options = useRef(null)
  const locationRequest = useRef(0)
  const { suggestions, related } = discovery
  const visible = expanded && suggestions.length > 0

  useEffect(() => {
    if (visible && active >= 0) options.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, visible])
  useEffect(() => () => { locationRequest.current++ }, [])

  function changeSearch(search, field = '', origin = null, availability = filters.availability) {
    locationRequest.current++
    setLocating(false)
    setError('')
    setActive(-1)
    setFilters(current => ({ ...current, search, field, origin, availability }))
  }

  function showResults() {
    setExpanded(false)
    input.current.blur()
    refresh()
    document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  function choose(item) {
    // The suggested label replaces the typed phrase, including any vacancy request.
    const availability = discovery.wantsVacancy ? discovery.availability : filters.availability
    changeSearch(item.name, item.field, null, availability)
    showResults()
  }

  function handleKey(event) {
    if (event.key === 'Escape') {
      setExpanded(false)
      setActive(-1)
    }
    if (['ArrowDown', 'ArrowUp'].includes(event.key) && suggestions.length) {
      event.preventDefault()
      setExpanded(true)
      const last = suggestions.length - 1
      if (event.key === 'ArrowDown') setActive(active >= last ? 0 : active + 1)
      else setActive(active <= 0 ? last : active - 1)
    }
  }

  function locate() {
    const id = ++locationRequest.current
    setExpanded(false)
    setError('')
    setLocating(true)
    function failed() {
      if (id !== locationRequest.current) return
      setLocating(false)
      setError('Location unavailable. Allow location access or enter a college or locality.')
    }
    if (!navigator.geolocation) return failed()
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (id !== locationRequest.current) return
      const location = { latitude: coords.latitude, longitude: coords.longitude }
      onLocation(location)
      changeSearch('', '', location)
      showResults()
    }, failed, { timeout: 10000, maximumAge: 60000 })
  }

  return <>
    <section className="hero">
      <div className="city" role="group" aria-label="Quick searches">
        <MapPin size={17} />
        <button className="shortcut" onClick={() => choose({ name: 'LPU', field: 'college' })}>
          LPU, Phagwara
        </button>
        <button className="shortcut" onClick={() => choose({ name: 'Bengaluru', field: 'city' })}>
          Bengaluru
        </button>
        <button className="locate" aria-pressed={Boolean(filters.origin)} disabled={locating}
          onClick={filters.origin ? () => changeSearch('') : locate}>
          <LocateFixed size={16} /> {locating ? 'Locating…' : filters.origin ? 'Clear location' : 'Near me'}
        </button>
      </div>
      <h1>Find your home <em>near campus</em></h1>
      <form role="search" onSubmit={event => {
        event.preventDefault()
        if (visible && suggestions[active]) choose(suggestions[active])
        else showResults()
      }} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false)
      }}>
        <Search size={21} />
        <input ref={input} role="combobox" autoComplete="off" aria-autocomplete="list"
          aria-label="Search rooms" aria-controls="places" aria-expanded={visible}
          aria-activedescendant={visible && suggestions[active] ? 'place-' + active : undefined}
          placeholder={filters.origin ? 'Near my location' : 'Search by college, area or PG name'}
          value={filters.search} onFocus={() => { setExpanded(true); setActive(-1) }}
          onClick={() => setExpanded(true)} onKeyDown={handleKey}
          onChange={event => { changeSearch(event.target.value); setExpanded(true) }} />
        {(filters.search || filters.origin) && <button type="button" aria-label="Clear search"
          onClick={() => { changeSearch(''); input.current.focus() }}><X size={18} /></button>}
        <button className="primary">Search</button>
        <div id="places" ref={options} role="listbox" aria-label="Places" hidden={!visible}>
          {suggestions.map((item, index) => {
            const Icon = icons[item.field]
            return <div key={item.field + item.key} id={'place-' + index} role="option"
              aria-selected={active === index} onMouseDown={event => event.preventDefault()}
              onClick={() => choose(item)}>
              <Icon size={19} />
              <div><b>{item.name}</b>{(item.field === 'college' && item.city || item.detail) &&
                <small>{[item.field === 'college' && item.city, item.detail].filter(Boolean).join(' · ')}</small>}</div>
              <span>{{ area: 'Area', college: 'College', name: 'PG' }[item.field]}</span>
            </div>
          })}
        </div>
      </form>
    </section>
    {(error || related.length > 0 || filters.origin) && <div className="discovery">
      {error && <span role="alert">{error}</span>}
      {related.length > 0 && <span>Nearby colleges</span>}
      {related.map(college => <button key={college.key} className="college-link" onClick={() => choose(college)}>
        <GraduationCap size={16} />{college.name} · {formatKm(college.distance)}
      </button>)}
      {filters.origin && !related.length && <span>No mapped colleges within {discovery.radius} km.</span>}
    </div>}
  </>
}
