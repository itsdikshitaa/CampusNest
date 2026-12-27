import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BedDouble, Check, Compass, GraduationCap, HeartHandshake, MapPin, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { api } from '../api.js'
import { PropertyGrid, PropertySkeletons } from '../components/PropertyGrid.jsx'

const discoveryCards = [
  { title: 'Close to LPU', note: 'Green Valley, Law Gate, Maheru', query: 'Lovely Professional University', className: 'discover-lpu', icon: GraduationCap },
  { title: 'Easy on budget', note: 'Rooms with rent that fits', query: 'Phagwara', className: 'discover-budget', icon: BedDouble, maxRent: '8000' },
  { title: 'Study-friendly', note: 'A little more room to focus', query: 'study', className: 'discover-study', icon: Sparkles, studyFriendly: 'true' },
  { title: 'Pet-friendly', note: 'A home that welcomes pets', query: 'Phagwara', className: 'discover-pets', icon: HeartHandshake, pets: 'true' }
]

export default function HomePage() {
  const [featured, setFeatured] = useState([])
  const [busy, setBusy] = useState(true)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()
  useEffect(() => {
    api.get('/properties?city=Phagwara&limit=48').then(result => {
      const directory = result.items.filter(property => property.isDirectory)
      const localityRank = property => {
        const location = `${property.locality || ''} ${property.address || ''}`.toLowerCase()
        if (location.includes('green valley')) return 0
        if (location.includes('law gate') || location.includes('university view') || location.includes('maheru')) return 1
        return 2
      }
      const homes = directory.length ? directory : result.items
      setFeatured([...homes].sort((a, b) => localityRank(a) - localityRank(b)).slice(0, 6))
    }).catch(() => setFeatured([])).finally(() => setBusy(false))
  }, [])
  function findHomes(event) {
    event.preventDefault()
    const query = new URLSearchParams({ q: search, city: 'Phagwara' })
    navigate(`/explore?${query}`)
  }
  return <>
    <section className="home-hero">
      <div className="hero-art" aria-hidden="true" />
      <div className="hero-content page-wrap">
        <p className="eyebrow"><span /> A little closer to campus, a lot more at home</p>
        <h1>Your next chapter<br /><em>starts at home.</em></h1>
        <p className="hero-copy">Find a room near LPU that makes the everyday feel easier.</p>
        <form className="hero-search" onSubmit={findHomes} role="search">
          <label className="hero-search-input"><MapPin size={19} /><input aria-label="Area, campus or property" value={search} onChange={event => setSearch(event.target.value)} placeholder="Area, campus or property" /></label>
          <button className="button button-dark" type="submit"><Search size={17} />Find my place</button>
        </form>
        <div className="hero-shortcuts"><span>Popular near LPU</span>{['Green Valley', 'Law Gate', 'Maheru'].map(area => <button key={area} onClick={() => navigate(`/explore?${new URLSearchParams({ q: area, city: 'Phagwara' })}`)}>{area}</button>)}</div>
        <div className="hero-proof"><ShieldCheck size={17} /><span>Owner verification</span><i /> <HeartHandshake size={17} /><span>Student-first search</span><i /> <Compass size={17} /><span>Distance-aware discovery</span></div>
      </div>
      <div className="hero-sticker"><span>Near</span><strong>LPU</strong><small>PHAGWARA</small></div>
    </section>

    <section className="home-section page-wrap">
      <div className="section-heading"><div><p className="eyebrow">Start with what matters</p><h2>Find your kind of <em>place.</em></h2></div><Link className="text-link" to="/matches">Get matched <ArrowRight size={16} /></Link></div>
      <div className="discovery-grid">
        {discoveryCards.map(({ title, note, query, className, icon: Icon, maxRent, studyFriendly, pets }) => <button className={`discovery-card ${className}`} key={title} onClick={() => navigate(`/explore?${new URLSearchParams({ q: query, city: 'Phagwara', ...(maxRent ? { maxRent } : {}), ...(studyFriendly ? { studyFriendly } : {}), ...(pets ? { pets } : {}) })}`)}>
          <span className="discovery-icon"><Icon size={20} /></span><span><strong>{title}</strong><small>{note}</small></span><ArrowUpRight size={19} />
        </button>)}
      </div>
    </section>

    <section className="home-section homes-section">
      <div className="page-wrap">
        <div className="section-heading"><div><p className="eyebrow">Made for your campus days</p><h2>Good places around <em>LPU.</em></h2></div><Link className="text-link" to="/explore?city=Phagwara">Explore Phagwara <ArrowRight size={16} /></Link></div>
        {busy ? <PropertySkeletons /> : <PropertyGrid items={featured} emptyTitle="More LPU homes are coming" emptyText="Try a nearby area or check back soon." />}
      </div>
    </section>

    <section className="home-section page-wrap how-section">
      <div className="how-intro"><p className="eyebrow">A calmer way to choose</p><h2>Less scrolling.<br /><em>More sure.</em></h2><p>See the things that shape student life: real room options, monthly costs, house rules and the distance to campus.</p><Link className="button button-outline" to="/explore">Explore homes <ArrowRight size={16} /></Link></div>
      <div className="how-steps">
        {[['01', 'Search your way', 'Start with LPU, a locality, a budget or a room type.'], ['02', 'Compare the details', 'Check availability, monthly cost and the things you care about.'], ['03', 'Meet the place', 'Send a visit request and keep its status in one place.']].map(([number, title, copy]) => <div className="how-step" key={number}><span>{number}</span><div><h3>{title}</h3><p>{copy}</p></div><Check size={17} /></div>)}
      </div>
    </section>

    <section className="campus-strip">
      <div className="page-wrap campus-strip-inner"><div><p className="eyebrow">Here for the next campus, too</p><h2>Start at LPU.<br /><em>Explore beyond.</em></h2><p>Browse student homes in Phagwara and Bengaluru from one place.</p></div><div className="city-links"><Link to="/explore?city=Phagwara"><GraduationCap size={21} /><span><strong>Phagwara</strong><small>Lovely Professional University</small></span><ArrowRight size={17} /></Link><Link to="/explore?city=Bengaluru"><MapPin size={21} /><span><strong>Bengaluru</strong><small>Christ, Jain and more</small></span><ArrowRight size={17} /></Link></div></div>
    </section>

    <section className="owner-cta page-wrap"><div><p className="eyebrow">For property owners</p><h2>Have a space students<br /><em>will love?</em></h2><p>Manage rooms and beds, respond to visit requests, and keep your listing current.</p></div><Link to="/register?role=owner" className="button button-light">List your property <ArrowRight size={17} /></Link></section>
  </>
}
