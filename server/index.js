import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'
import { findMatches, OPEN_STATUSES } from '../src/lib/matching.js'
import { PROFILE_FIELDS, validateProfile } from '../src/lib/profile.js'

const COLLEGE_DOMAIN = '@valluvar.ac.in'
const JWT_SECRET = process.env.JWT_SECRET || 'development-secret'
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET is not set; using an insecure development secret.')

const uploadDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'uploads')
mkdirSync(uploadDir, { recursive: true })

const app = express()
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase() || '.jpg'}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype)),
})
const port = process.env.PORT || 4000

app.use(cors())
app.use(express.json({ limit: '1mb' }))
app.use('/uploads', express.static(uploadDir))

// ---------- helpers ----------

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, photoUrl: u.photoUrl ?? null,
  ...Object.fromEntries(PROFILE_FIELDS.map((f) => [f, u[f] ?? null])),
})
// What staff see about a claimant when verifying ownership.
const claimantSelect = { id: true, name: true, email: true, photoUrl: true, registerNo: true, mobile: true, department: true, programme: true, year: true, section: true }
const sign = (u) => jwt.sign({ id: u.id, role: u.role }, JWT_SECRET, { expiresIn: '7d' })
const itemInclude = { reporter: { select: { id: true, name: true } } }

const authRequired = (req, _res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) throw new HttpError(401, 'Authentication required')
  try {
    req.user = jwt.verify(token, JWT_SECRET)
  } catch {
    throw new HttpError(401, 'Invalid or expired session')
  }
  next()
}

const adminRequired = (req, _res, next) => {
  if (req.user?.role !== 'ADMIN') throw new HttpError(403, 'Administrator access required')
  next()
}

const validCollegeEmail = (email) => typeof email === 'string' && email.toLowerCase().endsWith(COLLEGE_DOMAIN)

async function changeStatus(itemId, status, note, actorId) {
  const [item] = await prisma.$transaction([
    prisma.item.update({ where: { id: itemId }, data: { status }, include: itemInclude }),
    prisma.itemEvent.create({ data: { itemId, status, note, actorId } }),
  ])
  return item
}

const notify = (userId, title, message, itemId, type = 'INFO') =>
  prisma.notification.create({ data: { userId, title, message, itemId, type } })

async function notifyMatches(item) {
  const candidates = await prisma.item.findMany({
    where: { type: item.type === 'LOST' ? 'FOUND' : 'LOST', status: { in: OPEN_STATUSES } },
  })
  const matches = findMatches(item, candidates)
  for (const match of matches) {
    const lost = item.type === 'LOST' ? item : match.item
    const found = item.type === 'FOUND' ? item : match.item
    if (lost.reporterId !== found.reporterId) {
      await notify(lost.reporterId, 'Possible match found',
        `"${found.title}" found at ${found.location} may be your ${lost.title} (${match.score}% match).`, found.id, 'MATCH')
      await notify(found.reporterId, 'Possible owner reported',
        `Someone reported losing "${lost.title}", which may match the item you found.`, found.id, 'MATCH')
    }
  }
  return matches
}

// ---------- health & auth ----------

// Checks the database too, so the frontend falls back to demo mode instead of a broken server.
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.json({ ok: true, service: 'lost-found-api' })
  } catch {
    res.status(503).json({ ok: false, message: 'Database unavailable' })
  }
})

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body
  if (!name?.trim()) throw new HttpError(400, 'Name is required')
  if (!validCollegeEmail(email)) throw new HttpError(400, `Use a valid Valluvar College email address (${COLLEGE_DOMAIN})`)
  if (!password || password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters')
  const normalized = email.toLowerCase()
  if (await prisma.user.findUnique({ where: { email: normalized } })) throw new HttpError(409, 'An account with this email already exists')
  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalized,
      passwordHash: await bcrypt.hash(password, 12),
      role: ADMIN_EMAILS.includes(normalized) ? 'ADMIN' : 'STUDENT',
    },
  })
  res.status(201).json({ token: sign(user), user: publicUser(user) })
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  if (!validCollegeEmail(email)) throw new HttpError(400, 'Use your college email address')
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) throw new HttpError(401, 'Invalid email or password')
  res.json({ token: sign(user), user: publicUser(user) })
})

