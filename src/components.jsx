import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  AlertCircle, AlertTriangle, Backpack, Check, ChevronDown, BookOpen, CalendarDays, FileText, IdCard, KeyRound, Laptop, Loader2, MapPin, Package, Sparkles, Wallet,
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

/*
 * Styled replacement for <select>. Options: { value, label, hint?, dot? } where `dot` is a CSS class
 * for a coloured marker (e.g. "st-searching"). The menu renders in a portal with fixed positioning so
 * scrolling containers and glass panels can't clip it; it flips upward when there's no room below.
 */
export function Select({ value, onChange, options, placeholder = 'Select…', ariaLabel, className = '', size = 'md', disabled }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [rect, setRect] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const listId = useId()
  const selectedIndex = options.findIndex((o) => String(o.value) === String(value ?? ''))
  const selected = options[selectedIndex]

  const openMenu = () => {
    setRect(triggerRef.current.getBoundingClientRect())
    setActive(Math.max(0, selectedIndex))
    setOpen(true)
  }
  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }
  const choose = (option) => {
    if (String(option.value) !== String(value ?? '')) onChange(option.value)
    close()
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!triggerRef.current?.contains(e.target) && !menuRef.current?.contains(e.target)) close(false) }
    const onMove = (e) => { if (!menuRef.current?.contains(e.target)) close(false) }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
    }
  }, [open])

  useLayoutEffect(() => {
    if (open) menuRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const onKeyDown = (e) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu() }
      return
    }
    const last = options.length - 1
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(last, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(last) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(options[active]) }
    else if (e.key === 'Escape') { e.preventDefault(); close() }
    else if (e.key === 'Tab') close(false)
    else if (e.key.length === 1) {
      const i = options.findIndex((o) => String(o.label).toLowerCase().startsWith(e.key.toLowerCase()))
      if (i >= 0) setActive(i)
    }
  }

  let menuStyle
  if (open && rect) {
    const below = window.innerHeight - rect.bottom
    const up = below < 260 && rect.top > below
    const maxHeight = Math.min(320, (up ? rect.top : below) - 16)
    menuStyle = {
      left: Math.min(rect.left, window.innerWidth - Math.max(rect.width, 220) - 8),
      minWidth: Math.max(rect.width, 220),
      maxHeight,
      ...(up ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
    }
  }

  return (
    <div className={`select ${size} ${className} ${open ? 'open' : ''}`}>
      <button
        ref={triggerRef} type="button" className="select-trigger" disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-label={ariaLabel}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? close() : openMenu())} onKeyDown={onKeyDown}
      >
        {selected?.dot && <span className={`select-dot ${selected.dot}`} />}
        <span className={`select-value ${selected ? '' : 'placeholder'}`}>{selected ? selected.label : placeholder}</span>
        <ChevronDown className="select-chevron" />
      </button>
      {open && createPortal(
        <ul ref={menuRef} id={listId} role="listbox" className="select-menu" style={menuStyle} aria-label={ariaLabel}>
          {options.map((option, i) => {
            const isSelected = i === selectedIndex
            return (
              <li
                key={String(option.value)} id={`${listId}-${i}`} role="option" aria-selected={isSelected}
                className={`select-option ${i === active ? 'active' : ''} ${isSelected ? 'selected' : ''}`}
                onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(option)}
              >
                {option.dot && <span className={`select-dot ${option.dot}`} />}
                <span className="select-text"><span>{option.label}</span>{option.hint && <small>{option.hint}</small>}</span>
                {isSelected && <Check className="select-check" />}
              </li>
            )
          })}
        </ul>,
        document.body,
      )}
    </div>
  )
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
