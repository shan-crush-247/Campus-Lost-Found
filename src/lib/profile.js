// Profile fields and validation, shared by the API server and the browser demo store.

export const DEPARTMENTS = [
  'Computer Science', 'Computer Applications', 'Information Technology', 'Commerce', 'Business Administration',
  'Mathematics', 'Physics', 'Chemistry', 'Biotechnology', 'Microbiology', 'English', 'Tamil', 'Economics', 'Administration',
]
export const PROGRAMMES = ['B.Sc', 'BCA', 'B.Com', 'BBA', 'B.A', 'M.Sc', 'MCA', 'M.Com', 'MBA', 'M.A', 'Ph.D']
export const YEARS = [1, 2, 3, 4, 5]
export const RESIDENCES = ['Day scholar', 'Hostel']
export const STAFF_TYPES = ['Teaching', 'Non-teaching']

export const STUDENT_FIELDS = ['registerNo', 'mobile', 'department', 'programme', 'year', 'batch', 'section', 'residence', 'hostelRoom']
export const STAFF_FIELDS = ['registerNo', 'mobile', 'department', 'designation', 'staffType', 'officeLocation', 'officeHours', 'extension', 'joinedYear']
export const PROFILE_FIELDS = [...new Set([...STUDENT_FIELDS, ...STAFF_FIELDS])]

const STUDENT_REQUIRED = ['registerNo', 'mobile', 'department', 'programme', 'year', 'batch', 'section']
const STAFF_REQUIRED = ['registerNo', 'mobile', 'department', 'designation', 'staffType', 'officeLocation', 'officeHours']

export const requiredFields = (role) => (role === 'ADMIN' ? STAFF_REQUIRED : STUDENT_REQUIRED)

// Share of the recommended fields (plus photo) that are filled in, 0-100.
export function profileCompletion(user) {
  const fields = [...requiredFields(user.role), 'photoUrl']
  return Math.round((fields.filter((f) => user[f] !== null && user[f] !== undefined && user[f] !== '').length / fields.length) * 100)
}

const clean = (value) => (typeof value === 'string' ? value.trim() : value)
const empty = (value) => value === undefined || value === null || value === ''

// Returns { data } with normalised values (empty strings become null) or { error }.
export function validateProfile(input) {
  const data = {}
  const name = clean(input.name)
  if (input.name !== undefined) {
    if (!name || name.length < 2) return { error: 'Name must be at least 2 characters' }
    data.name = name.slice(0, 80)
  }
  for (const field of PROFILE_FIELDS) {
    if (input[field] === undefined) continue
    const value = clean(input[field])
    data[field] = empty(value) ? null : value
  }
  if (data.registerNo) {
    data.registerNo = String(data.registerNo).toUpperCase()
    if (!/^[A-Z0-9/-]{4,20}$/.test(data.registerNo)) return { error: 'Register / staff number should be 4–20 letters or digits' }
  }
  if (data.mobile) {
    data.mobile = String(data.mobile).replace(/[\s-]/g, '').replace(/^\+?91/, '')
    if (!/^[6-9]\d{9}$/.test(data.mobile)) return { error: 'Enter a valid 10-digit Indian mobile number' }
  }
  if (data.year !== undefined && data.year !== null) {
    data.year = Number(data.year)
    if (!YEARS.includes(data.year)) return { error: 'Year of study must be between 1 and 5' }
  }
  if (data.batch && !/^(19|20)\d{2}\s*[–-]\s*(19|20)\d{2}$/.test(data.batch)) return { error: 'Batch should look like 2023–2026' }
  if (data.batch) data.batch = data.batch.replace(/\s*[–-]\s*/, '–')
  if (data.section) {
    data.section = String(data.section).toUpperCase()
    if (!/^[A-Z0-9]{1,3}$/.test(data.section)) return { error: 'Section should be 1–3 letters or digits, e.g. A' }
  }
  if (data.residence && !RESIDENCES.includes(data.residence)) return { error: 'Choose day scholar or hostel' }
  if (data.staffType && !STAFF_TYPES.includes(data.staffType)) return { error: 'Choose teaching or non-teaching staff' }
  if (data.extension && !/^\d{2,6}$/.test(String(data.extension))) return { error: 'Extension should be 2–6 digits' }
  if (data.joinedYear !== undefined && data.joinedYear !== null) {
    data.joinedYear = Number(data.joinedYear)
    const thisYear = new Date().getFullYear()
    if (!Number.isInteger(data.joinedYear) || data.joinedYear < 1970 || data.joinedYear > thisYear) return { error: `Year joined should be between 1970 and ${thisYear}` }
  }
  for (const [field, max] of [['department', 60], ['programme', 60], ['designation', 60], ['officeLocation', 80], ['officeHours', 60], ['hostelRoom', 40]]) {
    if (data[field]) data[field] = String(data[field]).slice(0, max)
  }
  return { data }
}

export const yearLabel = (year) => (year ? `${['I', 'II', 'III', 'IV', 'V'][year - 1]} year` : null)
