import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ImagePlus, X } from 'lucide-react'
import { CATEGORIES, toOptions } from '../lib/format.js'
import { Notice, Select } from '../components.jsx'

const today = () => new Date().toISOString().slice(0, 10)

export default function ReportPage({ api, refresh }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ type: 'LOST', title: '', category: 'Electronics', location: '', date: today(), description: '' })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const handleImage = (event) => {
    const chosen = event.target.files[0]
    event.target.value = ''
    if (!chosen) return
    if (!chosen.type.startsWith('image/')) return setError('Please choose an image file (PNG, JPG or WEBP).')
    if (chosen.size > 10 * 1024 * 1024) return setError('Image must be 10 MB or smaller.')
    setError('')
    setFile(chosen)
    setPreview(URL.createObjectURL(chosen))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { item, matches } = await api.createItem(form, file)
      refresh()
      navigate(`/item/${item.id}`, { state: { justReported: true, matchCount: matches.length } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="page narrow-page">
      <div className="page-head"><div><span>Create a report</span><h1>Report an Item</h1></div></div>
      <form className="report-form" onSubmit={submit}>
        <div className="segmented" role="group" aria-label="Report type">
          <button type="button" className={form.type === 'LOST' ? 'active' : ''} onClick={() => setForm({ ...form, type: 'LOST' })}>I lost this</button>
          <button type="button" className={form.type === 'FOUND' ? 'active' : ''} onClick={() => setForm({ ...form, type: 'FOUND' })}>I found this</button>
        </div>
        <p className="form-hint">
          {form.type === 'LOST'
            ? 'We will check found reports for likely matches and notify you when one appears.'
            : 'Please hand the item to the Lost & Found office. Staff will verify your report before it is listed as open.'}
        </p>
        <Notice>{error}</Notice>
        <label>Item name<input required value={form.title} onChange={update('title')} placeholder="e.g. Black Dell laptop" /></label>
        <div className="form-row">
          <div className="field"><span className="field-label">Category</span><Select value={form.category} onChange={(category) => setForm({ ...form, category })} options={toOptions(CATEGORIES)} ariaLabel="Category" /></div>
          <label>Date {form.type === 'LOST' ? 'lost' : 'found'}<input required type="date" max={today()} value={form.date} onChange={update('date')} /></label>
        </div>
        <label>Location<input required value={form.location} onChange={update('location')} placeholder="Building, room or area" /></label>
        <label>Description<textarea required rows="4" value={form.description} onChange={update('description')} placeholder="Colour, brand, stickers, contents… details help matching." /></label>
        <div className="upload-wrap">
          <label className="upload-box">
            {preview ? <img src={preview} alt="Selected item" /> : <><ImagePlus /><strong>Add a photo</strong><span>PNG, JPG or WEBP, up to 10 MB</span></>}
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
          </label>
          {preview && <button type="button" className="remove-image" onClick={() => { setFile(null); setPreview('') }} aria-label="Remove photo"><X /></button>}
        </div>
        <button className="button primary submit-button" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit Report'}</button>
      </form>
    </div>
  )
}