app.get('/api/auth/me', authRequired, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } })
  if (!user) throw new HttpError(401, 'Account no longer exists')
  res.json(publicUser(user))
})

// ---------- items ----------

app.get('/api/items', async (req, res) => {
  const { type, category, status, search } = req.query
  const items = await prisma.item.findMany({
    where: {
      ...(type && type !== 'ALL' ? { type } : {}),
      ...(category && category !== 'All' ? { category } : {}),
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(search ? {
        OR: ['title', 'description', 'location', 'category'].map((field) => ({ [field]: { contains: search, mode: 'insensitive' } })),
      } : {}),
    },
    include: itemInclude,
    orderBy: { createdAt: 'desc' },
  })
  res.json(items)
})

app.get('/api/stats', async (_req, res) => {
  const [lost, found, recovered, pendingClaims] = await Promise.all([
    prisma.item.count({ where: { type: 'LOST' } }),
    prisma.item.count({ where: { type: 'FOUND' } }),
    prisma.item.count({ where: { status: 'RECOVERED' } }),
    prisma.claim.count({ where: { status: 'PENDING' } }),
  ])
  res.json({ lost, found, recovered, pendingClaims })
})

app.get('/api/items/:id', async (req, res) => {
  const item = await prisma.item.findUnique({
    where: { id: req.params.id },
    include: { ...itemInclude, events: { orderBy: { createdAt: 'asc' } } },
  })
  if (!item) throw new HttpError(404, 'Item not found')
  res.json(item)
})

app.get('/api/items/:id/matches', async (req, res) => {
  const item = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!item) throw new HttpError(404, 'Item not found')
  const candidates = await prisma.item.findMany({
    where: { type: item.type === 'LOST' ? 'FOUND' : 'LOST', status: { in: OPEN_STATUSES } },
    include: itemInclude,
  })
  res.json(findMatches(item, candidates))
})

app.post('/api/items', authRequired, upload.single('image'), async (req, res) => {
  const { title, category, type, location, description, date } = req.body
  if (![title, category, location, description, date].every((v) => v?.trim())) throw new HttpError(400, 'All fields are required')
  if (!['LOST', 'FOUND'].includes(type)) throw new HttpError(400, 'Type must be LOST or FOUND')
  const status = type === 'LOST' ? 'SEARCHING' : 'PENDING_REVIEW'
  const item = await prisma.item.create({
    data: {
      title: title.trim(), category, type, location: location.trim(), description: description.trim(),
      date: new Date(date), status, reporterId: req.user.id,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
      events: { create: { status, note: type === 'LOST' ? 'Lost report submitted' : 'Found report submitted for staff verification', actorId: req.user.id } },
    },
    include: itemInclude,
  })
  const matches = await notifyMatches(item)
  res.status(201).json({ item, matches })
})

// ---------- reporter actions: cancel / delete ----------

async function ownItem(req) {
  const item = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!item) throw new HttpError(404, 'Item not found')
  if (item.reporterId !== req.user.id) throw new HttpError(403, 'Only the person who submitted this report can change it')
  return item
}

async function withdrawPendingClaims(item, reason) {
  const pending = await prisma.claim.findMany({ where: { itemId: item.id, status: 'PENDING' } })
  if (!pending.length) return
  await prisma.claim.updateMany({ where: { id: { in: pending.map((c) => c.id) } }, data: { status: 'REJECTED', reviewNote: reason, reviewedAt: new Date() } })
  await Promise.all(pending.map((c) => notify(c.claimantId, 'Report withdrawn', `"${item.title}" was withdrawn by the reporter, so your claim was closed.`, null, 'CLAIM')))
}

