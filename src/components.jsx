import { Link } from 'react-router-dom'
import {
  AlertCircle, Backpack, BookOpen, CalendarDays, FileText, IdCard, KeyRound, Laptop, Loader2, MapPin, Package, Sparkles, Wallet,
} from 'lucide-react'
import { imageSrc } from './lib/api.js'
import { formatDate, slug, STATUS_LABELS, typeLabel } from './lib/format.js'

const CATEGORY_ICONS = {
  Electronics: Laptop, Accessories: Wallet, 'ID Cards': IdCard, Books: BookOpen,
  Keys: KeyRound, Personal: Backpack, Documents: FileText, Other: Package,
}

export function CategoryIcon({ category, ...props }) {
  const Icon = CATEGORY_ICONS[category] || Package
  return <Icon {...props} />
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
      <div className="item-image">
        {item.imageUrl ? <img src={imageSrc(item.imageUrl)} alt="" /> : <CategoryIcon category={item.category} className="item-glyph" />}
        <TypeTag type={item.type} />
        {match && <span className="match-score"><Sparkles />{match.score}% match</span>}
      </div>
      <div className="item-content">
        <span className="category">{item.category}</span>
        <h3>{item.title}</h3>
        <p className="item-line"><MapPin />{item.location}</p>
        {match && <p className="match-reasons">{match.reasons.join(' · ')}</p>}
        <div className="item-meta"><span className="item-line"><CalendarDays />{formatDate(item.date)}</span><StatusPill status={item.status} /></div>
      </div>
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

export function Notice({ kind = 'error', children }) {
  if (!children) return null
  return <div className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>
}
