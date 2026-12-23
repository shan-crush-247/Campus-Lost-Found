import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Camera, ChevronRight, LayoutDashboard, LogOut, Pencil, ShieldCheck, Trash2, X } from 'lucide-react'
import { CLAIM_LABELS, formatDate, toOptions, typeLabel } from '../lib/format.js'
import {
  DEPARTMENTS, PROGRAMMES, profileCompletion, RESIDENCES, requiredFields, STAFF_FIELDS, STAFF_TYPES, STUDENT_FIELDS, YEARS, yearLabel,
} from '../lib/profile.js'
import { squareThumbnail } from '../lib/image.js'
import { useLoad } from '../lib/useLoad.js'
import { Avatar, ErrorBox, Loading, Notice, Select, StatusPill } from '../components.jsx'

const FIELD_LABELS = {
  registerNo: 'Register number', mobile: 'Mobile', department: 'Department', programme: 'Programme', year: 'Year of study',
  batch: 'Batch', section: 'Section', residence: 'Residence', hostelRoom: 'Hostel room', designation: 'Designation',
  staffType: 'Staff type', officeLocation: 'Office location', officeHours: 'Office hours', extension: 'Extension',
  joinedYear: 'Year joined', photoUrl: 'Profile photo',
}

const isStaff = (user) => user.role === 'ADMIN'
const THIS_YEAR = new Date().getFullYear()
const mobileText = (m) => (m ? `+91 ${m.slice(0, 5)} ${m.slice(5)}` : null)

const joinParts = (...parts) => parts.filter(Boolean).join(' · ') || null

// Every detail on the ID card, grouped and in reading order. Related values share a row to keep it short.
function cardSections(user) {
  if (isStaff(user)) {
    return [
      { title: 'Role', rows: [
        ['Staff ID', user.registerNo], ['Designation', user.designation], ['Department', user.department],
        ['Staff type', user.staffType], ['Year joined', user.joinedYear],
      ] },
      { title: 'Office & contact', rows: [
        ['Office', user.officeLocation], ['Hours', user.officeHours], ['Extension', user.extension && `Ext. ${user.extension}`],
        ['Mobile', mobileText(user.mobile)], ['Email', user.email],
      ] },
    ]
  }
  return [
    { title: 'Academic', rows: [
      ['Register no.', user.registerNo], ['Department', user.department], ['Programme', user.programme],
      ['Year & section', joinParts(yearLabel(user.year), user.section && `Section ${user.section}`)], ['Batch', user.batch],
    ] },
    { title: 'Contact & residence', rows: [
      ['Mobile', mobileText(user.mobile)], ['Email', user.email],
      ['Residence', user.residence === 'Hostel' ? joinParts('Hostel', user.hostelRoom || 'room not added') : user.residence],
    ] },
  ]
}

