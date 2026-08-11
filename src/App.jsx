import { useMemo, useState } from 'react'
import { CALENDAR_EVENTS, DEMO_TOOLS, DATA_SOURCE_URL, formatDate, formatTime } from '../js/data.js'
import './App.css'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function eventClass(type) {
  return ['conference', 'training', 'hands-on', 'webinar', 'campaign'].includes(type) ? type : 'product-demo'
}

export default function App() {
  const today = new Date()
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selected, setSelected] = useState(null)

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1)
    const start = new Date(month.getFullYear(), month.getMonth(), 1 - first.getDay())
    return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
  }, [month])
  const eventsByDate = useMemo(() => CALENDAR_EVENTS.reduce((all, event) => {
    ;(all[event.date] ||= []).push(event)
    return all
  }, {}), [])
  const upcoming = useMemo(() => CALENDAR_EVENTS
    .filter(event => event.date >= dateKey(today))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .slice(0, 8), [today])

  function shiftMonth(amount) {
    setMonth(current => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  }

  return (
    <main className="calendar-app">
      <header className="app-header">
        <div>
          <p className="eyebrow">Coronary Education & Marketing</p>
          <h1>Demo Tools Calendar</h1>
          <p className="subtitle">2026 education events and demo-tool allocation overview</p>
        </div>
        <a className="source-link" href={DATA_SOURCE_URL} target="_blank" rel="noreferrer">Open SharePoint source</a>
      </header>

      <section className="calendar-panel" aria-label="Marketing calendar">
        <div className="calendar-toolbar">
          <button onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
          <h2>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
          <button onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
          <button className="today-button" onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}>Today</button>
        </div>
        <div className="legend">
          {['conference', 'training', 'hands-on', 'product-demo'].map(type => <span key={type}><i className={type} />{type.replace('-', ' ')}</span>)}
        </div>
        <div className="weekdays">{DAYS.map(day => <div key={day}>{day}</div>)}</div>
        <div className="month-grid">
          {days.map(day => {
            const key = dateKey(day)
            const dayEvents = eventsByDate[key] || []
            const isCurrent = day.getMonth() === month.getMonth()
            return <div key={key} className={`day ${isCurrent ? '' : 'outside'} ${key === dateKey(today) ? 'is-today' : ''}`}>
              <span className="day-number">{day.getDate()}</span>
              {dayEvents.slice(0, 3).map(event => <button key={event.id} className={`event ${eventClass(event.type)}`} onClick={() => setSelected(event)}>{event.title}</button>)}
              {dayEvents.length > 3 && <span className="more-events">+{dayEvents.length - 3} more</span>}
            </div>
          })}
        </div>
      </section>

      <section className="upcoming-panel">
        <div><h2>Upcoming events</h2><p>Next scheduled education and demo programs</p></div>
        <div className="event-list">
          {upcoming.map(event => <button className="event-row" key={event.id} onClick={() => setSelected(event)}>
            <time>{formatDate(event.date)}<small>{formatTime(event.time)}</small></time>
            <span><strong>{event.title}</strong><small>{event.audience}</small></span>
            <em className={eventClass(event.type)}>{event.type.replace('-', ' ')}</em>
          </button>)}
        </div>
        <p className="tool-count">{DEMO_TOOLS.filter(tool => tool.status === 'active').length} active demo tools tracked</p>
      </section>

      {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}>
        <article className="event-modal" role="dialog" aria-modal="true" aria-label="Event details" onClick={event => event.stopPropagation()}>
          <button className="close" onClick={() => setSelected(null)} aria-label="Close">×</button>
          <p className="eyebrow">{selected.type.replace('-', ' ')}</p>
          <h2>{selected.title}</h2>
          <p><strong>{formatDate(selected.date)}</strong> · {formatTime(selected.time)}</p>
          <p>{selected.notes}</p>
          <dl><dt>Audience</dt><dd>{selected.audience || 'Not specified'}</dd><dt>Owner</dt><dd>{selected.owner || 'Not assigned'}</dd></dl>
        </article>
      </div>}
    </main>
  )
}
