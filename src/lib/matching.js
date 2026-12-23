// Shared by the API server and the browser demo store so both suggest the same matches.

const STOP_WORDS = new Set([
  'the', 'and', 'with', 'for', 'near', 'from', 'this', 'that', 'has', 'have', 'was', 'are',
  'lost', 'found', 'item', 'one', 'small', 'big', 'some', 'its', 'not', 'any', 'inside', 'room', 'block',
])

export const MATCH_THRESHOLD = 55
export const OPEN_STATUSES = ['SEARCHING', 'PENDING_REVIEW']

export function tokens(text = '') {
  return new Set(
    String(text).toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !STOP_WORDS.has(word)),
  )
}

const shared = (a, b) => [...a].filter((token) => b.has(token))

export function matchScore(a, b) {
  if (a.type === b.type) return { score: 0, reasons: [] }
  let score = 0
  const reasons = []

  if (a.category === b.category) {
    score += 35
    reasons.push('Same category')
  }

  const keywords = shared(tokens(`${a.title} ${a.description}`), tokens(`${b.title} ${b.description}`))
  if (keywords.length) {
    score += Math.min(35, keywords.length * 12)
    reasons.push(`Shared details: ${keywords.slice(0, 4).join(', ')}`)
  }

  const sameLocation = a.location.trim().toLowerCase() === b.location.trim().toLowerCase()
  if (sameLocation || shared(tokens(a.location), tokens(b.location)).length) {
    score += 15
    reasons.push(sameLocation ? 'Same location' : 'Nearby location')
  }

  const days = Math.abs(new Date(a.date) - new Date(b.date)) / 86_400_000
  if (days <= 3) {
    score += 15
    reasons.push('Dates within 3 days')
  } else if (days <= 10) {
    score += 8
    reasons.push('Dates within 10 days')
  }

  return { score: Math.min(100, score), reasons }
}

export function findMatches(item, candidates, limit = 5) {
  return candidates
    .filter((other) => other.id !== item.id && other.type !== item.type && OPEN_STATUSES.includes(other.status))
    .map((other) => ({ item: other, ...matchScore(item, other) }))
    .filter((match) => match.score >= MATCH_THRESHOLD)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
}
