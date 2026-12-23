import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useLoad } from '../lib/useLoad.js'
import { CATEGORIES, STATUS_OPTIONS, toOptions, TYPE_OPTIONS } from '../lib/format.js'
import { ErrorBox, ItemCard, Loading, Select } from '../components.jsx'

export default function BrowsePage({ api, dataVersion }) {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const type = params.get('type') || 'ALL'
  const category = params.get('category') || 'All'
  const status = params.get('status') || 'ALL'
  const items = useLoad(() => api.listItems(), [api, dataVersion])

  const setFilter = (key, value, fallback) => {
    const next = new URLSearchParams(params)
    if (value === fallback) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    return (items.data || []).filter((item) => {
      const text = `${item.title} ${item.category} ${item.location} ${item.description}`.toLowerCase()
      return (type === 'ALL' || item.type === type)
        && (category === 'All' || item.category === category)
        && (status === 'ALL' || item.status === status)
        && words.every((word) => text.includes(word))
    })
  }, [items.data, query, type, category, status])

  return (
    <div className="page">
      <div className="page-head"><div><span>Campus directory</span><h1>Browse Items</h1></div></div>
      <div className="filter-bar">
        <label className="search-box"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, description or location" aria-label="Search items" /></label>
        <Select value={type} onChange={(v) => setFilter('type', v, 'ALL')} options={TYPE_OPTIONS} ariaLabel="Report type" />
        <Select value={category} onChange={(v) => setFilter('category', v, 'All')} options={[{ value: 'All', label: 'All categories' }, ...toOptions(CATEGORIES)]} ariaLabel="Category" />
        <Select value={status} onChange={(v) => setFilter('status', v, 'ALL')} options={[{ value: 'ALL', label: 'Any status' }, ...STATUS_OPTIONS]} ariaLabel="Status" />
      </div>
      {items.loading && !items.data ? <Loading /> : items.error ? <ErrorBox message={items.error} onRetry={items.reload} /> : filtered.length ? (
        <>
          <p className="result-count">{filtered.length} {filtered.length === 1 ? 'item' : 'items'}</p>
          <div className="item-grid">{filtered.map((item) => <ItemCard item={item} key={item.id} />)}</div>
        </>
      ) : (
        <div className="empty-state"><Search /><h2>No items found</h2><p>Try a different search, or report the item so others can help.</p></div>
      )}
    </div>
  )
}