app.post('/api/items/:id/cancel', authRequired, async (req, res) => {
  const item = await ownItem(req)
  if (!OPEN_STATUSES.includes(item.status)) throw new HttpError(400, 'Only open reports can be cancelled')
  await withdrawPendingClaims(item, 'The report was cancelled by the reporter')
  res.json(await changeStatus(item.id, 'CLOSED', 'Cancelled by the reporter', req.user.id))
})

app.delete('/api/items/:id', authRequired, async (req, res) => {
  const item = await ownItem(req)
  if (item.status === 'CLAIMED') throw new HttpError(400, 'This item is waiting for collection by a verified owner, so it cannot be deleted')
  await withdrawPendingClaims(item, 'The report was deleted by the reporter')
  await prisma.$transaction([
    prisma.notification.updateMany({ where: { itemId: item.id }, data: { itemId: null } }),
    prisma.claim.deleteMany({ where: { itemId: item.id } }),
    prisma.itemEvent.deleteMany({ where: { itemId: item.id } }),
    prisma.item.delete({ where: { id: item.id } }),
  ])
  if (item.imageUrl?.startsWith('/uploads/')) await unlink(path.join(uploadDir, path.basename(item.imageUrl))).catch(() => {})
  res.json({ ok: true })
})

// ---------- claims ----------

app.post('/api/items/:id/claims', authRequired, async (req, res) => {
  const evidence = req.body.evidence?.trim()
  if (!evidence || evidence.length < 15) throw new HttpError(400, 'Describe identifying details (at least 15 characters) to prove ownership')
  const item = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!item) throw new HttpError(404, 'Item not found')
  if (item.type !== 'FOUND') throw new HttpError(400, 'Only found items can be claimed')
  if (!OPEN_STATUSES.includes(item.status)) throw new HttpError(400, 'This item is no longer open for claims')
  if (item.reporterId === req.user.id) throw new HttpError(400, 'You reported this item, so you cannot claim it')
  const existing = await prisma.claim.findFirst({ where: { itemId: item.id, claimantId: req.user.id, status: 'PENDING' } })
  if (existing) throw new HttpError(409, 'You already have a pending claim for this item')
  const claim = await prisma.claim.create({ data: { itemId: item.id, claimantId: req.user.id, evidence } })
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } })
  await Promise.all(admins.map((a) => notify(a.id, 'New ownership claim', `A claim was submitted for "${item.title}".`, item.id, 'CLAIM')))
  res.status(201).json(claim)
})

// ---------- current user ----------

const removeUpload = (url) => (url?.startsWith('/uploads/') ? unlink(path.join(uploadDir, path.basename(url))).catch(() => {}) : null)

// Update the signed-in user's profile. Multipart: text fields + optional 'photo'; removePhoto=true clears it.
app.patch('/api/me', authRequired, upload.single('photo'), async (req, res) => {
  const { data, error } = validateProfile(req.body)
  if (error) throw new HttpError(400, error)
  const current = await prisma.user.findUnique({ where: { id: req.user.id } })
  if (!current) throw new HttpError(401, 'Account no longer exists')
  const newPhoto = req.file ? `/uploads/${req.file.filename}` : null
  if (newPhoto) data.photoUrl = newPhoto
  else if (req.body.removePhoto === 'true') data.photoUrl = null
  let user
  try {
    user = await prisma.user.update({ where: { id: current.id }, data })
  } catch (err) {
    await removeUpload(newPhoto)
    if (err.code === 'P2002') throw new HttpError(409, 'That register / staff number is already used by another account')
    throw err
  }
  if ('photoUrl' in data && current.photoUrl !== data.photoUrl) await removeUpload(current.photoUrl)
  res.json(publicUser(user))
})

app.get('/api/me/items', authRequired, async (req, res) => {
  res.json(await prisma.item.findMany({ where: { reporterId: req.user.id }, include: itemInclude, orderBy: { createdAt: 'desc' } }))
})

app.get('/api/me/claims', authRequired, async (req, res) => {
  res.json(await prisma.claim.findMany({ where: { claimantId: req.user.id }, include: { item: true }, orderBy: { createdAt: 'desc' } }))
})

