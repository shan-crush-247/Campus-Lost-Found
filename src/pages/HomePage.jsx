import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, Box, ChevronRight, KeyRound, Search, Sparkles } from 'lucide-react'
import { useLoad } from '../lib/useLoad.js'
import { OPEN_STATUSES } from '../lib/matching.js'
import { CATEGORIES, slug, STATUS_LABELS, timeAgo, typeLabel } from '../lib/format.js'
import { CategoryIcon, ErrorBox, Loading, StatusPill } from '../components.jsx'

const STATUS_ORDER = ['SEARCHING', 'PENDING_REVIEW', 'CLAIMED', 'RECOVERED', 'CLOSED']

const greeting = () => {
  const hour = new Date().getHours()
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
}

const todayLabel = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

// Matches for every open report the user owns, best first, de-duplicated by matched item.
async function loadMyMatches(api, myItems) {
  const open = myItems.filter((item) => OPEN_STATUSES.includes(item.status))
  const results = await Promise.all(open.map(async (item) => (await api.getMatches(item.id)).map((m) => ({ ...m, mine: item }))))
  const seen = new Set()
  return results.flat().sort((a, b) => b.score - a.score).filter((m) => !seen.has(m.item.id) && seen.add(m.item.id)).slice(0, 4)
}

export default function HomePage({ api, user, dataVersion, notifications = [] }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const data = useLoad(async () => {
    const [items, myItems, myClaims] = await Promise.all([api.listItems(), api.myItems(), api.myClaims()])
    return { items, myItems, myClaims, matches: await loadMyMatches(api, myItems) }
  }, [api, user.id, dataVersion])

  const search = (event) => {
    event.preventDefault()
    navigate(query.trim() ? `/browse?q=${encodeURIComponent(query.trim())}` : '/browse')
  }

  return (
    <div className="home-page dashboard">
      <section className="dash-head">
        <div>
          <span className="dash-date">{todayLabel()}</span>
          <h2>{greeting()}, {user.name.split(' ')[0]}</h2>
          <p>Here's what's happening with your items and across campus.</p>
        </div>
        <form className="dash-search" onSubmit={search} role="search">
          <Search />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search lost & found…" aria-label="Search items" />
          <button type="submit" aria-label="Search"><ArrowRight /></button>
        </form>
      </section>

      {data.loading && !data.data ? <Loading /> : data.error ? <ErrorBox message={data.error} onRetry={data.reload} /> : (
        <Dashboard {...data.data} unread={notifications.filter((n) => !n.read).length} />
      )}
    </div>
  )
}

