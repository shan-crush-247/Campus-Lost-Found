import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Box, CheckCircle2, ClipboardCheck, KeyRound, PackageSearch, Search, X } from 'lucide-react'
import { CLAIM_LABELS, formatDate, reference, slug, STATUS_LABELS, typeLabel } from '../lib/format.js'
import { yearLabel } from '../lib/profile.js'
import { useLoad } from '../lib/useLoad.js'
import { Avatar, CategoryIcon, ErrorBox, Loading, Notice, StatusPill, TypeTag } from '../components.jsx'

const TABS = [
  { key: 'claims', label: 'Ownership claims', icon: KeyRound },
  { key: 'verify', label: 'Verify found items', icon: ClipboardCheck },
  { key: 'items', label: 'All reports', icon: Box },
]

const ALL_ITEMS = { type: 'ALL', status: 'ALL' }

export default function AdminPage({ api, refresh, dataVersion }) {
  const [tab, setTab] = useState('claims')
  const [itemFilter, setItemFilter] = useState(ALL_ITEMS)
  const listRef = useRef(null)
  const scrollToList = () => requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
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

  // Each stat tile opens the list it counts.
  const tiles = [
    { key: 'lost', label: 'Lost reports', value: s.lost, icon: Box, tone: 'violet', hint: 'View all lost reports', open: () => showItems({ type: 'LOST', status: 'ALL' }) },
    { key: 'found', label: 'Found reports', value: s.found, icon: PackageSearch, tone: 'cyan', hint: 'View all found reports', open: () => showItems({ type: 'FOUND', status: 'ALL' }) },
    { key: 'claims', label: 'Claims to review', value: s.pendingClaims, icon: KeyRound, tone: 'gold', hint: 'Review ownership proof', open: () => setTab('claims') },
    { key: 'returned', label: 'Returned', value: s.recovered, icon: CheckCircle2, tone: 'green', hint: 'View returned items', open: () => showItems({ type: 'ALL', status: 'RECOVERED' }) },
  ]
  const activeTile = tab === 'claims' ? 'claims'
    : tab !== 'items' ? null
      : itemFilter.status === 'RECOVERED' ? 'returned' : itemFilter.type === 'LOST' ? 'lost' : itemFilter.type === 'FOUND' ? 'found' : null

  function showItems(filter) {
    setItemFilter(filter)
    setTab('items')
  }

  return (
    <div className="page">
      <div className="page-head"><div><span>Staff console</span><h1>Administration</h1></div></div>
      <section className="kpi-row admin-kpis">
        {tiles.map(({ key, label, value, icon: Icon, tone, hint, open }) => (
          <button key={key} type="button" className={`kpi tone-${tone} ${activeTile === key ? 'selected' : ''}`} onClick={() => { open(); scrollToList() }} aria-pressed={activeTile === key}>
            <div className="kpi-top"><span>{label}</span><div className="kpi-icon"><Icon /></div></div>
            <strong>{value ?? '–'}</strong>
            <small>{hint} →</small>
          </button>
        ))}
      </section>

      <div className="tabs" role="tablist" ref={listRef}>
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => (key === 'items' ? showItems(ALL_ITEMS) : setTab(key))}>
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
        <ItemTable items={items.data} filter={itemFilter} onFilter={setItemFilter} onStatus={(item, status) => run(() => api.setItemStatus(item.id, status), `"${item.title}" set to ${STATUS_LABELS[status]}.`)} />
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
                <div className="claimant">
                  <Avatar user={claim.claimant} />
                  <div>
                    <strong>{claim.claimant?.name}</strong>
                    <span>{[claim.claimant?.registerNo, claim.claimant?.programme && claim.claimant?.department ? `${claim.claimant.programme} ${claim.claimant.department}` : claim.claimant?.department, yearLabel(claim.claimant?.year), claim.claimant?.section && `Sec ${claim.claimant.section}`].filter(Boolean).join(' · ') || 'Profile not completed'}</span>
                    <span>{claim.claimant?.email}{claim.claimant?.mobile ? ` · +91 ${claim.claimant.mobile}` : ''}</span>
                  </div>
                </div>
                <blockquote><strong>Proof of ownership:</strong> {claim.evidence}</blockquote>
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

function ItemTable({ items, filter, onFilter, onStatus }) {
  const [query, setQuery] = useState('')
  const shown = useMemo(() => items.filter((i) =>
    (filter.type === 'ALL' || i.type === filter.type)
    && (filter.status === 'ALL' || i.status === filter.status)
    && `${i.title} ${i.location} ${i.category} ${i.reporter?.name || ''}`.toLowerCase().includes(query.toLowerCase()),
  ), [items, query, filter])
  return (
    <>
      <div className="filter-bar">
        <label className="search-box"><Search /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by item, place or reporter" aria-label="Filter reports" /></label>
        <select value={filter.type} onChange={(e) => onFilter({ ...filter, type: e.target.value })} aria-label="Report type">
          <option value="ALL">Lost & found</option><option value="LOST">Lost</option><option value="FOUND">Found</option>
        </select>
        <select value={filter.status} onChange={(e) => onFilter({ ...filter, status: e.target.value })} aria-label="Status">
          <option value="ALL">Any status</option>{Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <p className="result-count">{shown.length} {shown.length === 1 ? 'report' : 'reports'}</p>
      {shown.length === 0 ? <div className="empty-state compact"><p>No reports match these filters.</p></div> : (
      <div className="report-rows">
        {shown.map((item) => (
          <div className={`report-row cat-${slug(item.category)}`} key={item.id}>
            <Link to={`/item/${item.id}`} className="report-preview">
              <div className="row-thumb"><CategoryIcon category={item.category} /></div>
              <div className="row-main">
                <strong>{item.title}</strong>
                <span><b className={`type-dot ${item.type.toLowerCase()}`}>{typeLabel(item.type)}</b> · {item.category} · {item.location}</span>
                <span>By {item.reporter?.name || 'unknown'} · submitted {formatDate(item.createdAt)} · {reference(item.id)}</span>
              </div>
            </Link>
            <div className="report-status">
              <StatusPill status={item.status} />
              <select value={item.status} onChange={(e) => onStatus(item, e.target.value)} aria-label={`Update status for ${item.title}`}>
                {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>
        ))}
      </div>
      )}
    </>
  )
}
