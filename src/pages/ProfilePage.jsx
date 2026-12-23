import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Camera, ChevronRight, LayoutDashboard, LogOut, Pencil, ShieldCheck, Trash2, X } from 'lucide-react'
import { CLAIM_LABELS, formatDate, typeLabel } from '../lib/format.js'
import { DEPARTMENTS, PROGRAMMES, profileCompletion, RESIDENCES, requiredFields, YEARS, yearLabel } from '../lib/profile.js'
import { squareThumbnail } from '../lib/image.js'
import { useLoad } from '../lib/useLoad.js'
import { Avatar, ErrorBox, Loading, Notice, StatusPill } from '../components.jsx'

const FIELD_LABELS = {
  registerNo: 'Register number', mobile: 'Mobile', department: 'Department', programme: 'Programme', year: 'Year of study',
  batch: 'Batch', section: 'Section', residence: 'Residence', designation: 'Designation', photoUrl: 'Profile photo',
}

const isStaff = (user) => user.role === 'ADMIN'
const formFields = (user) => (isStaff(user)
  ? ['name', 'registerNo', 'mobile', 'department', 'designation']
  : ['name', 'registerNo', 'mobile', 'department', 'programme', 'year', 'batch', 'section', 'residence'])

export default function ProfilePage({ api, user, setUser, dataVersion, onLogout }) {
  const location = useLocation()
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState(location.state?.notice || '')
  const items = useLoad(() => api.myItems(), [api, user.id, dataVersion])
  const claims = useLoad(() => api.myClaims(), [api, user.id, dataVersion])
  const completion = profileCompletion(user)
  const missing = [...requiredFields(user.role), 'photoUrl'].filter((f) => !user[f])
  const staff = isStaff(user)

  const details = staff
    ? [['Staff ID', user.registerNo], ['Designation', user.designation], ['Department', user.department], ['Mobile', user.mobile && `+91 ${user.mobile}`], ['College email', user.email]]
    : [
      ['Register number', user.registerNo], ['Department', user.department], ['Programme', user.programme], ['Year of study', yearLabel(user.year)],
      ['Batch', user.batch], ['Section', user.section], ['Mobile', user.mobile && `+91 ${user.mobile}`], ['Residence', user.residence], ['College email', user.email],
    ]

  return (
    <div className="page profile-page">
      <Notice kind="success">{notice}</Notice>

      <section className="profile-hero">
        <Avatar user={user} className="profile-photo" />
        <div className="profile-text">
          <div className="tag-row">
            <span className="role-badge"><ShieldCheck />{staff ? 'Lost & Found staff' : 'Verified student'}</span>
            {user.registerNo && <span className="ref-chip">{user.registerNo}</span>}
          </div>
          <h1>{user.name}</h1>
          <p>
            {staff
              ? [user.designation, user.department].filter(Boolean).join(' · ') || user.email
              : [user.programme && user.department ? `${user.programme} ${user.department}` : user.department, yearLabel(user.year), user.section && `Section ${user.section}`].filter(Boolean).join(' · ') || user.email}
          </p>
        </div>
        <div className="profile-actions">
          <button className="button primary" onClick={() => setEditing(true)}><Pencil />Edit profile</button>
          {staff && <Link className="button secondary" to="/admin"><LayoutDashboard />Admin</Link>}
          <button className="button secondary" onClick={onLogout}><LogOut />Sign out</button>
        </div>
      </section>

      {completion < 100 && (
        <button className="completion-card" onClick={() => setEditing(true)}>
          <div className="completion-text">
            <strong>Your profile is {completion}% complete</strong>
            <span>Add your {missing.map((f) => FIELD_LABELS[f].toLowerCase()).join(', ')} so staff can verify claims and return items faster.</span>
          </div>
          <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion} aria-label="Profile completion">
            <span style={{ width: `${completion}%` }} />
          </div>
        </button>
      )}

      <div className="profile-layout">
        <section className="panel">
          <div className="panel-head"><h3>{staff ? 'Staff details' : 'Student details'}</h3><button className="text-link" onClick={() => setEditing(true)}><Pencil />Edit</button></div>
          <dl className="info-grid">
            {details.map(([label, value]) => (
              <div key={label} className={label === 'College email' ? 'wide' : ''}><dt>{label}</dt><dd className={value ? '' : 'missing'}>{value || 'Not added'}</dd></div>
            ))}
          </dl>
        </section>

        <div className="dash-col">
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
  const fields = formFields(user)
  const [form, setForm] = useState(() => Object.fromEntries(fields.map((f) => [f, user[f] ?? ''])))
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape' && !busy) onClose() }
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
      const updated = await api.updateProfile({ ...form, ...(removePhoto ? { removePhoto: 'true' } : {}) }, photo)
      onSaved(updated)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const shownPhoto = preview || (removePhoto ? null : user.photoUrl)

  return (
    <div className="dialog-backdrop" onMouseDown={() => !busy && onClose()}>
      <form className="dialog sheet" role="dialog" aria-modal="true" aria-labelledby="edit-title" onMouseDown={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="sheet-head">
          <h2 id="edit-title">Edit profile</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close" disabled={busy}><X /></button>
        </div>

        <div className="sheet-body">
          <div className="photo-picker">
            <Avatar user={{ name: form.name || user.name, photoUrl: shownPhoto }} className="profile-photo small" />
            <div>
              <strong>Profile photo</strong>
              <span>A clear face photo helps staff confirm it's you at handover.</span>
              <div className="photo-actions">
                <label className="button secondary small"><Camera />{shownPhoto ? 'Change' : 'Upload'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={pickPhoto} hidden /></label>
                {shownPhoto && <button type="button" className="button danger-outline small" onClick={clearPhoto}><Trash2 />Remove</button>}
              </div>
            </div>
          </div>

          <Notice>{error}</Notice>

          <div className="form-grid">
            <label className="span-2">Full name<input required value={form.name} onChange={update('name')} autoComplete="name" /></label>
            <label>{staff ? 'Staff ID' : 'Register number'}<input value={form.registerNo} onChange={update('registerNo')} placeholder={staff ? 'e.g. VCSM-STF-014' : 'e.g. 23UCS104'} /></label>
            <label>Mobile<div className="input-prefix"><span>+91</span><input type="tel" inputMode="numeric" value={form.mobile} onChange={update('mobile')} placeholder="10-digit number" autoComplete="tel-national" /></div></label>
            <label>Department
              <select value={form.department} onChange={update('department')}>
                <option value="">Select department</option>
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
            {staff ? (
              <label>Designation<input value={form.designation} onChange={update('designation')} placeholder="e.g. Lost & Found Coordinator" /></label>
            ) : (
              <>
                <label>Programme
                  <select value={form.programme} onChange={update('programme')}>
                    <option value="">Select programme</option>
                    {PROGRAMMES.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </label>
                <label>Year of study
                  <select value={form.year} onChange={update('year')}>
                    <option value="">Select year</option>
                    {YEARS.map((y) => <option key={y} value={y}>{yearLabel(y)}</option>)}
                  </select>
                </label>
                <label>Batch<input value={form.batch} onChange={update('batch')} placeholder="e.g. 2023–2026" /></label>
                <label>Section<input value={form.section} onChange={update('section')} placeholder="e.g. A" maxLength={3} /></label>
                <div className="span-2 field">
                  <span className="field-label">Residence</span>
                  <div className="segmented">
                    {RESIDENCES.map((r) => (
                      <button key={r} type="button" className={form.residence === r ? 'active' : ''} onClick={() => setForm({ ...form, residence: form.residence === r ? '' : r })}>{r}</button>
                    ))}
                  </div>
                </div>
              </>
            )}
            <label className="span-2">College email<input value={user.email} disabled /><small>Your college email can't be changed.</small></label>
          </div>
        </div>

        <div className="sheet-foot">
          <button type="button" className="button secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </div>
  )
}