app.get('/api/notifications', authRequired, async (req, res) => {
  res.json(await prisma.notification.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 50 }))
})

app.post('/api/notifications/read', authRequired, async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : undefined
  await prisma.notification.updateMany({ where: { userId: req.user.id, ...(ids ? { id: { in: ids } } : {}) }, data: { read: true } })
  res.json({ ok: true })
})

// ---------- administration ----------

app.get('/api/admin/claims', authRequired, adminRequired, async (req, res) => {
  const status = req.query.status
  res.json(await prisma.claim.findMany({
    where: status && status !== 'ALL' ? { status } : {},
    include: { item: { include: itemInclude }, claimant: { select: claimantSelect } },
    orderBy: { createdAt: 'desc' },
  }))
})

app.patch('/api/admin/claims/:id', authRequired, adminRequired, async (req, res) => {
  const { status, note } = req.body
  if (!['APPROVED', 'REJECTED'].includes(status)) throw new HttpError(400, 'Status must be APPROVED or REJECTED')
  const claim = await prisma.claim.findUnique({ where: { id: req.params.id }, include: { item: true } })
  if (!claim) throw new HttpError(404, 'Claim not found')
  if (claim.status !== 'PENDING') throw new HttpError(400, 'This claim has already been reviewed')

  await prisma.claim.update({ where: { id: claim.id }, data: { status, reviewNote: note || null, reviewedAt: new Date() } })
  if (status === 'APPROVED') {
    await changeStatus(claim.itemId, 'CLAIMED', 'Ownership verified by staff; ready for collection', req.user.id)
    const others = await prisma.claim.findMany({ where: { itemId: claim.itemId, status: 'PENDING', id: { not: claim.id } } })
    await prisma.claim.updateMany({ where: { id: { in: others.map((o) => o.id) } }, data: { status: 'REJECTED', reviewNote: 'Another claim was verified', reviewedAt: new Date() } })
    await Promise.all(others.map((o) => notify(o.claimantId, 'Claim not approved', `Your claim for "${claim.item.title}" was not approved.`, claim.itemId, 'CLAIM')))
    await notify(claim.claimantId, 'Claim approved', `Your claim for "${claim.item.title}" was verified. Collect it from the Lost & Found office with your college ID.`, claim.itemId, 'CLAIM')
    await notify(claim.item.reporterId, 'Owner verified', `The owner of "${claim.item.title}" has been verified. Thank you for reporting it!`, claim.itemId)
  } else {
    await notify(claim.claimantId, 'Claim not approved', `Your claim for "${claim.item.title}" was not approved.${note ? ` Note: ${note}` : ''}`, claim.itemId, 'CLAIM')
  }
  res.json({ ok: true })
})

const STATUS_NOTES = {
  SEARCHING: 'Verified by staff and listed as open',
  PENDING_REVIEW: 'Returned to staff review',
  CLAIMED: 'Marked as claimed by staff',
  RECOVERED: 'Returned to the owner',
  CLOSED: 'Report closed',
}

app.patch('/api/admin/items/:id/status', authRequired, adminRequired, async (req, res) => {
  const { status, note } = req.body
  if (!STATUS_NOTES[status]) throw new HttpError(400, 'Unknown status')
  const existing = await prisma.item.findUnique({ where: { id: req.params.id } })
  if (!existing) throw new HttpError(404, 'Item not found')
  const item = await changeStatus(existing.id, status, note || STATUS_NOTES[status], req.user.id)
  await notify(item.reporterId, 'Report updated', `"${item.title}": ${note || STATUS_NOTES[status]}.`, item.id)
  if (status === 'SEARCHING' && existing.status === 'PENDING_REVIEW') await notifyMatches(item)
  res.json(item)
})

// ---------- errors ----------

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 10 MB or smaller' : error.message })
  if (error.status) return res.status(error.status).json({ message: error.message })
  console.error(error)
  res.status(500).json({ message: 'Something went wrong on the server' })
})

app.listen(port, () => console.log(`Lost & Found API listening on http://localhost:${port}`))
