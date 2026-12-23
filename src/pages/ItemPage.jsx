import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2, KeyRound, Sparkles } from 'lucide-react'
import { imageSrc } from '../lib/api.js'
import { OPEN_STATUSES } from '../lib/matching.js'
import { formatDate, slug, timeAgo } from '../lib/format.js'
import { useLoad } from '../lib/useLoad.js'
import { CategoryIcon, ErrorBox, ItemCard, Loading, Notice, StatusPill, TypeTag } from '../components.jsx'

export default function ItemPage({ api, user, refresh, dataVersion }) {
  const { id } = useParams()
  const location = useLocation()
  const item = useLoad(() => api.getItem(id), [api, id, dataVersion])
  const matches = useLoad(() => api.getMatches(id), [api, id, dataVersion])

  if (item.loading && !item.data) return <div className="page"><Loading /></div>
  if (item.error) return <div className="page"><ErrorBox message={item.error} /><Link className="back-link" to="/browse">← Back to browse</Link></div>

  const data = item.data
  const isOwner = user?.id === data.reporterId
  const canClaim = data.type === 'FOUND' && OPEN_STATUSES.includes(data.status) && !isOwner

  return (
    <div className="page detail-page">
      <Link className="back-link" to="/browse">← Back to browse</Link>
      {location.state?.justReported && (
        <Notice kind="success">
          Report submitted. {location.state.matchCount
            ? `We found ${location.state.matchCount} possible ${location.state.matchCount === 1 ? 'match' : 'matches'}; see below.`
            : "No matches yet; we'll notify you when one is reported."}
        </Notice>
      )}
      <div className="detail-card">
        <div className={`detail-image cat-${slug(data.category)}`}>{data.imageUrl ? <img src={imageSrc(data.imageUrl)} alt={data.title} /> : <CategoryIcon category={data.category} className="item-glyph" />}</div>
        <div className="detail-info">
          <div className="tag-row"><TypeTag type={data.type} /><StatusPill status={data.status} /></div>
          <h1>{data.title}</h1>
          <p>{data.description}</p>
          <dl>
            <div><dt>Category</dt><dd>{data.category}</dd></div>
            <div><dt>Location</dt><dd>{data.location}</dd></div>
            <div><dt>Date {data.type === 'LOST' ? 'lost' : 'found'}</dt><dd>{formatDate(data.date)}</dd></div>
            <div><dt>Reported by</dt><dd>{isOwner ? 'You' : data.reporter?.name || 'Campus member'}</dd></div>
          </dl>
          {canClaim && <ClaimBox api={api} user={user} itemId={data.id} refresh={refresh} />}
          {data.type === 'FOUND' && data.status === 'CLAIMED' && <Notice kind="info">Ownership has been verified. The item is waiting at the Lost & Found office for collection.</Notice>}
          {data.type === 'LOST' && isOwner && OPEN_STATUSES.includes(data.status) && <p className="form-hint">Check the suggested matches below. If one is yours, open it and submit a claim.</p>}
        </div>
      </div>

      {OPEN_STATUSES.includes(data.status) && (
        <section className="section-block">
          <div className="section-head"><div><span><Sparkles className="inline-icon" />Smart matching</span><h2>Possible {data.type === 'LOST' ? 'found items' : 'owners'}</h2></div></div>
          {matches.loading && !matches.data ? <Loading /> : matches.error ? <ErrorBox message={matches.error} onRetry={matches.reload} /> : matches.data.length ? (
            <div className="item-grid">{matches.data.map((m) => <ItemCard key={m.item.id} item={m.item} match={m} />)}</div>
          ) : <div className="empty-state compact"><p>No likely matches yet. Reporters are notified automatically when one appears.</p></div>}
        </section>
      )}

      {data.events?.length > 0 && (
        <section className="section-block">
          <div className="section-head"><div><span>Recovery history</span><h2>Timeline</h2></div></div>
          <ol className="timeline">
            {data.events.map((event) => (
              <li key={event.id}><CheckCircle2 /><div><strong>{event.note}</strong><span>{timeAgo(event.createdAt)}</span></div></li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}

function ClaimBox({ api, user, itemId, refresh }) {
  const [open, setOpen] = useState(false)
  const [evidence, setEvidence] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!user) return <Link className="button primary" to="/login" state={{ from: `/item/${itemId}` }}><KeyRound />Sign in to claim</Link>
  if (done) return <Notice kind="success">Claim submitted. Staff will review your proof of ownership and notify you.</Notice>
  if (!open) return <button className="button primary" onClick={() => setOpen(true)}><KeyRound />This is mine: request to claim</button>

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.claimItem(itemId, evidence)
      setDone(true)
      refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="claim-form" onSubmit={submit}>
      <Notice>{error}</Notice>
      <label>Proof of ownership
        <textarea required rows="3" value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="Describe details only the owner would know: contents, marks, serial number, lock screen…" />
      </label>
      <div className="claim-actions">
        <button type="button" className="button secondary" onClick={() => setOpen(false)}>Cancel</button>
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit claim'}</button>
      </div>
    </form>
  )
}
