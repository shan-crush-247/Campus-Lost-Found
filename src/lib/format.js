export const CATEGORIES = ['Electronics', 'Accessories', 'ID Cards', 'Books', 'Keys', 'Personal', 'Documents', 'Other']

export const STATUS_LABELS = {
  SEARCHING: 'Open',
  PENDING_REVIEW: 'Pending review',
  CLAIMED: 'Ready for collection',
  RECOVERED: 'Returned',
  CLOSED: 'Closed',
}

export const CLAIM_LABELS = { PENDING: 'Under review', APPROVED: 'Approved', REJECTED: 'Not approved' }

export const typeLabel = (type) => (type === 'LOST' ? 'Lost' : 'Found')

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function timeAgo(value) {
  const minutes = Math.round((Date.now() - new Date(value)) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return formatDate(value)
}

export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?'

export const slug = (text) => text.toLowerCase().replace(/[^a-z]+/g, '-')
