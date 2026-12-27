import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Building2, CalendarDays, Compass, GitCompareArrows, Heart, Home, Menu, Search, ShieldCheck, Sparkles, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { useMarketplace } from '../auth/MarketplaceContext.jsx'

export default function AppShell() {
  const { user, logout } = useAuth()
  const { compareIds } = useMarketplace()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  async function signOut() {
    await logout()
    setMenuOpen(false)
    navigate('/')
  }
  const links = [
    ['/explore', 'Explore', Compass], ['/matches', 'Find my match', Sparkles],
    ...(compareIds.length ? [['/compare', 'Compare', GitCompareArrows]] : []),
    ...(user?.role === 'tenant' ? [['/saved', 'Saved', Heart], ['/visits', 'My visits', CalendarDays]] : []),
    ...(user?.role === 'owner' ? [['/owner', 'Owner studio', Building2]] : []),
    ...(user?.role === 'admin' ? [['/admin', 'Admin', ShieldCheck]] : [])
  ]
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/" aria-label="CampusNest home">
          <span className="brand-mark"><Home size={20} strokeWidth={2.5} /></span>
          <span>campus<span className="brand-light">nest</span><small>STUDENT HOMES</small></span>
        </Link>
        <nav className={'primary-nav' + (menuOpen ? ' open' : '')} aria-label="Primary navigation">
          {links.map(([to, label, Icon]) => <NavLink onClick={() => setMenuOpen(false)} key={to} to={to}>
            <Icon size={16} />{label}
          </NavLink>)}
          <button className="nav-owner" onClick={() => { navigate(user?.role === 'owner' ? '/owner' : '/register?role=owner'); setMenuOpen(false) }}>
            <Building2 size={16} />List your PG
          </button>
        </nav>
        <div className="account-actions">
          {user ? <>
            <span className="user-greeting">Hi, {user.name.split(' ')[0]}</span>
            <button className="quiet-button" onClick={signOut}>Sign out</button>
          </> : <>
            <Link className="quiet-button login-link" to="/login">Log in</Link>
            <Link className="button button-dark button-small" to="/register">Join free</Link>
          </>}
        </div>
        <button className="menu-toggle" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setMenuOpen(value => !value)}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
    <main id="main-content"><Outlet /></main>
    <footer className="site-footer">
      <div className="footer-inner">
        <Link className="brand footer-brand" to="/"><span className="brand-mark"><Home size={18} /></span><span>campus<span className="brand-light">nest</span></span></Link>
        <p>Find a place that feels like yours.</p>
        <div><Link to="/explore"><Search size={15} />Explore homes</Link><Link to="/register?role=owner"><Building2 size={15} />List a property</Link></div>
        <small>Built for students. Starting with LPU, Phagwara.</small>
      </div>
    </footer>
  </>
}
