// Browser-only implementation of the API, used when the server/database is not running.
// It mirrors server/index.js so the whole workflow can be demonstrated offline.
import { findMatches, OPEN_STATUSES } from './matching.js'
import { PROFILE_FIELDS, validateProfile } from './profile.js'

const KEY = 'campus-lost-found-demo-v2'

// Sample profiles for the demo accounts. Also merged into older saved demo data that predates profiles.
const SEED_PROFILES = {
  'u-admin': { registerNo: 'VCSM-STF-014', mobile: '9876500014', department: 'Administration', designation: 'Lost & Found Coordinator', staffType: 'Non-teaching', officeLocation: 'Admin Block, Ground floor – Lost & Found desk', officeHours: 'Mon–Sat, 9:30 am – 4:30 pm', extension: '214', joinedYear: 2016 },
  'u-arun': { registerNo: '23UCS104', mobile: '9876543210', department: 'Computer Science', programme: 'B.Sc', year: 2, batch: '2023–2026', section: 'A', residence: 'Day scholar' },
  'u-priya': { registerNo: '22UCA057', mobile: '9123456780', department: 'Computer Applications', programme: 'BCA', year: 3, batch: '2022–2025', section: 'B', residence: 'Hostel', hostelRoom: 'Girls hostel, Block C – Room 112' },
}
const COLLEGE_DOMAIN = '@valluvar.ac.in'

const day = (offset) => new Date(Date.now() - offset * 86_400_000).toISOString()
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

function seed() {
  const users = [
    { id: 'u-admin', name: 'Lost & Found Office', email: 'admin@valluvar.ac.in', password: 'admin1234', role: 'ADMIN', ...SEED_PROFILES['u-admin'] },
    { id: 'u-arun', name: 'Arun Kumar', email: 'arun.kumar@valluvar.ac.in', password: 'student123', role: 'STUDENT', ...SEED_PROFILES['u-arun'] },
    { id: 'u-priya', name: 'Priya Devi', email: 'priya.devi@valluvar.ac.in', password: 'student123', role: 'STUDENT', ...SEED_PROFILES['u-priya'] },
  ]
  const raw = [
    ['i1', 'Black Dell Laptop', 'Electronics', 'LOST', 'Central Library', 'Black Dell Inspiron with a Valluvar College sticker on the lid.', 'SEARCHING', 'u-arun', 1],
    ['i2', 'Brown Leather Wallet', 'Accessories', 'FOUND', 'Canteen', 'Brown leather wallet containing a college ID card. No cash visible.', 'SEARCHING', 'u-priya', 2],
    ['i3', 'Blue Water Bottle', 'Personal', 'FOUND', 'Block B - Room 204', 'Blue steel bottle with a small name sticker.', 'CLAIMED', 'u-priya', 3],
    ['i4', 'Bike Keys with Keychain', 'Keys', 'LOST', 'Sports Ground', 'Three keys on a silver mechanical keychain.', 'SEARCHING', 'u-priya', 4],
    ['i5', 'Dell Laptop Charger and Laptop', 'Electronics', 'FOUND', 'Library Reading Hall', 'Black Dell laptop with sticker, left on a reading table.', 'PENDING_REVIEW', 'u-admin', 1],
  ]
  const items = raw.map(([id, title, category, type, location, description, status, reporterId, ago]) => ({
    id, title, category, type, location, description, status, reporterId, date: day(ago), createdAt: day(ago), imageUrl: null,
  }))
  const events = items.map((i) => ({ id: uid(), itemId: i.id, status: i.type === 'LOST' ? 'SEARCHING' : 'PENDING_REVIEW', note: `${i.type === 'LOST' ? 'Lost' : 'Found'} report submitted`, createdAt: i.createdAt }))
  events.push({ id: uid(), itemId: 'i2', status: 'SEARCHING', note: 'Verified by staff and listed as open', createdAt: day(1.5) })
  events.push({ id: uid(), itemId: 'i3', status: 'CLAIMED', note: 'Ownership verified by staff; ready for collection', createdAt: day(2) })
  return {
    users, items, events,
    claims: [{ id: 'c1', itemId: 'i2', claimantId: 'u-arun', evidence: 'My wallet has my ID card (Arun Kumar, B.Sc CS) and a bus pass inside.', status: 'PENDING', createdAt: day(1) }],
    notifications: [
      { id: uid(), userId: 'u-arun', itemId: 'i5', type: 'MATCH', title: 'Possible match found', message: '"Dell Laptop Charger and Laptop" found at Library Reading Hall may be your Black Dell Laptop.', read: false, createdAt: day(0.5) },
      { id: uid(), userId: 'u-admin', itemId: 'i2', type: 'CLAIM', title: 'New ownership claim', message: 'A claim was submitted for "Brown Leather Wallet".', read: false, createdAt: day(1) },
    ],
    session: null,
  }
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY))
    if (data?.users) {
      data.users.forEach((u) => Object.entries(SEED_PROFILES[u.id] || {}).forEach(([k, v]) => { if (u[k] === undefined) u[k] = v }))
      return data
    }
  } catch { /* fall through to seed */ }
  return seed()
}

