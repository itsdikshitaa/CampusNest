import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { House, Compass, Heart, Building2, Plus, X } from 'lucide-react'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource/dm-serif-display/latin-400.css'
import '@fontsource/dm-serif-display/latin-400-italic.css'
import './style.css'
import { initialFilters, request } from './rooms.js'
import { campusForName, searchRooms, selectRooms } from './search.js'
import { SearchPanel, Sort, RoomCard, Details } from './Browse.jsx'
import ListingForm from './ListingForm.jsx'

function Dialog({ children, close }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={close}
    onClick={event => { if (event.target === ref.current) close() }}>
    <div>
      <button className="close" aria-label="Close" onClick={close}><X size={19} /></button>
      {children}
    </div>
  </dialog>
}

function readSaved() {
  try {
    const value = JSON.parse(localStorage.getItem('savedRooms'))
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function NoMatches({ discovery, filters, setFilters, explore }) {
  if (discovery.total) return <>
    <h3>{discovery.open ? 'No full properties' : 'All matching properties are full'}</h3>
    <button className="primary" onClick={() => setFilters({ ...filters, availability: 'All listings' })}>Show all matches</button>
  </>

  const canWiden = discovery.nearby && discovery.radius < 10
  const hasFilters = filters.budget || filters.gender || filters.sharing || filters.meals || (!discovery.nearby && filters.distance)
  function reset() {
    setFilters({ ...initialFilters, search: filters.search, field: filters.field, origin: filters.origin,
      distance: discovery.nearby ? '10' : '' })
  }
  return <>
    <h3>No matching listings</h3>
    {filters.origin && <p>Only properties with map coordinates can appear near you.</p>}
    {(canWiden || hasFilters) && <button className="primary" onClick={reset}>
      {canWiden ? 'Reset filters and search within 10 km' : 'Reset filters'}
    </button>}
    <button className={canWiden || hasFilters ? 'clear' : 'primary'} onClick={explore}>Browse all rooms</button>
  </>
}

function App() {
  const [page, setPage] = useState('Explore')
  const [rooms, setRooms] = useState([])
  const [status, setStatus] = useState('loading')
  const [saved, setSaved] = useState(readSaved)
  const [filters, setFilters] = useState(() => {
    const search = new URLSearchParams(window.location.search).get('q') || ''
    return campusForName(search) ? { ...initialFilters, search } : initialFilters
  })
  const [sort, setSort] = useState('Recommended')
  const [modal, setModal] = useState(null)
  const [storageError, setStorageError] = useState(false)
  const [refreshError, setRefreshError] = useState(false)
  const revision = useRef(0)
  const discovery = page === 'Explore' ? searchRooms(rooms, filters, sort) : null
  const results = discovery?.results ?? selectRooms(rooms, page, saved, filters, sort)
  const currentRoom = rooms.find(room => room._id === modal?.room?._id)
  const close = () => setModal(null)

  async function load(background = false) {
    const id = ++revision.current
    if (!background) setStatus('loading')
    try {
      const data = await request()
      if (id !== revision.current) return
      setRooms(data)
      setRefreshError(false)
      setStatus('ready')
    } catch {
      if (id !== revision.current) return
      if (background) setRefreshError(true)
      else setStatus('error')
    }
  }
  useEffect(() => { load() }, [])
  // Keep links to known campuses shareable without putting private locations in the URL.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (campusForName(filters.search)) url.searchParams.set('q', filters.search)
    else url.searchParams.delete('q')
    if (url.href !== window.location.href) window.history.replaceState(null, '', url)
  }, [filters.search])
  useEffect(() => {
    if (status !== 'ready') return
    const refresh = () => { if (!document.hidden) load(true) }
    window.addEventListener('focus', refresh)
    const timer = setInterval(refresh, 30000)
    return () => {
      window.removeEventListener('focus', refresh)
      clearInterval(timer)
    }
  }, [status])

  function toggle(id) {
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id]
    setSaved(next)
    try {
      localStorage.setItem('savedRooms', JSON.stringify(next))
    } catch {
      setStorageError(true)
    }
  }

  function complete(result, removedId) {
    revision.current++
    const id = result?._id || removedId
    setRooms(current => {
      const rest = current.filter(room => room._id !== id)
      return result ? [result, ...rest] : rest
    })
    if (saved.includes(removedId)) toggle(removedId)
    close()
    setPage('My listings')
    window.scrollTo(0, 0)
  }

  function explore() {
    setFilters(initialFilters)
    setPage('Explore')
    setSort('Recommended')
  }

  return <>
    <header>
      <div className="wrap bar">
        <button className="logo" onClick={explore}><House size={32} strokeWidth={2.5} />CampusNest</button>
        <nav>
          {[[Compass, 'Explore'], [Heart, 'Saved'], [Building2, 'My listings']].map(([Icon, name]) =>
            <button key={name} aria-current={page === name ? 'page' : undefined} onClick={() => setPage(name)}>
              <Icon size={18} />{name}
            </button>)}
        </nav>
        <button className="primary" disabled={status !== 'ready'} onClick={() => setModal({ type: 'form' })}>
          <Plus size={18} /> List a room
        </button>
      </div>
    </header>
    <main className="wrap">
      {discovery && <SearchPanel filters={filters} setFilters={setFilters} discovery={discovery}
        refresh={() => { if (status === 'ready') load(true) }} />}
      <div id="results">
        <div aria-live="polite">
          <h2>{discovery?.title || page}
            {status === 'ready' && <span className="count">{results.length}</span>}
          </h2>
          {discovery && status === 'ready' && <p className="summary">
            {discovery.nearby && 'Within ' + discovery.radius + ' km · '}
            {discovery.beds} {discovery.beds === 1 ? 'bed' : 'beds'} available
            {discovery.open > 0 && ' across ' + discovery.open + (discovery.open === 1 ? ' property' : ' properties')}
            {discovery.full > 0 && ' · ' + discovery.full + ' full'}
          </p>}
        </div>
        <Sort value={sort} onChange={setSort} nearby={discovery?.nearby} />
      </div>
      {refreshError && <p role="alert">Availability may be out of date. <button onClick={() => load(true)}>Retry</button></p>}
      {storageError && <p role="alert">Saved rooms will only be available until you reload this page.</p>}
      {status === 'loading' && <p role="status">Loading rooms…</p>}
      {status === 'error' && <div role="alert">Couldn’t load the listings. <button onClick={() => load()}>Try again</button></div>}
      {status === 'ready' && !results.length && <div className="empty">
        {discovery ? <NoMatches discovery={discovery} filters={filters} setFilters={setFilters} explore={explore} /> : <>
          <h3>{page === 'Saved' ? 'No saved rooms yet' : 'No listings yet'}</h3>
          {page === 'My listings'
          ? <button className="primary" onClick={() => setModal({ type: 'form' })}>List a room</button>
          : <button className="primary" onClick={explore}>Explore rooms</button>}
        </>}
      </div>}
      <section className="grid" aria-label={page}>
        {results.map(room => <RoomCard key={room._id} room={room} saved={saved.includes(room._id)}
          toggle={() => toggle(room._id)} open={() => setModal({ type: 'details', room })} />)}
      </section>
    </main>
    {modal && <Dialog key={modal.type} close={close}>
      {modal.type === 'form'
        ? <ListingForm room={modal.room} campus={discovery?.campus} onComplete={complete} onClose={close} />
        : currentRoom ? <Details room={currentRoom} match={results.find(room => room._id === currentRoom._id)}
          saved={saved.includes(currentRoom._id)} toggle={() => toggle(currentRoom._id)}
          edit={() => setModal({ type: 'form', room: currentRoom })} />
          : <h2 id="dialog-title" className="panel">This listing has been removed.</h2>}
    </Dialog>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
