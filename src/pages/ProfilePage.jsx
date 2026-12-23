import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, LayoutDashboard, LogOut, ShieldCheck } from 'lucide-react'
import { CLAIM_LABELS, formatDate, initials, typeLabel } from '../lib/format.js'
import { useLoad } from '../lib/useLoad.js'
import { ErrorBox, Loading, Notice, StatusPill } from '../components.jsx'

export default function ProfilePage({ api, user, dataVersion, onLogout }) {
  const location = useLocation()
  const items = useLoad(() => api.myItems(), [api, user.id, dataVersion])
  const claims = useLoad(() => api.myClaims(), [api, user.id, dataVersion])

  return (
    <div className="page narrow-page">
      <Notice kind="success">{location.state?.notice}</Notice>
      <div className="profile-card">
        <div className="profile-avatar">{initials(user.name)}</div>
        <div className="profile-text">
          <h1>{user.name}</h1>
          <p>{user.email}</p>
          <span><ShieldCheck /> {user.role === 'ADMIN' ? 'Lost & Found staff' : 'Verified college account'}</span>
        </div>
        <div className="profile-actions">
          {user.role === 'ADMIN' && <Link className="button secondary" to="/admin"><LayoutDashboard />Admin</Link>}
          <button className="button secondary" onClick={onLogout}><LogOut />Sign out</button>
        </div>
      </div>

      <div className="profile-section">
        <h2>My reports</h2>
        {items.loading && !items.data ? <Loading /> : items.error ? <ErrorBox message={items.error} onRetry={items.reload} /> : items.data.length ? items.data.map((item) => (
          <Link className="profile-row" to={`/item/${item.id}`} key={item.id}>
            <div><strong>{item.title}</strong><span>{typeLabel(item.type)} · {item.location} · {formatDate(item.date)}</span></div>
            <div className="row-end"><StatusPill status={item.status} /><ChevronRight /></div>
          </Link>
        )) : <p className="muted">You haven't reported anything yet. <Link to="/report">Report an item</Link></p>}
      </div>

      <div className="profile-section">
        <h2>My claims</h2>
        {claims.loading && !claims.data ? <Loading /> : claims.error ? <ErrorBox message={claims.error} onRetry={claims.reload} /> : claims.data.length ? claims.data.map((claim) => (
          <Link className="profile-row" to={`/item/${claim.itemId}`} key={claim.id}>
            <div><strong>{claim.item?.title}</strong><span>Submitted {formatDate(claim.createdAt)}{claim.reviewNote ? ` · ${claim.reviewNote}` : ''}</span></div>
            <div className="row-end"><span className={`status-pill claim-${claim.status.toLowerCase()}`}>{CLAIM_LABELS[claim.status]}</span><ChevronRight /></div>
          </Link>
        )) : <p className="muted">No claims yet.</p>}
      </div>
    </div>
  )
}
