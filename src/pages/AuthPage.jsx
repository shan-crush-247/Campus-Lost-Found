import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogIn, Search, ShieldCheck, Sparkles, UserPlus } from 'lucide-react'
import { Notice } from '../components.jsx'

const FEATURES = [
  { icon: Search, text: 'Search every item reported across campus' },
  { icon: Sparkles, text: 'Smart matching finds likely owners for you' },
  { icon: Bell, text: 'Instant alerts the moment there’s a match' },
  { icon: ShieldCheck, text: 'Staff-verified handover, no fake claims' },
]

export default function AuthPage({ api, setUser, refresh, mode }) {
  const isLogin = mode === 'login'
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const user = isLogin ? await api.login(form) : await api.register(form)
      const from = location.state?.from
      setUser(user)
      refresh()
      navigate(from && from !== '/login' && from !== '/register' ? from : user.role === 'ADMIN' ? '/admin' : '/', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-intro">
        <div className="auth-brand">
          <div className="brand-mark"><ShieldCheck /></div>
          <div><strong>Valluvar College</strong><span>Campus Lost & Found</span></div>
        </div>
        <h1>Lost it on campus?<br /><span className="gradient-text">We’ll help you get it back.</span></h1>
        <p>One place for every student and staff member to report, search and recover belongings: no more WhatsApp forwards or notice boards.</p>
        <ul className="auth-features">
          {FEATURES.map(({ icon: Icon, text }, index) => (
            <li key={text} style={{ '--i': index }}><Icon />{text}</li>
          ))}
        </ul>
      </section>

      <form className="auth-card" onSubmit={submit}>
        <div className="auth-head">
          <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
          <p>{isLogin ? 'Sign in with your Valluvar College email.' : 'Only @valluvar.ac.in addresses can register.'}</p>
        </div>
        <div className="auth-switcher" role="tablist">
          <Link role="tab" aria-selected={isLogin} className={isLogin ? 'active' : ''} to="/login" state={location.state} replace>Sign in</Link>
          <Link role="tab" aria-selected={!isLogin} className={!isLogin ? 'active' : ''} to="/register" state={location.state} replace>Register</Link>
        </div>
        <Notice>{error}</Notice>
        {!isLogin && <label>Full name<input required value={form.name} onChange={update('name')} autoComplete="name" placeholder="Your name" /></label>}
        <label>College email<input required type="email" value={form.email} onChange={update('email')} placeholder="name@valluvar.ac.in" autoComplete="email" /></label>
        <label>Password<input required type="password" minLength={isLogin ? undefined : 8} value={form.password} onChange={update('password')} autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder={isLogin ? 'Your password' : 'At least 8 characters'} /></label>
        <button className="button primary auth-submit" type="submit" disabled={busy}>
          {isLogin ? <LogIn /> : <UserPlus />}{busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
        </button>
        {api.mode === 'demo' && isLogin && (
          <div className="demo-accounts">
            <strong>Demo accounts: tap to fill</strong>
            <button type="button" onClick={() => setForm({ ...form, email: 'arun.kumar@valluvar.ac.in', password: 'student123' })}><span>Student</span>arun.kumar@valluvar.ac.in</button>
            <button type="button" onClick={() => setForm({ ...form, email: 'admin@valluvar.ac.in', password: 'admin1234' })}><span>Staff admin</span>admin@valluvar.ac.in</button>
          </div>
        )}
        {api.mode === 'demo' && <p className="auth-footnote">Demo mode: data stays in this browser.</p>}
      </form>
    </div>
  )
}
