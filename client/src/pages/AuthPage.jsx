import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Home, LockKeyhole } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'

export default function AuthPage({ mode = 'login' }) {
  const { user, login, register } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [role, setRole] = useState(searchParams.get('role') === 'owner' ? 'owner' : 'tenant')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [values, setValues] = useState({ name: '', email: '', password: '', phone: '' })
  if (user) return <Navigate to={user.role === 'owner' ? '/owner' : user.role === 'admin' ? '/admin' : '/explore'} replace />
  const isRegister = mode === 'register'
  function update(key) { return event => setValues(current => ({ ...current, [key]: event.target.value })) }
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const account = isRegister ? await register({ ...values, role }) : await login(values.email, values.password)
      navigate(account.role === 'owner' ? '/owner' : account.role === 'admin' ? '/admin' : '/explore')
    } catch (reason) { setError(reason.message); setBusy(false) }
  }
  return <div className="auth-page">
    <div className="auth-visual"><Link className="auth-back" to="/"><ArrowLeft size={16} /> Back to CampusNest</Link><div className="auth-visual-copy"><span className="auth-home-icon"><Home size={25} /></span><p className="eyebrow">A good place changes everything</p><h1>Make room<br />for <em>what’s next.</em></h1><p>Find a student home near campus, with the details that help you choose.</p></div><small>CampusNest · Student homes, starting at LPU</small></div>
    <div className="auth-form-side"><form className="auth-form" onSubmit={submit}>
      <p className="eyebrow">{isRegister ? 'Start your CampusNest account' : 'Good to have you back'}</p>
      <h2>{isRegister ? 'Create your account' : 'Log in to CampusNest'}</h2>
      <p className="auth-subcopy">{isRegister ? 'Save homes, compare your options and plan a visit.' : 'Your saved homes and plans are right where you left them.'}</p>
      {isRegister && <div className="role-tabs" role="group" aria-label="Account type"><button type="button" aria-pressed={role === 'tenant'} onClick={() => setRole('tenant')}>I’m a student</button><button type="button" aria-pressed={role === 'owner'} onClick={() => setRole('owner')}>I own a PG</button></div>}
      {isRegister && <label>Full name<input required minLength="2" maxLength="80" autoComplete="name" value={values.name} onChange={update('name')} placeholder="Your name" /></label>}
      <label>Email address<input required type="email" autoComplete="email" value={values.email} onChange={update('email')} placeholder="you@example.com" /></label>
      {isRegister && <label>Phone number <span className="optional-label">optional</span><input type="tel" autoComplete="tel" maxLength="30" value={values.phone} onChange={update('phone')} placeholder="For visit coordination" /></label>}
      <label>Password<div className="password-input"><input required type={showPassword ? 'text' : 'password'} minLength={isRegister ? 10 : 1} maxLength="128" autoComplete={isRegister ? 'new-password' : 'current-password'} value={values.password} onChange={update('password')} placeholder={isRegister ? 'At least 10 characters' : 'Your password'} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}{!busy && <ArrowRight size={17} />}</button>
      <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to CampusNest?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></p>
      <p className="auth-privacy"><LockKeyhole size={14} />Your password is encrypted. We never share your login details.</p>
    </form></div>
  </div>
}
