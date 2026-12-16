import { useEffect, useMemo, useRef, useState } from 'react'
import { CALENDAR_EVENTS, DEMO_TOOLS, DATA_SOURCE_URL, formatDate, formatTime } from '../js/data.js'
import { SharePointService, DEFAULT_SP_CONFIG } from './sharepointService.js'
import './App.css'

const DAYS        = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const EVENT_TYPES = ['conference', 'training', 'hands-on', 'product-demo', 'webinar', 'campaign']
const LS_EVENTS   = 'mdt-custom-events'
const LS_SP_CFG   = 'mdt-sp-config'

function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function eventClass(type) { return EVENT_TYPES.includes(type) ? type : 'product-demo' }

const EMPTY_FORM = {
  title: '', date: '', time: '09:00', duration: 480,
  type: 'conference', tool: '', audience: '', owner: '', notes: '', status: 'confirmed',
}

function loadSpConfig() {
  try { return { ...DEFAULT_SP_CONFIG, ...JSON.parse(localStorage.getItem(LS_SP_CFG) || '{}') } }
  catch { return { ...DEFAULT_SP_CONFIG } }
}
function saveSpConfig(cfg) { localStorage.setItem(LS_SP_CFG, JSON.stringify(cfg)) }

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const today = new Date()

  // ── calendar ───────────────────────────────────────────────────────────────
  const [tab,      setTab]      = useState('calendar')
  const [month,    setMonth]    = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(null)

  const [customEvents, setCustomEvents] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS_EVENTS) || '[]') } catch { return [] }
  })
  const [form, setForm] = useState(EMPTY_FORM)
  const [saved, setSaved] = useState(false)

  // ── SharePoint ─────────────────────────────────────────────────────────────
  const [spConfig,   setSpConfig]   = useState(loadSpConfig)
  const [spDraft,    setSpDraft]    = useState(loadSpConfig)
  const [spStatus,   setSpStatus]   = useState('idle')   // idle|init|connecting|connected|syncing|error
  const [spError,    setSpError]    = useState('')
  const [spEvents,   setSpEvents]   = useState([])
  const [spUser,     setSpUser]     = useState(null)
  const [spSyncedAt, setSpSyncedAt] = useState(null)
  const [showAdv,    setShowAdv]    = useState(false)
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
    events.reduce((m, e) => { (m[e.date] ||= []).push(e); return m }, {}),
    [events]
  )

  const upcoming = useMemo(() =>
    events
      .filter(e => e.date >= dateKey(today))
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .slice(0, 8),
    [events, today]
  )

  // ── auto-init on mount ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!spConfig.clientId || !spConfig.tenantId) return
    setSpStatus('init')
    const svc = new SharePointService(spConfig)
    svc.initialize()
      .then(already => {
        spService.current = svc
        if (already) { setSpUser(svc.account); setSpStatus('connected'); doSync(svc) }
        else setSpStatus('idle')
      })
      .catch(err => { setSpError(err.message); setSpStatus('error') })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── sync helper ────────────────────────────────────────────────────────────
  async function doSync(svcOverride) {
    const svc = svcOverride || spService.current
    if (!svc) return
    setSpStatus('syncing'); setSpError('')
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
    setSpStatus('connecting'); setSpError('')
    try {
      saveSpConfig(spConfig)
      const svc = new SharePointService(spConfig)
      await svc.initialize()
      const account = await svc.signIn()
      spService.current = svc
      setSpUser(account)
      setSpStatus('connected')
      await doSync(svc)
    } catch (err) { setSpError(err.message); setSpStatus('idle') }
  }

  async function handleDisconnect() {
    try { await spService.current?.signOut() } catch { /* ignore */ }
    spService.current = null
    setSpUser(null); setSpEvents([]); setSpStatus('idle'); setSpSyncedAt(null)
  }

  function handleSaveConfig(e) {
    e.preventDefault()
    const cfg = { ...spDraft }
    setSpConfig(cfg); saveSpConfig(cfg)
    setSpStatus('init')
    const svc = new SharePointService(cfg)
    svc.initialize()
      .then(already => {
        spService.current = svc
        if (already) { setSpUser(svc.account); setSpStatus('connected'); doSync(svc) }
        else setSpStatus('idle')
      })
      .catch(err => { setSpError(err.message); setSpStatus('error') })
  }

  // ── draft helpers ──────────────────────────────────────────────────────────
  function setDraft(key, value) { setSpDraft(d => ({ ...d, [key]: value })) }

  function toggleDocFile(idx) {
    const files = [...(spDraft.docFiles || [])]
    files[idx] = { ...files[idx], enabled: !files[idx].enabled }
    setDraft('docFiles', files)
  }
  function setDocFilePath(idx, value) {
    const files = [...(spDraft.docFiles || [])]
    files[idx] = { ...files[idx], path: value }
    setDraft('docFiles', files)
  }
  function setDocFileYear(idx, value) {
    const files = [...(spDraft.docFiles || [])]
    files[idx] = { ...files[idx], year: parseInt(value) || new Date().getFullYear() }
    setDraft('docFiles', files)
  }
  function addDocFile() {
    setDraft('docFiles', [...(spDraft.docFiles || []), { path: '', year: new Date().getFullYear(), enabled: true }])
  }
  function removeDocFile(idx) {
    setDraft('docFiles', (spDraft.docFiles || []).filter((_, i) => i !== idx))
  }

  // ── calendar helpers ───────────────────────────────────────────────────────
  function handleFormChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value })); setSaved(false)
  }
  function handleAddEvent(e) {
    e.preventDefault()
    const ev = { ...form, id: `evt-custom-${Date.now()}`, duration: Number(form.duration) }
    const updated = [...customEvents, ev]
    setCustomEvents(updated)
    localStorage.setItem(LS_EVENTS, JSON.stringify(updated))
    setSaved(true); setForm(EMPTY_FORM)
  }
  function shiftMonth(n) { setMonth(m => new Date(m.getFullYear(), m.getMonth() + n, 1)) }

  // ── status display ─────────────────────────────────────────────────────────
  const isConnected = spStatus === 'connected'
  const isBusy      = ['init','connecting','syncing'].includes(spStatus)

  const STATUS_LABEL = {
    idle:       'Not connected',
    init:       'Initialising…',
    connecting: 'Connecting…',
    connected:  spUser ? `Connected · ${spUser.name || spUser.username}` : 'Connected',
    syncing:    'Syncing…',
    error:      'Error',
  }

  const docLabel = isConnected
    ? `${spEvents.length} event${spEvents.length !== 1 ? 's' : ''} from SharePoint`
    : ''
  const syncedLabel = spSyncedAt
    ? `synced ${spSyncedAt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
    : ''

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <main className="calendar-app">

      {/* Header */}
      <header className="app-header">
        <div>
          <p className="eyebrow">Coronary Education & Marketing</p>
          <h1>Demo Tools Calendar</h1>
          <p className="subtitle">Education events and demo-tool allocation — 2026 / 2027</p>
        </div>
        <div className="header-actions">
          <a className="source-link" href={DATA_SOURCE_URL} target="_blank" rel="noreferrer">
            Open SharePoint source
          </a>
        </div>
      </header>

      {/* SP banner */}
      {isConnected && tab !== 'sharepoint' && (
        <div className="sp-banner">
          <span className="sp-dot sp-dot--on" />
          <span>{docLabel}{syncedLabel ? ` · ${syncedLabel}` : ''}</span>
          <button className="sp-banner-btn" onClick={() => doSync()} disabled={isBusy}>
            {spStatus === 'syncing' ? 'Syncing…' : 'Sync Now'}
          </button>
          <button className="sp-banner-link" onClick={() => setTab('sharepoint')}>Settings</button>
        </div>
      )}

      {/* Nav */}
      <nav className="tab-nav" role="tablist">
        <button role="tab" aria-selected={tab === 'calendar'}   className={tab === 'calendar'   ? 'active' : ''} onClick={() => setTab('calendar')}>Calendar</button>
        <button role="tab" aria-selected={tab === 'add'}        className={tab === 'add'        ? 'active' : ''} onClick={() => setTab('add')}>+ Add Event</button>
        <button role="tab" aria-selected={tab === 'sharepoint'} className={`sp-tab-btn ${tab === 'sharepoint' ? 'active' : ''}`} onClick={() => setTab('sharepoint')}>
          <span className={`sp-dot ${isConnected ? 'sp-dot--on' : ''}`} />
          SharePoint
        </button>
      </nav>

      {/* ══ Tab: SharePoint ══════════════════════════════════════════════════ */}
      {tab === 'sharepoint' && (
        <section className="sp-panel" aria-label="SharePoint connection">

          {/* Panel header */}
          <div className="sp-panel-header">
            <div>
              <h2>SharePoint Connection</h2>
              <p className="subtitle">
                Pulls events from the{' '}
                <a href="https://share.philips.com/sites/CoronaryEducationMarketingCalendar" target="_blank" rel="noreferrer">
                  CoronaryEducationMarketingCalendar
                </a>{' '}
                Word documents.
              </p>
            </div>
            <div className={`sp-status-badge sp-status--${spStatus}`}>
              <span className={`sp-dot ${isConnected ? 'sp-dot--on' : ''}`} />
              {STATUS_LABEL[spStatus] || 'Not connected'}
            </div>
          </div>

          {spError && (
            <div className="sp-error" role="alert">
              <strong>Error — </strong>{spError}
            </div>
          )}

          {/* Connected summary */}
          {isConnected && (
            <div className="sp-connected-row">
              <div className="sp-info-grid">
                <span>Events loaded</span>  <strong>{spEvents.length}</strong>
                <span>Last synced</span>    <strong>{spSyncedAt ? spSyncedAt.toLocaleTimeString() : '—'}</strong>
              </div>
              <div className="sp-action-row">
                <button className="btn-sp-primary" onClick={() => doSync()} disabled={isBusy}>
                  {spStatus === 'syncing' ? 'Syncing…' : 'Sync Now'}
                </button>
                <button className="btn-sp-ghost" onClick={handleDisconnect}>Disconnect</button>
              </div>
            </div>
          )}

          {/* Config form */}
          <form className="sp-config-form" onSubmit={handleSaveConfig}>

            {/* Source type toggle */}
            <h3>Data source</h3>
            <div className="sp-source-toggle">
              {[['docx','Word Documents (.docx)'],['list','SharePoint List']].map(([v, label]) => (
                <label key={v} className={`sp-source-opt ${spDraft.sourceType === v ? 'active' : ''}`}>
                  <input
                    type="radio" name="sourceType" value={v}
                    checked={spDraft.sourceType === v}
                    onChange={() => setDraft('sourceType', v)}
                  />
                  {label}
                </label>
              ))}
            </div>

            {/* ── DOCX config ── */}
            {spDraft.sourceType === 'docx' && (
              <>
                <h3>Document site</h3>
                <div className="sp-form-row">
                  <label className="full-sp-row">
                    SharePoint site URL
                    <input
                      type="url" value={spDraft.docSiteUrl}
                      onChange={e => setDraft('docSiteUrl', e.target.value)}
                      placeholder="https://share.philips.com/sites/CoronaryEducationMarketingCalendar"
                      required
                    />
                  </label>
                </div>

                <h3>Calendar documents</h3>
                <div className="sp-docfiles">
                  {(spDraft.docFiles || []).map((file, idx) => (
                    <div key={idx} className="sp-docfile-row">
                      <label className="sp-checkbox">
                        <input type="checkbox" checked={file.enabled !== false} onChange={() => toggleDocFile(idx)} />
                        <span className="sp-checkbox-label">Include</span>
                      </label>
                      <input
                        type="text" className="sp-docfile-path"
                        value={file.path}
                        onChange={e => setDocFilePath(idx, e.target.value)}
                        placeholder="General/2026 Education and Events Calendar.docx"
                      />
                      <input
                        type="number" className="sp-docfile-year"
                        value={file.year || ''}
                        onChange={e => setDocFileYear(idx, e.target.value)}
                        placeholder="Year"
                        min="2020" max="2035"
                      />
                      <button type="button" className="sp-docfile-remove" onClick={() => removeDocFile(idx)} title="Remove">×</button>
                    </div>
                  ))}
                  <button type="button" className="btn-sp-ghost sp-add-doc-btn" onClick={addDocFile}>
                    + Add another document
                  </button>
                </div>
              </>
            )}

            {/* ── List config ── */}
            {spDraft.sourceType === 'list' && (
              <>
                <h3>List details</h3>
                <div className="sp-form-row">
                  <label>
                    SharePoint site URL
                    <input
                      type="url" value={spDraft.siteUrl}
                      onChange={e => setDraft('siteUrl', e.target.value)}
                      placeholder="https://share.philips.com/sites/MarketingandTrainingEventsDemos"
                      required
                    />
                  </label>
                  <label>
                    List name
                    <input
                      type="text" value={spDraft.listName}
                      onChange={e => setDraft('listName', e.target.value)}
                      placeholder="Events"
                      required
                    />
                  </label>
                </div>

                <button type="button" className="sp-advanced-toggle" onClick={() => setShowAdv(v => !v)}>
                  {showAdv ? '▾' : '▸'} Advanced: column name mapping
                </button>
                {showAdv && (
                  <div className="sp-fieldmap">
                    <p className="sp-hint">Leave blank to use defaults.</p>
                    {[
                      ['date',    'Start date/time', 'EventDate'],
                      ['endDate', 'End date/time',   'EndDate'],
                      ['type',    'Event type',       'Category'],
                      ['audience','Audience',         'Audience'],
                      ['owner',   'Owner',            'Owner'],
                      ['notes',   'Notes',            'Body'],
                      ['status',  'Status',           'Status'],
                    ].map(([key, label, ph]) => (
                      <label key={key}>
                        {label}
                        <input
                          type="text"
                          value={(spDraft.fieldMap || {})[key] || ''}
                          onChange={e => setDraft('fieldMap', { ...(spDraft.fieldMap || {}), [key]: e.target.value.trim() })}
                          placeholder={ph}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* Azure AD (shared) */}
            <h3>Azure AD app registration</h3>
            <p className="sp-hint">
              Register an app at{' '}
              <a href="https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noreferrer">
                portal.azure.com
              </a>{' '}
              with <code>Sites.Read.All</code> (delegated) and add{' '}
              <code>{window.location.origin}</code> as a Single-page application redirect URI.
            </p>
            <div className="sp-form-row">
              <label>
                Application (Client) ID
                <input
                  type="text" value={spDraft.clientId}
                  onChange={e => setDraft('clientId', e.target.value.trim())}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  required
                />
              </label>
              <label>
                Directory (Tenant) ID
                <input
                  type="text" value={spDraft.tenantId}
                  onChange={e => setDraft('tenantId', e.target.value.trim())}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  required
                />
              </label>
            </div>

            <div className="sp-form-actions">
              <button type="submit" className="btn-sp-primary" disabled={isBusy}>Save</button>
              {!isConnected && spDraft.clientId && spDraft.tenantId && (
                <button type="button" className="btn-sp-primary" onClick={handleConnect} disabled={isBusy}>
                  {spStatus === 'connecting' ? 'Connecting…' : 'Connect & Sign In'}
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* ══ Tab: Add event ════════════════════════════════════════════════════ */}
      {tab === 'add' && (
        <section className="add-event-panel" aria-label="Add event">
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
              <label>Start time<input type="time" name="time" value={form.time} onChange={handleFormChange} /></label>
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
            <label className="full-width">Notes<textarea name="notes" rows="3" value={form.notes} onChange={handleFormChange} /></label>
            <button type="submit" className="submit-btn">Add to Calendar</button>
          </form>
        </section>
      )}

      {/* ══ Tab: Calendar ════════════════════════════════════════════════════ */}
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
              {['conference','training','hands-on','product-demo'].map(type => (
                <span key={type}><i className={type} />{type.replace('-', ' ')}</span>
              ))}
              {isConnected && <span className="legend-sp"><span className="sp-dot sp-dot--on sp-dot--sm" />SharePoint</span>}
            </div>
            <div className="weekdays">{DAYS.map(d => <div key={d}>{d}</div>)}</div>
            <div className="month-grid">
              {days.map(day => {
                const key      = dateKey(day)
                const dayEvts  = eventsByDate[key] || []
                const isCur    = day.getMonth() === month.getMonth()
                return (
                  <div key={key} className={`day${isCur ? '' : ' outside'}${key === dateKey(today) ? ' is-today' : ''}`}>
                    <span className="day-number">{day.getDate()}</span>
                    {dayEvts.slice(0, 3).map(evt => (
                      <button
                        key={evt.id}
                        className={`event ${eventClass(evt.type)}${evt._source?.startsWith('sharepoint') ? ' event--sp' : ''}`}
                        onClick={() => setSelected(evt)}
                      >
                        {evt.title}
                      </button>
                    ))}
                    {dayEvts.length > 3 && <span className="more-events">+{dayEvts.length - 3} more</span>}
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
                  <span><strong>{evt.title}</strong><small>{evt.audience}</small></span>
                  <em className={eventClass(evt.type)}>{evt.type.replace('-', ' ')}</em>
                </button>
              ))}
            </div>
            <p className="tool-count">{DEMO_TOOLS.filter(t => t.status === 'active').length} active demo tools tracked</p>
          </section>
        </>
      )}

      {/* Event detail modal */}
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <article className="event-modal" role="dialog" aria-modal="true" aria-label="Event details" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)} aria-label="Close">×</button>
            {selected._source?.startsWith('sharepoint') && <span className="sp-modal-badge">SharePoint</span>}
            <p className="eyebrow">{selected.type.replace('-', ' ')}</p>
            <h2>{selected.title}</h2>
            <p><strong>{formatDate(selected.date)}</strong> · {formatTime(selected.time)}</p>
            {selected.notes && <p>{selected.notes}</p>}
            <dl>
              <dt>Audience</dt><dd>{selected.audience || 'Not specified'}</dd>
              <dt>Owner</dt>   <dd>{selected.owner    || 'Not assigned'}</dd>
              {selected.duration > 0 && <><dt>Duration</dt><dd>{selected.duration} min</dd></>}
            </dl>
          </article>
        </div>
      )}
    </main>
  )
}
