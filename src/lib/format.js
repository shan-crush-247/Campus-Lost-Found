export const CATEGORIES = ['Electronics', 'Accessories', 'ID Cards', 'Books', 'Keys', 'Personal', 'Documents', 'Other']

export const STATUS_LABELS = {
  SEARCHING: 'Open',
  PENDING_REVIEW: 'Pending review',
  CLAIMED: 'Ready for collection',
  RECOVERED: 'Returned',
  CLOSED: 'Closed',
}

const STATUS_HINTS = {
  SEARCHING: 'Listed and open to matching and claims',
  PENDING_REVIEW: 'Waiting for staff to check the report',
  CLAIMED: 'Owner verified, waiting at the office',
  RECOVERED: 'Handed back to the owner',
  CLOSED: 'Cancelled, rejected or no longer active',
}

// Options for the custom <Select>: status with coloured dots and a one-line meaning.
export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label, hint: STATUS_HINTS[value], dot: `st-${value.toLowerCase()}` }))
export const TYPE_OPTIONS = [
  { value: 'ALL', label: 'Lost & found' },
  { value: 'LOST', label: 'Lost', dot: 'dot-lost' },
  { value: 'FOUND', label: 'Found', dot: 'dot-found' },
]
export const toOptions = (values, label = (v) => v) => values.map((v) => ({ value: v, label: label(v) }))

export const CLAIM_LABELS ={ PENDING: 'Under review', APPROVED: 'Approved', REJECTED: 'Not approved' }

export const typeLabel = (type) => (type === 'LOST' ? 'Lost' : 'Found')

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

// Short, human-readable reference shown to users and staff (e.g. LF-3F9A2C).
export const reference = (id) => `LF-${String(id).replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase()}`

export function timeAgo(value) {
  const minutes = Math.round((Date.now() - new Date(value)) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return formatDate(value)
}

// First letters of the first two words that start with a letter ("Lost & Found Office" -> "LF").
export const initials = (name = '') => name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'

export const slug = (text) => text.toLowerCase().replace(/[^a-z]+/g, '-')
