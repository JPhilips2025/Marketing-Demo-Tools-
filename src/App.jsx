import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CALENDAR_EVENTS, DEMO_TOOLS, DATA_SOURCE_URL, formatDate, formatTime } from '../js/data.js'
import { SharePointService, DEFAULT_SP_CONFIG } from './sharepointService.js'
import './App.css'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const EVENT_TYPES = ['conference', 'training', 'hands-on', 'product-demo', 'webinar', 'campaign']

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function eventClass(type) {
  return EVENT_TYPES.includes(type) ? type : 'product-demo'
}

const EMPTY_FORM = {
  title: '', date: '', time: '09:00', duration: 480,
  type: 'conference', tool: '', audience: '', owner: '', notes: '', status: 'confirmed',
}

const LS_EVENTS  = 'mdt-custom-events'
const LS_SP_CFG  = 'mdt-sp-config'

// ─── helpers ─────────────────────────────────────────────────────────────────

function loadSpConfig() {
  try { return { ...DEFAULT_SP_CONFIG, ...JSON.parse(localStorage.getItem(LS_SP_CFG) || '{}') } }
  catch { return { ...DEFAULT_SP_CONFIG } }
}

function saveSpConfig(cfg) {
  localStorage.setItem(LS_SP_CFG, JSON.stringify(cfg))
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const today = new Date()

  // ── calendar state ─────────────────────────────────────────────────────────
  const [tab, setTab]           = useState('calendar')
  const [month, setMonth]       = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(null)

  const [customEvents, setCustomEvents] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS_EVENTS) || '[]') } catch { return [] }
  })
  const [form, setForm] = useState(EMPTY_FORM)
  const [saved, setSaved] = useState(false)

  // ── SharePoint state ───────────────────────────────────────────────────────
  const [spConfig, setSpConfig]       = useState(loadSpConfig)
  const [spDraft,  setSpDraft]        = useState(loadSpConfig)   // form mirror
  const [spStatus, setSpStatus]       = useState('idle')         // idle | init | connecting | connected | syncing | error
  const [spError,  setSpError]        = useState('')
  const [spEvents, setSpEvents]       = useState([])
  const [spUser,   setSpUser]         = useState(null)
  const [spSyncedAt, setSpSyncedAt]   = useState(null)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const spService = useRef(null)

  // ── merged events ──────────────────────────────────────────────────────────
  const events = useMemo(
    () => [...CALENDAR_EVENTS, ...customEvents, ...spEvents],
    [customEvents, spEvents]
  )

  // ── calendar grid ──────────────────────────────────────────────────────────
  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1)
    const start = new Date(month.getFullYear(), month.getMonth(), 1 - first.getDay())
    return Array.from({ length: 42 }, (_, i) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    )
  }, [month])

  const eventsByDate = useMemo(() =>
    events.reduce((map, evt) => { (map[evt.date] ||= []).push(evt); return map }, {}),
    [events]
  )

  const upcoming = useMemo(() =>
    events
      .filter(e => e.date >= dateKey(today))
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .slice(0, 8),
    [events, today]
  )

  // ── auto-init MSAL if config is saved ─────────────────────────────────────
  useEffect(() => {
    if (!spConfig.clientId || !spConfig.tenantId) return
    setSpStatus('init')
    const svc = new SharePointService(spConfig)
    svc.initialize()
      .then(alreadySignedIn => {
        spService.current = svc
        if (alreadySignedIn) {
          setSpUser(svc.account)
          setSpStatus('connected')
          syncEvents(svc)
        } else {
          setSpStatus('idle')
        }
      })
      .catch(err => { setSpError(err.message); setSpStatus('error') })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── SharePoint actions ─────────────────────────────────────────────────────

  async function syncEvents(svcOverride) {
    const svc = svcOverride || spService.current
    if (!svc) return
    setSpStatus('syncing')
    setSpError('')
    try {
      const fetched = await svc.fetchEvents()
      setSpEvents(fetched)
      setSpSyncedAt(new Date())
      setSpStatus('connected')
    } catch (err) {
      setSpError(err.message)
      setSpStatus('error')
    }
  }

  async function handleConnect() {
    setSpStatus('connecting')
    setSpError('')
    try {
      // Save and re-initialise if config changed
      saveSpConfig(spConfig)
      const svc = new SharePointService(spConfig)
      await svc.initialize()
      const account = await svc.signIn()
      spService.current = svc
      setSpUser(account)
      setSpStatus('connected')
      await syncEvents(svc)
    } catch (err) {
      setSpError(err.message)
      setSpStatus('idle')
    }
  }

  async function handleDisconnect() {
    try { await spService.current?.signOut() } catch { /* ignore */ }
    spService.current = null
    setSpUser(null)
    setSpEvents([])
    setSpStatus('idle')
    setSpSyncedAt(null)
  }

  function handleSaveConfig(e) {
    e.preventDefault()
    setSpConfig({ ...spDraft })
    saveSpConfig(spDraft)
    // Re-initialise MSAL with new config
    setSpStatus('init')
    const svc = new SharePointService(spDraft)
    svc.initialize()
      .then(alreadySignedIn => {
        spService.current = svc
        if (alreadySignedIn) { setSpUser(svc.account); setSpStatus('connected'); syncEvents(svc) }
        else setSpStatus('idle')
      })
      .catch(err => { setSpError(err.message); setSpStatus('error') })
  }

  // ── calendar helpers ───────────────────────────────────────────────────────

  function handleFormChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    setSaved(false)
  }

  function handleAddEvent(e) {
    e.preventDefault()
    const newEvent = { ...form, id: `evt-custom-${Date.now()}`, duration: Number(form.duration) }
    const updated = [...customEvents, newEvent]
    setCustomEvents(updated)
    localStorage.setItem(LS_EVENTS, JSON.stringify(updated))
    setSaved(true)
    setForm(EMPTY_FORM)
  }

  function shiftMonth(n) {
    setMonth(m => new Date(m.getFullYear(), m.getMonth() + n, 1))
  }

  // ── status helpers ─────────────────────────────────────────────────────────

  const isConnected  = spStatus === 'connected'
  const isBusy       = ['init','connecting','syncing'].includes(spStatus)
  const spEventCount = spEvents.length
  const syncLabel    = spStatus === 'syncing' ? 'Syncing…' : 'Sync Now'

  const statusDot = {
    idle: '○', init: '◌', connecting: '◌', connected: '●', syncing: '◎', error: '⚠',
  }[spStatus] || '○'

  const statusText = {
    idle:       'Not connected',
    init:       'Initialising…',
    connecting: 'Connecting…',
    connected:  spUser ? `Connected as ${spUser.name || spUser.username}` : 'Connected',
    syncing:    'Syncing events…',
    error:      'Connection error',
  }[spStatus] || 'Not connected'

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <main className="calendar-app">
      {/* ── Header ── */}
      <header className="app-header">
        <div>
          <p className="eyebrow">Coronary Education & Marketing</p>
          <h1>Demo Tools Calendar</h1>
          <p className="subtitle">2026 education events and demo-tool allocation overview</p>
        </div>
        <div className="header-actions">
          <a className="source-link" href={DATA_SOURCE_URL} target="_blank" rel="noreferrer">
            Open SharePoint source
          </a>
        </div>
      </header>

      {/* ── SP status banner (shown on calendar & add tabs when connected) ── */}
      {isConnected && tab !== 'sharepoint' && (
        <div className="sp-banner">
          <span className="sp-dot sp-dot--on" />
          <span>
            SharePoint connected — {spEventCount} event{spEventCount !== 1 ? 's' : ''} loaded
            {spSyncedAt && ` · synced ${spSyncedAt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}
          </span>
          <button className="sp-banner-btn" onClick={() => syncEvents()} disabled={isBusy}>
            {syncLabel}
          </button>
          <button className="sp-banner-link" onClick={() => setTab('sharepoint')}>Settings</button>
        </div>
      )}

      {/* ── Tab nav ── */}
      <nav className="tab-nav" role="tablist">
        <button role="tab" aria-selected={tab === 'calendar'}   className={tab === 'calendar'   ? 'active' : ''} onClick={() => setTab('calendar')}>Calendar</button>
        <button role="tab" aria-selected={tab === 'add'}        className={tab === 'add'        ? 'active' : ''} onClick={() => setTab('add')}>+ Add Event</button>
        <button role="tab" aria-selected={tab === 'sharepoint'} className={`${tab === 'sharepoint' ? 'active' : ''} sp-tab-btn`} onClick={() => setTab('sharepoint')}>
          <span className={`sp-dot ${isConnected ? 'sp-dot--on' : ''}`} />
          SharePoint
        </button>
      </nav>

      {/* ══════════════════════════════════════════════════════
          Tab: SharePoint connection
      ═══════════════════════════════════════════════════════ */}
      {tab === 'sharepoint' && (
        <section className="sp-panel" aria-label="SharePoint connection">
          <div className="sp-panel-header">
            <div>
              <h2>SharePoint Connection</h2>
              <p className="subtitle">
                Pull live event dates from{' '}
                <a href="https://share.philips.com/sites/MarketingandTrainingEventsDemos" target="_blank" rel="noreferrer">
                  MarketingandTrainingEventsDemos
                </a>
              </p>
            </div>
            <div className={`sp-status-badge sp-status--${spStatus}`}>
              <span>{statusDot}</span>
              <span>{statusText}</span>
            </div>
          </div>

          {spError && (
            <div className="sp-error" role="alert">
              <strong>Error: </strong>{spError}
            </div>
          )}

          {/* Connected state */}
          {isConnected && (
            <div className="sp-connected-row">
              <div className="sp-info-grid">
                <span>Events loaded</span><strong>{spEventCount}</strong>
                <span>Last synced</span><strong>{spSyncedAt ? spSyncedAt.toLocaleTimeString() : '—'}</strong>
                <span>Site</span><strong style={{wordBreak:'break-all'}}>{spConfig.siteUrl}</strong>
                <span>List</span><strong>{spConfig.listName}</strong>
              </div>
              <div className="sp-action-row">
                <button className="btn-sp-primary" onClick={() => syncEvents()} disabled={isBusy}>
                  {syncLabel}
                </button>
                <button className="btn-sp-ghost" onClick={handleDisconnect}>
                  Disconnect
                </button>
              </div>
            </div>
          )}

          {/* Config form (always shown; readonly labels when connected) */}
          <form className="sp-config-form" onSubmit={handleSaveConfig}>
            <h3>Site &amp; List</h3>
            <div className="sp-form-row">
              <label>
                SharePoint Site URL
                <input
                  type="url"
                  value={spDraft.siteUrl}
                  onChange={e => setSpDraft(d => ({ ...d, siteUrl: e.target.value }))}
                  placeholder="https://share.philips.com/sites/MarketingandTrainingEventsDemos"
                  required
                />
              </label>
              <label>
                List Name
                <input
                  type="text"
                  value={spDraft.listName}
                  onChange={e => setSpDraft(d => ({ ...d, listName: e.target.value }))}
                  placeholder="Events"
                  required
                />
              </label>
            </div>

            <h3>Azure AD App Registration</h3>
            <p className="sp-hint">
              Register an app in{' '}
              <a href="https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noreferrer">
                Azure Active Directory
              </a>{' '}
              with <code>Sites.Read.All</code> (delegated) permission and add{' '}
              <code>{window.location.origin}</code> as a redirect URI.
            </p>
            <div className="sp-form-row">
              <label>
                Application (Client) ID
                <input
                  type="text"
                  value={spDraft.clientId}
                  onChange={e => setSpDraft(d => ({ ...d, clientId: e.target.value.trim() }))}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  required
                />
              </label>
              <label>
                Directory (Tenant) ID
                <input
                  type="text"
                  value={spDraft.tenantId}
                  onChange={e => setSpDraft(d => ({ ...d, tenantId: e.target.value.trim() }))}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  required
                />
              </label>
            </div>

            {/* Advanced: field mapping */}
            <button
              type="button"
              className="sp-advanced-toggle"
              onClick={() => setShowAdvanced(v => !v)}
            >
              {showAdvanced ? '▾' : '▸'} Advanced: SharePoint column name mapping
            </button>

            {showAdvanced && (
              <div className="sp-fieldmap">
                <p className="sp-hint">
                  Enter the internal column names from your SharePoint list. Leave blank to use the defaults.
                </p>
                {[
                  ['date',    'Event start date/time', 'EventDate'],
                  ['endDate', 'Event end date/time',   'EndDate'],
                  ['type',    'Event type / category', 'Category'],
                  ['audience','Audience',              'Audience'],
                  ['owner',   'Owner / organizer',     'Owner'],
                  ['notes',   'Notes / description',   'Body'],
                  ['status',  'Status',                'Status'],
                  ['tool',    'Demo tool',             'DemoTool'],
                ].map(([key, label, placeholder]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="text"
                      value={(spDraft.fieldMap || {})[key] || ''}
                      onChange={e => setSpDraft(d => ({
                        ...d,
                        fieldMap: { ...(d.fieldMap || {}), [key]: e.target.value.trim() }
                      }))}
                      placeholder={placeholder}
                    />
                  </label>
                ))}
              </div>
            )}

            <div className="sp-form-actions">
              <button type="submit" className="btn-sp-primary" disabled={isBusy}>
                Save Configuration
              </button>
              {!isConnected && spDraft.clientId && spDraft.tenantId && (
                <button
                  type="button"
                  className="btn-sp-primary"
                  onClick={handleConnect}
                  disabled={isBusy}
                >
                  {spStatus === 'connecting' ? 'Connecting…' : 'Connect & Sign In'}
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* ══════════════════════════════════════════════════════
          Tab: Add event
      ═══════════════════════════════════════════════════════ */}
      {tab === 'add' && (
        <section className="add-event-panel" aria-label="Add conference">
          <h2>Add Conference / Event</h2>
          {saved && <p className="save-banner">Event added — it now appears on the calendar.</p>}
          <form className="add-event-form" onSubmit={handleAddEvent}>
            <div className="form-row">
              <label>Title *<input name="title" required value={form.title} onChange={handleFormChange} placeholder="e.g. TCT Annual Conference" /></label>
              <label>Type *
                <select name="type" required value={form.type} onChange={handleFormChange}>
                  {EVENT_TYPES.map(t => <option key={t} value={t}>{t.replace('-', ' ')}</option>)}
                </select>
              </label>
            </div>
            <div className="form-row">
              <label>Date *<input type="date" name="date" required value={form.date} onChange={handleFormChange} /></label>
              <label>Start Time<input type="time" name="time" value={form.time} onChange={handleFormChange} /></label>
              <label>Duration (min)<input type="number" name="duration" min="15" step="15" value={form.duration} onChange={handleFormChange} /></label>
            </div>
            <div className="form-row">
              <label>Audience<input name="audience" value={form.audience} onChange={handleFormChange} placeholder="e.g. Interventional Cardiologists" /></label>
              <label>Owner<input name="owner" value={form.owner} onChange={handleFormChange} placeholder="e.g. Conference Team" /></label>
            </div>
            <div className="form-row">
              <label>Demo Tool
                <select name="tool" value={form.tool} onChange={handleFormChange}>
                  <option value="">— None —</option>
                  {DEMO_TOOLS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <label>Status
                <select name="status" value={form.status} onChange={handleFormChange}>
                  <option value="confirmed">Confirmed</option>
                  <option value="tentative">Tentative</option>
                </select>
              </label>
            </div>
            <label className="full-width">Notes<textarea name="notes" rows="3" value={form.notes} onChange={handleFormChange} placeholder="Equipment, logistics, or other notes" /></label>
            <button type="submit" className="submit-btn">Add to Calendar</button>
          </form>
        </section>
      )}

      {/* ══════════════════════════════════════════════════════
          Tab: Calendar
      ═══════════════════════════════════════════════════════ */}
      {tab === 'calendar' && (
        <>
          <section className="calendar-panel" aria-label="Marketing calendar">
            <div className="calendar-toolbar">
              <button onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
              <h2>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
              <button onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
              <button className="today-button" onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}>Today</button>
            </div>
            <div className="legend">
              {['conference', 'training', 'hands-on', 'product-demo'].map(type => (
                <span key={type}><i className={type} />{type.replace('-', ' ')}</span>
              ))}
              {isConnected && <span className="legend-sp"><span className="sp-dot sp-dot--on sp-dot--sm" />SharePoint</span>}
            </div>
            <div className="weekdays">{DAYS.map(d => <div key={d}>{d}</div>)}</div>
            <div className="month-grid">
              {days.map(day => {
                const key = dateKey(day)
                const dayEvents = eventsByDate[key] || []
                const isCurrent = day.getMonth() === month.getMonth()
                return (
                  <div key={key} className={`day ${isCurrent ? '' : 'outside'} ${key === dateKey(today) ? 'is-today' : ''}`}>
                    <span className="day-number">{day.getDate()}</span>
                    {dayEvents.slice(0, 3).map(evt => (
                      <button
                        key={evt.id}
                        className={`event ${eventClass(evt.type)}${evt._source === 'sharepoint' ? ' event--sp' : ''}`}
                        onClick={() => setSelected(evt)}
                      >
                        {evt.title}
                      </button>
                    ))}
                    {dayEvents.length > 3 && <span className="more-events">+{dayEvents.length - 3} more</span>}
                  </div>
                )
              })}
            </div>
          </section>

          <section className="upcoming-panel">
            <div>
              <h2>Upcoming events</h2>
              <p>Next scheduled education and demo programs</p>
            </div>
            <div className="event-list">
              {upcoming.map(evt => (
                <button className="event-row" key={evt.id} onClick={() => setSelected(evt)}>
                  <time>{formatDate(evt.date)}<small>{formatTime(evt.time)}</small></time>
                  <span>
                    <strong>{evt.title}</strong>
                    <small>{evt.audience}</small>
                  </span>
                  <em className={eventClass(evt.type)}>{evt.type.replace('-', ' ')}</em>
                </button>
              ))}
            </div>
            <p className="tool-count">{DEMO_TOOLS.filter(t => t.status === 'active').length} active demo tools tracked</p>
          </section>
        </>
      )}

      {/* ── Event detail modal ── */}
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <article className="event-modal" role="dialog" aria-modal="true" aria-label="Event details" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)} aria-label="Close">×</button>
            {selected._source === 'sharepoint' && (
              <span className="sp-modal-badge">SharePoint</span>
            )}
            <p className="eyebrow">{selected.type.replace('-', ' ')}</p>
            <h2>{selected.title}</h2>
            <p><strong>{formatDate(selected.date)}</strong> · {formatTime(selected.time)}</p>
            <p>{selected.notes}</p>
            <dl>
              <dt>Audience</dt><dd>{selected.audience || 'Not specified'}</dd>
              <dt>Owner</dt><dd>{selected.owner || 'Not assigned'}</dd>
              {selected.duration && <><dt>Duration</dt><dd>{selected.duration} min</dd></>}
            </dl>
          </article>
        </div>
      )}
    </main>
  )
}