let db = load()
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* storage full or blocked; keep in memory */ }
}

const fail = (message) => { throw new Error(message) }
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, photoUrl: u.photoUrl ?? null,
  ...Object.fromEntries(PROFILE_FIELDS.map((f) => [f, u[f] ?? null])),
})
const claimantView = (u) => u && {
  id: u.id, name: u.name, email: u.email, photoUrl: u.photoUrl ?? null, registerNo: u.registerNo ?? null, mobile: u.mobile ?? null,
  department: u.department ?? null, programme: u.programme ?? null, year: u.year ?? null, section: u.section ?? null,
}
const withReporter = (item) => {
  const reporter = db.users.find((u) => u.id === item.reporterId)
  return { ...item, reporter: reporter ? { id: reporter.id, name: reporter.name } : null }
}
const current = () => db.users.find((u) => u.id === db.session) || fail('Please sign in first')
const requireAdmin = () => (current().role === 'ADMIN' ? current() : fail('Administrator access required'))
const findItem = (id) => db.items.find((i) => i.id === id) || fail('Item not found')

function notify(userId, title, message, itemId, type = 'INFO') {
  db.notifications.unshift({ id: uid(), userId, title, message, itemId, type, read: false, createdAt: new Date().toISOString() })
}

function changeStatus(item, status, note, actorId) {
  item.status = status
  db.events.push({ id: uid(), itemId: item.id, status, note, actorId, createdAt: new Date().toISOString() })
}

function ownItem(id) {
  const item = findItem(id)
  if (item.reporterId !== current().id) fail('Only the person who submitted this report can change it')
  return item
}

function withdrawPendingClaims(item, reason) {
  db.claims.filter((c) => c.itemId === item.id && c.status === 'PENDING').forEach((c) => {
    Object.assign(c, { status: 'REJECTED', reviewNote: reason, reviewedAt: new Date().toISOString() })
    notify(c.claimantId, 'Report withdrawn', `"${item.title}" was withdrawn by the reporter, so your claim was closed.`, null, 'CLAIM')
  })
}

function notifyMatches(item) {
  const matches = findMatches(item, db.items)
  for (const match of matches) {
    const lost = item.type === 'LOST' ? item : match.item
    const found = item.type === 'FOUND' ? item : match.item
    if (lost.reporterId === found.reporterId) continue
    notify(lost.reporterId, 'Possible match found', `"${found.title}" found at ${found.location} may be your ${lost.title} (${match.score}% match).`, found.id, 'MATCH')
    notify(found.reporterId, 'Possible owner reported', `Someone reported losing "${lost.title}", which may match the item you found.`, found.id, 'MATCH')
  }
  return matches.map((m) => ({ ...m, item: withReporter(m.item) }))
}

const readFile = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(new Error('Could not read the image'))
  reader.readAsDataURL(file)
})