export default function ProfilePage({ api, user, setUser, dataVersion, onLogout }) {
  const location = useLocation()
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState(location.state?.notice || '')
  const items = useLoad(() => api.myItems(), [api, user.id, dataVersion])
  const claims = useLoad(() => api.myClaims(), [api, user.id, dataVersion])
  const staff = isStaff(user)
  const completion = profileCompletion(user)
  const missing = [...requiredFields(user.role), 'photoUrl'].filter((f) => !user[f])
  const subtitle = staff
    ? [user.designation, user.department].filter(Boolean).join(' · ')
    : [user.programme && user.department ? `${user.programme} ${user.department}` : user.department, yearLabel(user.year), user.section && `Section ${user.section}`].filter(Boolean).join(' · ')

  return (
    <div className="page profile-page">
      <Notice kind="success">{notice}</Notice>

      <section className={`id-card ${staff ? 'staff' : 'student'}`} aria-label={staff ? 'Staff ID card' : 'Student ID card'}>
        <div className="id-card-top">
          <div className="brand-mark"><ShieldCheck /></div>
          <div className="id-college"><strong>Valluvar College of Science and Management</strong><span>Karur · Campus Lost & Found</span></div>
          <span className="id-kind">{staff ? 'Staff ID' : 'Student ID'}</span>
        </div>

        <div className="id-card-body">
          <Avatar user={user} className="profile-photo" />
          <div className="id-identity">
            <h1>{user.name}</h1>
            <p>{subtitle || 'Add your details so staff can verify you quickly.'}</p>
            <span className="role-badge"><ShieldCheck />{staff ? 'Lost & Found staff' : 'Verified student'}</span>
          </div>
        </div>

        <div className="id-sections">
          {cardSections(user).map((section) => (
            <div className="id-section" key={section.title}>
              <h2>{section.title}</h2>
              <dl className="kv-list">
                {section.rows.map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd className={value ? '' : 'missing'}>{value || 'Not added'}</dd></div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      <div className="profile-actions">
        <button className="button primary" onClick={() => setEditing(true)}><Pencil />Edit profile</button>
        {staff && <Link className="button secondary" to="/admin"><LayoutDashboard />Admin console</Link>}
        <button className="button secondary" onClick={onLogout}><LogOut />Sign out</button>
      </div>

      {completion < 100 && (
        <button className="completion-card" onClick={() => setEditing(true)}>
          <div className="completion-text">
            <strong>Your profile is {completion}% complete</strong>
            <span>Add your {missing.map((f) => FIELD_LABELS[f].toLowerCase()).join(', ')}{staff ? ' so students know where and when to collect items.' : ' so staff can verify claims and return items faster.'}</span>
          </div>
          <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion} aria-label="Profile completion">
            <span style={{ width: `${completion}%` }} />
          </div>
        </button>
      )}

      <div className="profile-layout">
        <section className="panel">
          <div className="panel-head"><h3>My reports</h3><span className="muted">{items.data?.length ?? 0}</span></div>
          {items.loading && !items.data ? <Loading /> : items.error ? <ErrorBox message={items.error} onRetry={items.reload} /> : items.data.length ? (
            <div className="row-list">
              {items.data.map((item) => (
                <Link className="list-row" to={`/item/${item.id}`} key={item.id}>
                  <div className="row-main"><strong>{item.title}</strong><span>{typeLabel(item.type)} · {item.location} · {formatDate(item.date)}</span></div>
                  <StatusPill status={item.status} /><ChevronRight className="row-chevron" />
                </Link>
              ))}
            </div>
          ) : <p className="muted">You haven't reported anything yet. <Link to="/report">Report an item</Link></p>}
        </section>

        <section className="panel">
          <div className="panel-head"><h3>My claims</h3><span className="muted">{claims.data?.length ?? 0}</span></div>
          {claims.loading && !claims.data ? <Loading /> : claims.error ? <ErrorBox message={claims.error} onRetry={claims.reload} /> : claims.data.length ? (
            <div className="row-list">
              {claims.data.map((claim) => (
                <Link className="list-row" to={`/item/${claim.itemId}`} key={claim.id}>
                  <div className="row-main"><strong>{claim.item?.title}</strong><span>Submitted {formatDate(claim.createdAt)}{claim.reviewNote ? ` · ${claim.reviewNote}` : ''}</span></div>
                  <span className={`status-pill claim-${claim.status.toLowerCase()}`}>{CLAIM_LABELS[claim.status]}</span><ChevronRight className="row-chevron" />
                </Link>
              ))}
            </div>
          ) : <p className="muted">No claims yet.</p>}
        </section>
      </div>

      {editing && (
        <ProfileEditor
          api={api}
          user={user}
          onClose={() => setEditing(false)}
          onSaved={(updated) => { setUser(updated); setEditing(false); setNotice('Profile updated.') }}
        />
      )}
    </div>
  )
}

function ProfileEditor({ api, user, onClose, onSaved }) {
  const staff = isStaff(user)
  const fields = ['name', ...(staff ? STAFF_FIELDS : STUDENT_FIELDS)]
  const [form, setForm] = useState(() => Object.fromEntries(fields.map((f) => [f, user[f] ?? ''])))
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })
  const set = (key) => (value) => setForm({ ...form, [key]: value })

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape' && !busy && !document.querySelector('.select-menu')) onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  const pickPhoto = async (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Choose an image file (JPG, PNG or WEBP).')
    try {
      const thumb = await squareThumbnail(file, 320)
      setError('')
      setPhoto(thumb)
      setRemovePhoto(false)
      setPreview(URL.createObjectURL(thumb))
    } catch (err) {
      setError(err.message)
    }
  }

  const clearPhoto = () => { setPhoto(null); setPreview(null); setRemovePhoto(true) }

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const values = { ...form, ...(!staff && form.residence !== 'Hostel' ? { hostelRoom: '' } : {}) }
      const updated = await api.updateProfile({ ...values, ...(removePhoto ? { removePhoto: 'true' } : {}) }, photo)
      onSaved(updated)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const shownPhoto = preview || (removePhoto ? null : user.photoUrl)
  const segmented = (key, values) => (
    <div className="segmented">
      {values.map((v) => (
        <button key={v} type="button" className={form[key] === v ? 'active' : ''} onClick={() => set(key)(form[key] === v ? '' : v)}>{v}</button>
      ))}
    </div>
  )

  return (
    <div className="dialog-backdrop" onMouseDown={() => !busy && onClose()}>
      <form className="dialog sheet" role="dialog" aria-modal="true" aria-labelledby="edit-title" onMouseDown={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="sheet-head">
          <div><h2 id="edit-title">Edit profile</h2><span className="muted">{staff ? 'Staff details' : 'Student details'}</span></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" disabled={busy}><X /></button>
        </div>

        <div className="sheet-body">
          <div className="photo-picker">
            <Avatar user={{ name: form.name || user.name, photoUrl: shownPhoto }} className="profile-photo small" />
            <div>
              <strong>Profile photo</strong>
              <span>{staff ? 'Helps students recognise you at the Lost & Found desk.' : 'A clear face photo helps staff confirm it’s you at handover.'}</span>
              <div className="photo-actions">
                <label className="button secondary small"><Camera />{shownPhoto ? 'Change' : 'Upload'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickPhoto} hidden /></label>
                {shownPhoto && <button type="button" className="button danger-outline small" onClick={clearPhoto}><Trash2 />Remove</button>}
              </div>
            </div>
          </div>

          <Notice>{error}</Notice>

          <fieldset className="form-section">
            <legend>Basic details</legend>
            <div className="form-grid">
              <label className="span-2">Full name<input required value={form.name} onChange={update('name')} autoComplete="name" /></label>
              <label>{staff ? 'Staff ID' : 'Register number'}<input value={form.registerNo} onChange={update('registerNo')} placeholder={staff ? 'e.g. VCSM-STF-014' : 'e.g. 23UCS104'} /></label>
              <label>Mobile<div className="input-prefix"><span>+91</span><input type="tel" inputMode="numeric" value={form.mobile} onChange={update('mobile')} placeholder="10-digit number" autoComplete="tel-national" /></div></label>
            </div>
          </fieldset>

          {staff ? (
            <>
              <fieldset className="form-section">
                <legend>Role</legend>
                <div className="form-grid">
                  <label>Designation<input value={form.designation} onChange={update('designation')} placeholder="e.g. Lost & Found Coordinator" /></label>
                  <div className="field"><span className="field-label">Department</span><Select value={form.department} onChange={set('department')} options={toOptions(DEPARTMENTS)} placeholder="Select department" ariaLabel="Department" /></div>
                  <div className="field span-2"><span className="field-label">Staff type</span>{segmented('staffType', STAFF_TYPES)}</div>
                  <label>Year joined<input type="number" inputMode="numeric" min="1970" max={THIS_YEAR} value={form.joinedYear} onChange={update('joinedYear')} placeholder="e.g. 2016" /></label>
                </div>
              </fieldset>
              <fieldset className="form-section">
                <legend>Where students can find you</legend>
                <div className="form-grid">
                  <label className="span-2">Office location<input value={form.officeLocation} onChange={update('officeLocation')} placeholder="e.g. Admin Block, Ground floor – Lost & Found desk" /></label>
                  <label>Office hours<input value={form.officeHours} onChange={update('officeHours')} placeholder="e.g. Mon–Sat, 9:30 am – 4:30 pm" /></label>
                  <label>Extension<input inputMode="numeric" value={form.extension} onChange={update('extension')} placeholder="e.g. 214" /></label>
                </div>
              </fieldset>
            </>
          ) : (
            <>
              <fieldset className="form-section">
                <legend>Academic details</legend>
                <div className="form-grid">
                  <div className="field"><span className="field-label">Department</span><Select value={form.department} onChange={set('department')} options={toOptions(DEPARTMENTS)} placeholder="Select department" ariaLabel="Department" /></div>
                  <div className="field"><span className="field-label">Programme</span><Select value={form.programme} onChange={set('programme')} options={toOptions(PROGRAMMES)} placeholder="Select programme" ariaLabel="Programme" /></div>
                  <div className="field"><span className="field-label">Year of study</span><Select value={form.year} onChange={set('year')} options={toOptions(YEARS, yearLabel)} placeholder="Select year" ariaLabel="Year of study" /></div>
                  <label>Batch<input value={form.batch} onChange={update('batch')} placeholder="e.g. 2023–2026" /></label>
                  <label>Section<input value={form.section} onChange={update('section')} placeholder="e.g. A" maxLength={3} /></label>
                </div>
              </fieldset>
              <fieldset className="form-section">
                <legend>Residence</legend>
                <div className="form-grid">
                  <div className="field span-2">{segmented('residence', RESIDENCES)}</div>
                  {form.residence === 'Hostel' && <label className="span-2">Hostel room<input value={form.hostelRoom} onChange={update('hostelRoom')} placeholder="e.g. Boys hostel, Block B – Room 214" /></label>}
                </div>
              </fieldset>
            </>
          )}

          <label className="form-grid-single">College email<input value={user.email} disabled /><small>Your college email can’t be changed.</small></label>
        </div>

        <div className="sheet-foot">
          <button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </div>
  )
}