function Dashboard({ items, myItems, myClaims, matches, unread }) {
  const openReports = myItems.filter((i) => OPEN_STATUSES.includes(i.status)).length
  const claimsInReview = myClaims.filter((c) => c.status === 'PENDING').length
  const readyToCollect = myClaims.filter((c) => c.status === 'APPROVED' && c.item?.status === 'CLAIMED').length

  const kpis = [
    { label: 'My open reports', value: openReports, hint: `${myItems.length} reported in total`, icon: Box, tone: 'violet', to: '/profile' },
    { label: 'Possible matches', value: matches.length, hint: matches.length ? 'Tap a match to review it' : 'We’ll alert you when one appears', icon: Sparkles, tone: 'gold', to: matches[0] ? `/item/${matches[0].item.id}` : '/browse' },
    { label: 'Claims in review', value: claimsInReview, hint: readyToCollect ? `${readyToCollect} ready to collect` : 'Staff verify ownership', icon: KeyRound, tone: 'cyan', to: '/profile' },
    { label: 'Unread alerts', value: unread, hint: unread ? 'Open the bell to read them' : 'You’re all caught up', icon: Bell, tone: 'pink', to: null },
  ]

  return (
    <>
      <section className="kpi-row">
        {kpis.map(({ label, value, hint, icon: Icon, tone, to }) => {
          const body = (
            <>
              <div className="kpi-top"><span>{label}</span><div className="kpi-icon"><Icon /></div></div>
              <strong>{value}</strong>
              <small>{hint}</small>
            </>
          )
          return to
            ? <Link key={label} to={to} className={`kpi tone-${tone}`}>{body}</Link>
            : <div key={label} className={`kpi tone-${tone}`}>{body}</div>
        })}
      </section>

      {readyToCollect > 0 && (
        <Link to="/profile" className="dash-alert">
          <KeyRound />
          <div><strong>{readyToCollect === 1 ? 'An item is' : `${readyToCollect} items are`} ready to collect</strong><span>Bring your college ID to the Lost & Found office.</span></div>
          <ChevronRight />
        </Link>
      )}

      <div className="dash-grid">
        <div className="dash-col">
          <section className="panel">
            <div className="panel-head"><h3><Sparkles className="panel-icon gold" />Matches for you</h3><Link to="/profile">My reports <ChevronRight /></Link></div>
            {matches.length ? (
              <div className="row-list">
                {matches.map((m) => (
                  <Link key={m.item.id} to={`/item/${m.item.id}`} className={`list-row cat-${slug(m.item.category)}`}>
                    <div className="row-thumb"><CategoryIcon category={m.item.category} /></div>
                    <div className="row-main">
                      <strong>{m.item.title}</strong>
                      <span>Could be your “{m.mine.title}” · {m.item.location}</span>
                    </div>
                    <span className="score-badge">{m.score}%</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="panel-empty">
                <Sparkles />
                <p>No matches yet. Report a lost item and we'll compare it with everything found on campus.</p>
              </div>
            )}
          </section>

          <section className="panel">
            <div className="panel-head"><h3>Recent reports</h3><Link to="/browse">View all <ChevronRight /></Link></div>
            <div className="row-list">
              {items.slice(0, 5).map((item) => (
                <Link key={item.id} to={`/item/${item.id}`} className={`list-row cat-${slug(item.category)}`}>
                  <div className="row-thumb"><CategoryIcon category={item.category} /></div>
                  <div className="row-main">
                    <strong>{item.title}</strong>
                    <span><b className={`type-dot ${item.type.toLowerCase()}`}>{typeLabel(item.type)}</b> · {item.location} · {timeAgo(item.createdAt)}</span>
                  </div>
                  <StatusPill status={item.status} />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="dash-col">
          <CampusOverview items={items} />
          <section className="panel">
            <div className="panel-head"><h3>Browse by category</h3></div>
            <div className="mini-categories">
              {CATEGORIES.map((category) => (
                <Link key={category} to={`/browse?category=${encodeURIComponent(category)}`} className={`mini-cat cat-${slug(category)}`}>
                  <span className="mini-cat-icon"><CategoryIcon category={category} /></span>{category}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

function CampusOverview({ items }) {
  const total = items.length
  const counts = STATUS_ORDER.map((status) => ({ status, count: items.filter((i) => i.status === status).length }))
  const share = (count) => (total ? Math.round((count / total) * 100) : 0)
  const returned = counts.find((c) => c.status === 'RECOVERED').count
  const lost = items.filter((i) => i.type === 'LOST').length

  return (
    <section className="panel">
      <div className="panel-head"><h3>Campus overview</h3></div>
      <div className="hero-figure">
        <strong>{total}</strong>
        <span>items reported · {lost} lost, {total - lost} found</span>
      </div>
      <div className="seg-bar" role="img" aria-label={counts.map((c) => `${STATUS_LABELS[c.status]}: ${c.count}`).join(', ')}>
        {counts.filter((c) => c.count > 0).map((c) => (
          <span key={c.status} className={`seg st-${c.status.toLowerCase()}`} style={{ flexGrow: c.count }} title={`${STATUS_LABELS[c.status]}: ${c.count} (${share(c.count)}%)`} />
        ))}
      </div>
      <ul className="seg-legend">
        {counts.map((c) => (
          <li key={c.status}>
            <span className={`swatch st-${c.status.toLowerCase()}`} />
            <span className="seg-name">{STATUS_LABELS[c.status]}</span>
            <span className="seg-count">{c.count}</span>
            <span className="seg-share">{share(c.count)}%</span>
          </li>
        ))}
      </ul>
      <p className="panel-foot">{returned ? `${returned} ${returned === 1 ? 'item has' : 'items have'} been returned to their owners.` : 'No items returned yet. Every verified claim gets one closer.'}</p>
    </section>
  )
}