const STATUS_NOTES = {
  SEARCHING: 'Verified by staff and listed as open',
  PENDING_REVIEW: 'Returned to staff review',
  CLAIMED: 'Marked as claimed by staff',
  RECOVERED: 'Returned to the owner',
  CLOSED: 'Report closed',
}

export const demoApi = {
  mode: 'demo',

  async restore() { return db.session ? publicUser(current()) : null },
  async login({ email, password }) {
    const user = db.users.find((u) => u.email === email?.toLowerCase())
    if (!user || user.password !== password) fail('Invalid email or password')
    db.session = user.id; save()
    return publicUser(user)
  },
  async register({ name, email, password }) {
    if (!name?.trim()) fail('Name is required')
    if (!email?.toLowerCase().endsWith(COLLEGE_DOMAIN)) fail(`Use a valid Valluvar College email address (${COLLEGE_DOMAIN})`)
    if (!password || password.length < 8) fail('Password must be at least 8 characters')
    if (db.users.some((u) => u.email === email.toLowerCase())) fail('An account with this email already exists')
    const user = { id: uid(), name: name.trim(), email: email.toLowerCase(), password, role: 'STUDENT' }
    db.users.push(user); db.session = user.id; save()
    return publicUser(user)
  },
  async logout() { db.session = null; save() },
  async updateProfile(fields, photo) {
    const user = current()
    const { data, error } = validateProfile(fields)
    if (error) fail(error)
    if (data.registerNo && db.users.some((u) => u.id !== user.id && u.registerNo === data.registerNo)) {
      fail('That register / staff number is already used by another account')
    }
    if (photo) data.photoUrl = await readFile(photo)
    else if (fields.removePhoto) data.photoUrl = null
    Object.assign(user, data)
    save()
    return publicUser(user)
  },

  async stats() {
    return {
      lost: db.items.filter((i) => i.type === 'LOST').length,
      found: db.items.filter((i) => i.type === 'FOUND').length,
      recovered: db.items.filter((i) => i.status === 'RECOVERED').length,
      pendingClaims: db.claims.filter((c) => c.status === 'PENDING').length,
    }
  },
  async listItems() {
    return [...db.items].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(withReporter)
  },
  async getItem(id) {
    const item = findItem(id)
    return { ...withReporter(item), events: db.events.filter((e) => e.itemId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)) }
  },
  async getMatches(id) {
    return findMatches(findItem(id), db.items).map((m) => ({ ...m, item: withReporter(m.item) }))
  },
  async createItem(fields, imageFile) {
    const user = current()
    const status = fields.type === 'LOST' ? 'SEARCHING' : 'PENDING_REVIEW'
    const now = new Date().toISOString()
    const item = { id: uid(), ...fields, date: new Date(fields.date).toISOString(), status, reporterId: user.id, createdAt: now, imageUrl: imageFile ? await readFile(imageFile) : null }
    db.items.push(item)
    db.events.push({ id: uid(), itemId: item.id, status, note: fields.type === 'LOST' ? 'Lost report submitted' : 'Found report submitted for staff verification', actorId: user.id, createdAt: now })
    const matches = notifyMatches(item)
    save()
    return { item: withReporter(item), matches }
  },
  async claimItem(id, evidence) {
    const user = current()
    const item = findItem(id)
    if (!evidence?.trim() || evidence.trim().length < 15) fail('Describe identifying details (at least 15 characters) to prove ownership')
    if (item.type !== 'FOUND') fail('Only found items can be claimed')
    if (!OPEN_STATUSES.includes(item.status)) fail('This item is no longer open for claims')
    if (item.reporterId === user.id) fail('You reported this item, so you cannot claim it')
    if (db.claims.some((c) => c.itemId === id && c.claimantId === user.id && c.status === 'PENDING')) fail('You already have a pending claim for this item')
    const claim = { id: uid(), itemId: id, claimantId: user.id, evidence: evidence.trim(), status: 'PENDING', createdAt: new Date().toISOString() }
    db.claims.push(claim)
    db.users.filter((u) => u.role === 'ADMIN').forEach((a) => notify(a.id, 'New ownership claim', `A claim was submitted for "${item.title}".`, id, 'CLAIM'))
    save()
    return claim
  },

  async cancelItem(id) {
    const item = ownItem(id)
    if (!OPEN_STATUSES.includes(item.status)) fail('Only open reports can be cancelled')
    withdrawPendingClaims(item, 'The report was cancelled by the reporter')
    changeStatus(item, 'CLOSED', 'Cancelled by the reporter', item.reporterId)
    save()
    return withReporter(item)
  },
  async deleteItem(id) {
    const item = ownItem(id)
    if (item.status === 'CLAIMED') fail('This item is waiting for collection by a verified owner, so it cannot be deleted')
    withdrawPendingClaims(item, 'The report was deleted by the reporter')
    db.items = db.items.filter((i) => i.id !== id)
    db.claims = db.claims.filter((c) => c.itemId !== id)
    db.events = db.events.filter((e) => e.itemId !== id)
    db.notifications.forEach((n) => { if (n.itemId === id) n.itemId = null })
    save()
  },

  async myItems() {
    const user = current()
    return (await this.listItems()).filter((i) => i.reporterId === user.id)
  },
  async myClaims() {
    const user = current()
    return db.claims.filter((c) => c.claimantId === user.id).map((c) => ({ ...c, item: findItem(c.itemId) })).reverse()
  },
  async notifications() {
    const user = current()
    return db.notifications.filter((n) => n.userId === user.id).slice(0, 50)
  },
  async markRead(ids) {
    const user = current()
    db.notifications.forEach((n) => { if (n.userId === user.id && (!ids || ids.includes(n.id))) n.read = true })
    save()
  },

  async adminClaims() {
    requireAdmin()
    return [...db.claims].reverse().map((c) => {
      const claimant = db.users.find((u) => u.id === c.claimantId)
      return { ...c, item: withReporter(findItem(c.itemId)), claimant: claimantView(claimant) }
    })
  },
  async reviewClaim(id, status, note) {
    const admin = requireAdmin()
    const claim = db.claims.find((c) => c.id === id) || fail('Claim not found')
    if (claim.status !== 'PENDING') fail('This claim has already been reviewed')
    const item = findItem(claim.itemId)
    Object.assign(claim, { status, reviewNote: note || null, reviewedAt: new Date().toISOString() })
    if (status === 'APPROVED') {
      changeStatus(item, 'CLAIMED', 'Ownership verified by staff; ready for collection', admin.id)
      db.claims.filter((c) => c.itemId === item.id && c.status === 'PENDING').forEach((o) => {
        Object.assign(o, { status: 'REJECTED', reviewNote: 'Another claim was verified', reviewedAt: new Date().toISOString() })
        notify(o.claimantId, 'Claim not approved', `Your claim for "${item.title}" was not approved.`, item.id, 'CLAIM')
      })
      notify(claim.claimantId, 'Claim approved', `Your claim for "${item.title}" was verified. Collect it from the Lost & Found office with your college ID.`, item.id, 'CLAIM')
      notify(item.reporterId, 'Owner verified', `The owner of "${item.title}" has been verified. Thank you for reporting it!`, item.id)
    } else {
      notify(claim.claimantId, 'Claim not approved', `Your claim for "${item.title}" was not approved.${note ? ` Note: ${note}` : ''}`, item.id, 'CLAIM')
    }
    save()
  },
  async setItemStatus(id, status, note) {
    const admin = requireAdmin()
    const item = findItem(id)
    const previous = item.status
    changeStatus(item, status, note || STATUS_NOTES[status], admin.id)
    notify(item.reporterId, 'Report updated', `"${item.title}": ${note || STATUS_NOTES[status]}.`, item.id)
    if (status === 'SEARCHING' && previous === 'PENDING_REVIEW') notifyMatches(item)
    save()
    return withReporter(item)
  },

  async resetDemo() { db = seed(); save() },
}
