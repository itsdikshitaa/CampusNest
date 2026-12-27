import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthContext.jsx'
import { MarketplaceProvider } from './auth/MarketplaceContext.jsx'
import AppShell from './components/AppShell.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import HomePage from './pages/HomePage.jsx'
import ExplorePage from './pages/ExplorePage.jsx'
import PropertyPage from './pages/PropertyPage.jsx'
import SavedPage from './pages/SavedPage.jsx'
import ComparePage from './pages/ComparePage.jsx'
import MatchesPage from './pages/MatchesPage.jsx'
import VisitsPage from './pages/VisitsPage.jsx'
import OwnerDashboard from './pages/OwnerDashboard.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import AuthPage from './pages/AuthPage.jsx'

function RequireRole({ roles, children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="page-wrap route-loading"><div className="skeleton skeleton-line" /><div className="skeleton dashboard-skeleton" /></div>
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to={user.role === 'owner' ? '/owner' : user.role === 'admin' ? '/admin' : '/explore'} replace />
  return children
}

function AppRoutes() {
  return <AuthProvider><MarketplaceProvider><ErrorBoundary><Routes>
    <Route element={<AppShell />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/property/:identifier" element={<PropertyPage />} />
      <Route path="/matches" element={<RequireRole roles={['tenant']}><MatchesPage /></RequireRole>} />
      <Route path="/saved" element={<RequireRole roles={['tenant']}><SavedPage /></RequireRole>} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/visits" element={<RequireRole roles={['tenant']}><VisitsPage /></RequireRole>} />
      <Route path="/owner" element={<RequireRole roles={['owner']}><OwnerDashboard /></RequireRole>} />
      <Route path="/admin" element={<RequireRole roles={['admin']}><AdminDashboard /></RequireRole>} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="*" element={<div className="page-wrap not-found"><p className="eyebrow">Page not found</p><h1>This place <em>isn’t here.</em></h1><p>Try a home search or head back to CampusNest.</p><Link className="button button-dark" to="/">Back home</Link></div>} />
    </Route>
  </Routes></ErrorBoundary></MarketplaceProvider></AuthProvider>
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}
