import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Box, CheckCircle2, ClipboardCheck, KeyRound, PackageSearch, Search, X } from 'lucide-react'
import { CLAIM_LABELS, formatDate, STATUS_LABELS, typeLabel } from '../lib/format.js'
import { useLoad } from '../lib/useLoad.js'
import { ErrorBox, Loading, Notice, StatusPill, TypeTag } from '../components.jsx'

const TABS = [
  { key: 'claims', label: 'Ownership claims', icon: KeyRound },
  { key: 'verify', label: 'Verify found items', icon: ClipboardCheck },
  { key: 'items', label: 'All reports', icon: Box },
]

export default function AdminPage({ api, refresh, dataVersion }) {
  const [tab, setTab] = useState('claims')
  const [message, setMessage] = useState({ kind: '', text: '' })
  const stats = useLoad(() => api.stats(), [api, dataVersion])
  const claims = useLoad(() => api.adminClaims(), [api, dataVersion])
  const items = useLoad(() => api.listItems(), [api, dataVersion])

  const run = async (action, success) => {
    setMessage({ kind: '', text: '' })
    try {
      await action()
      setMessage({ kind: 'success', text: success })
      refresh()
    } catch (err) {
      setMessage({ kind: 'error', text: err.message })
    }
  }

  const pendingClaims = (claims.data || []).filter((c) => c.status === 'PENDING')
  const toVerify = (items.data || []).filter((i) => i.status === 'PENDING_REVIEW')
  const s = stats.data || {}
  const counts = { claims: pendingClaims.length, verify: toVerify.length }

  return (
    <div className="page">
      <div className="page-head"><div><span>Staff console</span><h1>Administration</h1></div></div>
      <section className="quick-grid four">
        <div className="stat-card tone-violet"><div className="stat-icon"><Box /></div><div><strong>{s.lost ?? '–'}</strong><span>Lost reports</span></div></div>
        <div className="stat-card tone-cyan"><div className="stat-icon"><PackageSearch /></div><div><strong>{s.found ?? '–'}</strong><span>Found reports</span></div></div>
        <div className="stat-card tone-gold"><div className="stat-icon"><KeyRound /></div><div><strong>{s.pendingClaims ?? '–'}</strong><span>Claims to review</span></div></div>
        <div className="stat-card tone-green"><div className="stat-icon"><CheckCircle2 /></div><div><strong>{s.recovered ?? '–'}</strong><span>Returned</span></div></div>
      </section>

      <div className="tabs" role="tablist">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
            <Icon />{label}{counts[key] > 0 && <span className="count">{counts[key]}</span>}
          </button>
        ))}
      </div>
      <Notice kind={message.kind}>{message.text}</Notice>

      {tab === 'claims' && (claims.loading && !claims.data ? <Loading /> : claims.error ? <ErrorBox message={claims.error} onRetry={claims.reload} /> : (
        <ClaimList claims={claims.data} onReview={(claim, status, note) => run(() => api.reviewClaim(claim.id, status, note), status === 'APPROVED' ? 'Claim approved; the owner has been notified.' : 'Claim rejected; the claimant has been notified.')} />
      ))}

      {tab === 'verify' && (items.loading && !items.data ? <Loading /> : toVerify.length ? (
        <div className="admin-list">
          {toVerify.map((item) => (
            <div className="admin-card" key={item.id}>
              <div className="admin-card-main">
                <div className="tag-row"><TypeTag type={item.type} /><span className="muted">{item.category} · {item.location} · {formatDate(item.date)}</span></div>
                <Link to={`/item/${item.id}`}><h3>{item.title}</h3></Link>
                <p>{item.description}</p>
                <span className="muted">Reported by {item.reporter?.name || 'unknown'}</span>
              </div>
              <div className="admin-card-actions">
                <button className="button primary" onClick={() => run(() => api.setItemStatus(item.id, 'SEARCHING'), `"${item.title}" verified and listed.`)}><CheckCircle2 />Verify & list</button>
                <button className="button secondary" onClick={() => run(() => api.setItemStatus(item.id, 'CLOSED', 'Report rejected by staff'), `"${item.title}" closed.`)}><X />Reject</button>
              </div>
            </div>
          ))}
        </div>
      ) : <div className="empty-state compact"><p>No found items waiting for verification.</p></div>)}

      {tab === 'items' && (items.loading && !items.data ? <Loading /> : items.error ? <ErrorBox message={items.error} onRetry={items.reload} /> : (
        <ItemTable items={items.data} onStatus={(item, status) => run(() => api.setItemStatus(item.id, status), `"${item.title}" set to ${STATUS_LABELS[status]}.`)} />
      ))}
    </div>
  )
}

function ClaimList({ claims, onReview }) {
  const [filter, setFilter] = useState('PENDING')
  const [notes, setNotes] = useState({})
  const shown = claims.filter((c) => filter === 'ALL' || c.status === filter)

  return (
    <>
      <div className="chip-row">
        {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((key) => (
          <button key={key} className={filter === key ? 'chip active' : 'chip'} onClick={() => setFilter(key)}>{key === 'ALL' ? 'All' : CLAIM_LABELS[key]}</button>
        ))}
      </div>
      {shown.length === 0 ? <div className="empty-state compact"><p>No claims in this list.</p></div> : (
        <div className="admin-list">
          {shown.map((claim) => (
            <div className="admin-card" key={claim.id}>
              <div className="admin-card-main">
                <div className="tag-row"><span className={`status-pill claim-${claim.status.toLowerCase()}`}>{CLAIM_LABELS[claim.status]}</span><span className="muted">{formatDate(claim.createdAt)}</span></div>
                <Link to={`/item/${claim.itemId}`}><h3>{claim.item?.title}</h3></Link>
                <span className="muted">Found at {claim.item?.location}. Finder's description: {claim.item?.description}</span>
                <blockquote><strong>{claim.claimant?.name}</strong> ({claim.claimant?.email}) says: {claim.evidence}</blockquote>
                {claim.reviewNote && <span className="muted">Note: {claim.reviewNote}</span>}
              </div>
              {claim.status === 'PENDING' && (
                <div className="admin-card-actions">
                  <input placeholder="Note to claimant (optional)" value={notes[claim.id] || ''} onChange={(e) => setNotes({ ...notes, [claim.id]: e.target.value })} />
                  <button className="button primary" onClick={() => onReview(claim, 'APPROVED', notes[claim.id])}><CheckCircle2 />Approve</button>
                  <button className="button secondary" onClick={() => onReview(claim, 'REJECTED', notes[claim.id])}><X />Reject</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function ItemTable({ items, onStatus }) {
  const [query, setQuery] = useState('')
  const shown = useMemo(() => items.filter((i) => `${i.title} ${i.location} ${i.category}`.toLowerCase().includes(query.toLowerCase())), [items, query])
  return (
    <>
      <div className="filter-bar"><label className="search-box"><Search /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter reports" aria-label="Filter reports" /></label></div>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th>Item</th><th>Type</th><th>Location</th><th>Date</th><th>Status</th><th>Update</th></tr></thead>
          <tbody>
            {shown.map((item) => (
              <tr key={item.id}>
                <td><Link to={`/item/${item.id}`}>{item.title}</Link><small>{item.category}</small></td>
                <td>{typeLabel(item.type)}</td>
                <td>{item.location}</td>
                <td>{formatDate(item.date)}</td>
                <td><StatusPill status={item.status} /></td>
                <td>
                  <select value={item.status} onChange={(e) => onStatus(item, e.target.value)} aria-label={`Status for ${item.title}`}>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
