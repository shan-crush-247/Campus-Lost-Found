import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, AlertTriangle, Backpack, BookOpen, CalendarDays, FileText, IdCard, KeyRound, Laptop, Loader2, MapPin, Package, Sparkles, Wallet,
} from 'lucide-react'
import { imageSrc } from './lib/api.js'
import { formatDate, initials, slug, STATUS_LABELS, typeLabel } from './lib/format.js'

const CATEGORY_ICONS = {
  Electronics: Laptop, Accessories: Wallet, 'ID Cards': IdCard, Books: BookOpen,
  Keys: KeyRound, Personal: Backpack, Documents: FileText, Other: Package,
}

export function CategoryIcon({ category, ...props }) {
  const Icon = CATEGORY_ICONS[category] || Package
  return <Icon {...props} />
}

export function Avatar({ user, className = '' }) {
  return (
    <span className={`avatar ${className}`}>
      {user?.photoUrl ? <img src={imageSrc(user.photoUrl)} alt="" /> : initials(user?.name)}
    </span>
  )
}

export function StatusPill({ status }) {
  return <span className={`status-pill ${status.toLowerCase()}`}>{STATUS_LABELS[status] || status}</span>
}

export function TypeTag({ type }) {
  return <span className={`item-type ${type.toLowerCase()}`}>{typeLabel(type)}</span>
}

export function ItemCard({ item, match }) {
  return (
    <Link className={`item-card cat-${slug(item.category)}`} to={`/item/${item.id}`}>
      <div className="item-thumb">
        {item.imageUrl ? <img src={imageSrc(item.imageUrl)} alt="" /> : <CategoryIcon category={item.category} />}
      </div>
      <div className="item-content">
        <div className="item-top">
          <TypeTag type={item.type} />
          <span className="category">{item.category}</span>
          {match && <span className="match-score"><Sparkles />{match.score}%</span>}
        </div>
        <h3>{item.title}</h3>
        <div className="item-meta">
          <span className="item-line"><MapPin />{item.location}</span>
          <span className="item-line"><CalendarDays />{formatDate(item.date)}</span>
        </div>
        {match && <p className="match-reasons">{match.reasons.join(' · ')}</p>}
      </div>
      <StatusPill status={item.status} />
    </Link>
  )
}

export function Loading({ label = 'Loading…' }) {
  return <div className="state-box"><Loader2 className="spin" /><p>{label}</p></div>
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="state-box error">
      <AlertCircle /><p>{message}</p>
      {onRetry && <button className="button secondary" onClick={onRetry}>Try again</button>}
    </div>
  )
}

// Modal confirmation for destructive actions. Escape or the backdrop cancels.
export function ConfirmDialog({ title, message, confirmLabel, tone = 'danger', busy, error, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape' && !busy) onCancel() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onCancel])

  return (
    <div className="dialog-backdrop" onMouseDown={() => !busy && onCancel()}>
      <div className={`dialog ${tone}`} role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-icon"><AlertTriangle /></div>
        <h2 id="dialog-title">{title}</h2>
        <p>{message}</p>
        <Notice>{error}</Notice>
        <div className="dialog-actions">
          <button className="button secondary" onClick={onCancel} disabled={busy} autoFocus>Keep report</button>
          <button className={`button ${tone}`} onClick={onConfirm} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function Notice({ kind = 'error', children }) {
  if (!children) return null
  return <div className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>
}
