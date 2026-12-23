import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Ban, CheckCircle2, KeyRound, Sparkles, Trash2 } from 'lucide-react'
import { imageSrc } from '../lib/api.js'
import { OPEN_STATUSES } from '../lib/matching.js'
import { formatDate, formatDateTime, reference, slug, timeAgo, typeLabel } from '../lib/format.js'
import { useLoad } from '../lib/useLoad.js'
import { CategoryIcon, ConfirmDialog, ErrorBox, ItemCard, Loading, Notice, StatusPill, TypeTag } from '../components.jsx'

const CONFIRM = {
  cancel: {
    title: 'Cancel this report?',
    message: 'It will be marked as closed and removed from matching. Anyone with a pending claim is notified. The report and its history are kept.',
    confirmLabel: 'Cancel report',
    tone: 'warning',
  },
  delete: {
    title: 'Delete this report permanently?',
    message: 'The report, its photo, its history and any claims on it are removed for good. This cannot be undone.',
    confirmLabel: 'Delete report',
    tone: 'danger',
  },
}

export default function ItemPage({ api, user, refresh, dataVersion }) {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const item = useLoad(() => api.getItem(id), [api, id, dataVersion])
  const matches = useLoad(() => api.getMatches(id), [api, id, dataVersion])
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/browse'))

  if (item.loading && !item.data) return <div className="page"><Loading /></div>
  if (item.error) return <div className="page"><ErrorBox message={item.error} /><button className="back-link" onClick={goBack}><ArrowLeft />Back</button></div>

  const data = item.data
  const isOwner = user?.id === data.reporterId
  const isOpen = OPEN_STATUSES.includes(data.status)
  const canClaim = data.type === 'FOUND' && isOpen && !isOwner
  const lastEvent = data.events?.at(-1)
  const verb = data.type === 'LOST' ? 'lost' : 'found'

  const runAction = async () => {
    setBusy(true)
    setActionError('')
    try {
      if (confirm === 'delete') {
        await api.deleteItem(data.id)
        refresh()
        navigate('/profile', { replace: true, state: { notice: `“${data.title}” was deleted.` } })
        return
      }
      await api.cancelItem(data.id)
      setConfirm(null)
      setNotice('Your report was cancelled. It no longer appears in matching.')
      refresh()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const details = [
    ['Submitted by', isOwner ? `${data.reporter?.name || 'You'} (you)` : data.reporter?.name || 'Campus member'],
    ['Submitted on', formatDateTime(data.createdAt)],
    [`Date ${verb}`, formatDate(data.date)],
    ['Location', data.location],
    ['Category', data.category],
    ['Report type', `${typeLabel(data.type)} item`],
    ['Last updated', lastEvent ? `${formatDateTime(lastEvent.createdAt)}` : formatDateTime(data.createdAt)],
    ['Reference no.', reference(data.id)],
  ]

  return (
    <div className="page detail-page">
      <button className="back-link" onClick={goBack}><ArrowLeft />Back</button>
      {location.state?.justReported && (
        <Notice kind="success">
          Report submitted. {location.state.matchCount
            ? `We found ${location.state.matchCount} possible ${location.state.matchCount === 1 ? 'match' : 'matches'}; see below.`
            : "No matches yet; we'll notify you when one is reported."}
        </Notice>
      )}
      <Notice kind="success">{notice}</Notice>

      <section className={`detail-hero cat-${slug(data.category)}`}>
        <div className="detail-thumb">
          {data.imageUrl ? <img src={imageSrc(data.imageUrl)} alt={data.title} /> : <CategoryIcon category={data.category} />}
        </div>
        <div className="detail-heading">
          <div className="tag-row"><TypeTag type={data.type} /><StatusPill status={data.status} /><span className="ref-chip">{reference(data.id)}</span></div>
          <h1>{data.title}</h1>
          <p>{data.description}</p>
        </div>
      </section>

      <div className="detail-layout">
        <div className="detail-main">
          <section className="panel">
            <div className="panel-head"><h3>Report information</h3></div>
            <dl className="info-grid">
              {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </section>

          {isOpen && (
            <section className="panel">
              <div className="panel-head"><h3><Sparkles className="panel-icon gold" />Possible {data.type === 'LOST' ? 'found items' : 'owners'}</h3></div>
              {matches.loading && !matches.data ? <Loading /> : matches.error ? <ErrorBox message={matches.error} onRetry={matches.reload} /> : matches.data.length ? (
                <div className="item-grid compact">{matches.data.map((m) => <ItemCard key={m.item.id} item={m.item} match={m} />)}</div>
              ) : <p className="muted">No likely matches yet. Reporters are notified automatically when one appears.</p>}
            </section>
          )}

          {data.events?.length > 0 && (
            <section className="panel">
              <div className="panel-head"><h3>Recovery history</h3></div>
              <ol className="timeline">
                {data.events.map((event) => (
                  <li key={event.id}><CheckCircle2 /><div><strong>{event.note}</strong><span>{formatDateTime(event.createdAt)} · {timeAgo(event.createdAt)}</span></div></li>
                ))}
              </ol>
            </section>
          )}
        </div>

        <aside className="detail-side">
          {canClaim && (
            <section className="panel">
              <div className="panel-head"><h3><KeyRound className="panel-icon" />Is this yours?</h3></div>
              <ClaimBox api={api} user={user} itemId={data.id} refresh={refresh} />
            </section>
          )}
          {data.type === 'FOUND' && data.status === 'CLAIMED' && (
            <Notice kind="info">Ownership has been verified. The item is waiting at the Lost & Found office for collection.</Notice>
          )}
          {isOwner && (
            <section className="panel owner-panel">
              <div className="panel-head"><h3>Manage your report</h3></div>
              <p className="muted">
                {isOpen
                  ? data.type === 'LOST' ? 'Found it yourself? Cancel the report so nobody keeps searching.' : 'Reported by mistake? You can cancel or delete it.'
                  : data.status === 'CLAIMED' ? 'A verified owner is collecting this item, so it can’t be cancelled or deleted.' : 'This report is no longer open.'}
              </p>
              <div className="owner-actions">
                {isOpen && <button className="button warning-outline" onClick={() => { setActionError(''); setConfirm('cancel') }}><Ban />Cancel report</button>}
                {data.status !== 'CLAIMED' && <button className="button danger-outline" onClick={() => { setActionError(''); setConfirm('delete') }}><Trash2 />Delete report</button>}
              </div>
            </section>
          )}
        </aside>
      </div>

      {confirm && (
        <ConfirmDialog {...CONFIRM[confirm]} busy={busy} error={actionError} onConfirm={runAction} onCancel={() => setConfirm(null)} />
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
