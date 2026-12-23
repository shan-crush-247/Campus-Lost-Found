import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell, CheckCircle2, ClipboardList, KeyRound, LayoutDashboard, LayoutGrid, LogOut, Moon, PackageSearch, Plus, Search,
  ShieldCheck, Sparkles, Sun, X,
} from 'lucide-react'
import { connect } from './lib/api.js'
import { initials, timeAgo } from './lib/format.js'
import { Loading } from './components.jsx'
import HomePage from './pages/HomePage.jsx'
import BrowsePage from './pages/BrowsePage.jsx'
import ReportPage from './pages/ReportPage.jsx'
import ItemPage from './pages/ItemPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import './App.css'

const NOTIFICATION_ICONS = { MATCH: Sparkles, CLAIM: KeyRound, INFO: PackageSearch }
const THEME_KEY = 'campus-lost-found-theme'
const readTheme = () => { try { return localStorage.getItem(THEME_KEY) || 'dark' } catch { return 'dark' } }

const PAGE_TITLES = { '/': 'Dashboard', '/browse': 'Browse items', '/report': 'Report an item', '/profile': 'My activity', '/admin': 'Administration' }

function App() {
  const [theme, setTheme] = useState(readTheme)
  const [api, setApi] = useState(null)
  const [user, setUser] = useState(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [dataVersion, setDataVersion] = useState(0)
  const navigate = useNavigate()
  const location = useLocation()
  const popoverRef = useRef(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#070b1f' : '#eceeff')
    try { localStorage.setItem(THEME_KEY, theme) } catch { /* preference not saved */ }
  }, [theme])

  useEffect(() => {
    connect().then(async (client) => {
      setUser(await client.restore())
      setApi(client)
    })
  }, [])

  const loadNotifications = useCallback(() => {
    if (api && user) api.notifications().then(setNotifications).catch(() => {})
  }, [api, user])

  // Any mutation calls refresh() so pages and notifications pick up new state.
  const refresh = useCallback(() => setDataVersion((v) => v + 1), [])

  useEffect(() => {
    loadNotifications()
    const timer = setInterval(loadNotifications, 20000)
    return () => clearInterval(timer)
  }, [loadNotifications, dataVersion])

  useEffect(() => {
    if (!notificationsOpen) return
    const close = (event) => { if (!popoverRef.current?.contains(event.target)) setNotificationsOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [notificationsOpen])

  if (!api) return <div className="app-shell"><div className="app-bg" aria-hidden="true" /><Loading label="Connecting to campus Lost & Found…" /></div>

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark')
  const themeButton = (
    <button className="icon-button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </button>
  )
  const ctx = { api, user, setUser, refresh, dataVersion }

  // Signed-out visitors only see the sign-in screen; the app chrome appears after login.
  if (!user) {
    return (
      <div className="auth-shell">
        <div className="app-bg" aria-hidden="true" />
        <div className="theme-toggle floating">{themeButton}</div>
        <Routes>
          <Route path="/login" element={<AuthPage {...ctx} mode="login" />} />
          <Route path="/register" element={<AuthPage {...ctx} mode="register" />} />
          <Route path="*" element={<Navigate to="/login" replace state={{ from: location.pathname }} />} />
        </Routes>
      </div>
    )
  }

  const unread = notifications.filter((n) => !n.read).length
  const isAdmin = user.role === 'ADMIN'
  const pageTitle = location.pathname.startsWith('/item/') ? 'Item details' : PAGE_TITLES[location.pathname] || ''

  const logout = async () => {
    await api.logout()
    setUser(null)
    setNotifications([])
    navigate('/login', { replace: true })
  }

  const openNotification = async (notification) => {
    setNotificationsOpen(false)
    if (!notification.read) await api.markRead([notification.id]).catch(() => {})
    loadNotifications()
    if (notification.itemId) navigate(`/item/${notification.itemId}`)
  }

  const markAllRead = async () => {
    await api.markRead().catch(() => {})
    loadNotifications()
  }

  const navLinks = [
    { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutGrid, end: true },
    { to: '/browse', label: 'Browse items', short: 'Browse', icon: Search },
    { to: '/profile', label: 'My activity', short: 'Activity', icon: ClipboardList },
    ...(isAdmin ? [{ to: '/admin', label: 'Administration', short: 'Admin', icon: LayoutDashboard }] : []),
  ]

  return (
    <div className="app-shell has-sidebar">
      <div className="app-bg" aria-hidden="true" />

      {/* Desktop: fixed sidebar */}
      <aside className="sidebar">
        <Link className="brand" to="/">
          <div className="brand-mark"><ShieldCheck /></div>
          <div><strong>Valluvar College</strong><span>Lost & Found</span></div>
        </Link>
        <nav className="side-nav" aria-label="Main">
          <span className="side-label">Menu</span>
          {navLinks.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}><Icon /><span>{label}</span></NavLink>
          ))}
        </nav>
        <div className="side-tip">
          <Sparkles />
          <strong>Found something?</strong>
          <span>Hand it to the Lost & Found office and report it here so the owner gets notified.</span>
        </div>
        <div className="side-user">
          <div className="avatar">{initials(user.name)}</div>
          <div className="side-user-text"><strong>{user.name}</strong><span>{isAdmin ? 'Staff admin' : 'Student'}</span></div>
          <button className="icon-button" onClick={logout} aria-label="Sign out"><LogOut /></button>
        </div>
      </aside>

      <div className="main-column">
        {api.mode === 'demo' && <div className="demo-banner">Demo mode: data is stored in this browser only.</div>}
        <header className="topbar">
          <Link className="brand mobile-only" to="/">
            <div className="brand-mark"><ShieldCheck /></div>
            <div><strong>Valluvar College</strong><span>Lost & Found</span></div>
          </Link>
          <h1 className="topbar-title desktop-only">{pageTitle}</h1>
          <div className="top-actions" ref={popoverRef}>
            {themeButton}
            <button className="icon-button notification-button" onClick={() => setNotificationsOpen(!notificationsOpen)} aria-label={`Notifications, ${unread} unread`}>
              <Bell />{unread > 0 && <span className="badge">{unread > 9 ? '9+' : unread}</span>}
            </button>
            <button className="avatar mobile-only" onClick={() => navigate('/profile')} aria-label="My activity">{initials(user.name)}</button>
            {notificationsOpen && (
              <div className="notification-popover">
                <div className="popover-head">
                  <strong>Notifications</strong>
                  <div>
                    {unread > 0 && <button className="text-button" onClick={markAllRead}>Mark all read</button>}
                    <button onClick={() => setNotificationsOpen(false)} aria-label="Close notifications"><X /></button>
                  </div>
                </div>
                {notifications.length === 0 && <p className="popover-empty">You're all caught up.</p>}
                <div className="notification-list">
                  {notifications.map((n) => {
                    const Icon = NOTIFICATION_ICONS[n.type] || CheckCircle2
                    return (
                      <button key={n.id} className={`notification-row ${n.read ? '' : 'unread'}`} onClick={() => openNotification(n)}>
                        <Icon />
                        <div><strong>{n.title}</strong><span>{n.message}</span><small>{timeAgo(n.createdAt)}</small></div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </header>

        <main key={location.pathname} className="route-view">
          <Routes location={location}>
            <Route path="/" element={<HomePage {...ctx} notifications={notifications} />} />
            <Route path="/browse" element={<BrowsePage {...ctx} />} />
            <Route path="/report" element={<ReportPage {...ctx} />} />
            <Route path="/item/:id" element={<ItemPage {...ctx} />} />
            <Route path="/profile" element={<ProfilePage {...ctx} onLogout={logout} />} />
            <Route path="/admin" element={isAdmin ? <AdminPage {...ctx} /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {/* Mobile: bottom tab bar */}
      <nav className="tab-bar" aria-label="Quick navigation">
        {navLinks.map(({ to, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}><Icon /><span>{short}</span></NavLink>
        ))}
      </nav>

      {/* Floating report button; keyed by route so its entrance animation replays on each screen. */}
      {location.pathname !== '/report' && (
        <Link key={location.pathname} className="fab" to="/report" aria-label="Report an item">
          <span className="fab-icon"><Plus /></span>
          <span className="fab-label">Report item</span>
        </Link>
      )}
    </div>
  )
}

export default App
