/**
 * SharePoint Service
 *
 * Handles Microsoft authentication (MSAL) and fetches calendar events from
 * either a SharePoint list OR one or more Word documents (.docx), all via
 * the Microsoft Graph API.
 *
 * Data sources (both on the same SP site):
 *   2026 Education and Events Calendar.docx  (docId 4983B595-C844-485E-9057-8DB22E087869)
 *   2027 Education and Events Calendar.docx  (docId 21A74041-CAA1-4E0A-814E-437D22DB5D79)
 *
 * Target publish site: https://share.philips.com/sites/MarketingandTrainingEventsDemos
 */

import { PublicClientApplication, InteractionRequiredAuthError } from '@azure/msal-browser'
import mammoth from 'mammoth'

const GRAPH_BASE  = 'https://graph.microsoft.com/v1.0'
const GRAPH_SCOPES = ['https://graph.microsoft.com/Sites.Read.All']

// ─── date / type helpers (module-level, used by the parser) ──────────────────

const MONTH_NAMES = [
  'january','february','march','april','may','june',
  'july','august','september','october','november','december',
]

function extractMonthFromText(text) {
  const t = (text || '').toLowerCase().trim()
  return MONTH_NAMES.findIndex(m => t.includes(m) || t.startsWith(m.slice(0, 3)))
}

/**
 * Parse a wide variety of date strings from Word calendars.
 * Returns { date: 'YYYY-MM-DD' } or null.
 */
function parseFlexDate(raw, year, ctxMonth) {
  let str = (raw || '').trim()
  if (!str) return ctxMonth >= 0 ? null : null

  // Strip trailing range: "Jan 12-15"  →  "Jan 12",   "12-14"  →  "12"
  str = str.replace(/\s*[-–—]\s*(?:[A-Za-z]+ *\d+|\d+)\s*$/, '').trim()

  // ISO: 2026-01-12
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return { date: str.slice(0, 10) }

  // "Month Day[, Year]" or "Month Day Year": January 12  /  Jan 12  /  March 28, 2026
  const md = str.match(/([A-Za-z]+)\s+(\d{1,2})/i)
  if (md) {
    const mIdx = MONTH_NAMES.findIndex(m => m.startsWith(md[1].toLowerCase().slice(0, 3)))
    if (mIdx >= 0) {
      const y = str.match(/\b(20\d{2})\b/)?.[1] || year
      return { date: `${y}-${String(mIdx + 1).padStart(2, '0')}-${String(parseInt(md[2])).padStart(2, '0')}` }
    }
  }

  // "Day Month Year": "12 January 2026"
  const dm = str.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/)
  if (dm) {
    const mIdx = MONTH_NAMES.findIndex(m => m.startsWith(dm[2].toLowerCase().slice(0, 3)))
    if (mIdx >= 0) return { date: `${dm[3]}-${String(mIdx + 1).padStart(2, '0')}-${String(parseInt(dm[1])).padStart(2, '0')}` }
  }

  // M/D/YYYY or M/D/YY
  const sl = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/)
  if (sl) {
    const y = sl[3].length === 2 ? '20' + sl[3] : sl[3]
    return { date: `${y}-${String(parseInt(sl[1])).padStart(2, '0')}-${String(parseInt(sl[2])).padStart(2, '0')}` }
  }

  // Plain day number with month context: "12"  →  2026-01-12
  if (/^\d{1,2}$/.test(str) && ctxMonth >= 0) {
    const d = parseInt(str)
    if (d >= 1 && d <= 31) return { date: `${year}-${String(ctxMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}` }
  }

  return null
}

function inferType(text) {
  const t = (text || '').toLowerCase()
  if (/\bwebinar\b|\bvirtual session\b/.test(t)) return 'webinar'
  if (/\btraining\b|\bworkshop\b|\bbootcamp\b|\bfellows?\b|\bgraduat|\bcourse\b/.test(t)) return 'training'
  if (/\bhands.on\b|\bsimulat|\bpractical\b|\blab\b/.test(t)) return 'hands-on'
  if (/\bdemo\b|\bdemonstrat|\bshowcase\b/.test(t)) return 'product-demo'
  if (/\bcampaign\b|\blaunch\b/.test(t)) return 'campaign'
  return 'conference'
}

function inferStatus(raw) {
  const s = (raw || '').toLowerCase()
  if (s.includes('complet') || s.includes('done') || s.includes('past')) return 'completed'
  if (s.includes('tentative') || s.includes('pending') || s.includes('draft')) return 'tentative'
  return 'confirmed'
}

function slugify(str) {
  return str.slice(0, 12).replace(/[^a-z0-9]/gi, '').toLowerCase()
}

/** Score a row of cell texts to decide if it's a column header row. */
function detectColumnHeaders(texts) {
  const cols = {}
  let score = 0

  texts.forEach((raw, i) => {
    const t = raw.toLowerCase()
    if (/\bdate\b|\bwhen\b/.test(t))                               { cols.date = i;     score += 4 }
    else if (/\bevent\b|\btitle\b|\bname\b|\bprogram\b/.test(t))   { cols.title = i;    score += 4 }
    else if (/\bnotes?\b|\bequip|\balloc|\bdescription\b/.test(t)) { cols.notes = i;    score += 2 }
    else if (/\bowner\b|\borgani[zs]|\bcontact\b/.test(t))         { cols.owner = i;    score += 2 }
    else if (/\btype\b|\bcategory\b|\bformat\b/.test(t))           { cols.type = i;     score += 1 }
    else if (/\baudience\b|\battend/.test(t))                      { cols.audience = i; score += 1 }
    else if (/\bstatus\b/.test(t))                                 { cols.status = i;   score += 1 }
    else if (/\btime\b|\bstart time\b/.test(t))                    { cols.time = i;     score += 1 }
    else if (/\blocation\b|\bcity\b|\bvenue\b/.test(t))            { cols.location = i; score += 1 }
  })

  if (score < 4) return null

  // Fill gaps: if no date col, assume col 0; if no title col, assume col 1
  if (!('date'  in cols)) cols.date  = 0
  if (!('title' in cols)) cols.title = cols.date === 0 ? 1 : 0

  return cols
}

// ─── DOCX table parser ───────────────────────────────────────────────────────

function cellText(cell) {
  return (cell.textContent || '').replace(/\s+/g, ' ').trim()
}

function parseDocxTable(table, year, initialMonth) {
  const rows = [...table.querySelectorAll('tr')]
  const events = []
  let currentMonth = initialMonth
  let cols = null
  let headerSeen = false

  for (const row of rows) {
    const cells = [...row.querySelectorAll('td, th')]
    const texts = cells.map(cellText)
    if (texts.every(t => !t)) continue

    const meaningfulCount = texts.filter(t => t.length > 0).length

    // ── Detect month header rows ──
    // A month header is a row with one meaningful cell (possibly colspan) containing a month name
    const firstCell = cells[0]
    const hasColspan = firstCell && (parseInt(firstCell.getAttribute('colspan') || '1') > 1)
    const singleContent = meaningfulCount <= 2
    if (singleContent || hasColspan) {
      const combined = texts.join(' ')
      const m = extractMonthFromText(combined)
      if (m >= 0) { currentMonth = m; headerSeen = false; cols = null; continue }
    }

    // ── Detect column header row ──
    if (!headerSeen) {
      const detected = detectColumnHeaders(texts)
      if (detected) { cols = detected; headerSeen = true; continue }
      // If still no header on first data row, use positional defaults
      if (!cols) {
        cols = {
          date:  0,
          title: 1,
          notes: texts.length > 2 ? texts.length - 1 : -1,
        }
        // Don't skip — this row might itself be data
      }
    }

    // ── Parse data row ──
    const get = i => (i != null && i >= 0 && i < texts.length ? texts[i] : '')

    const rawDate = get(cols.date)
    const title   = get(cols.title)

    if (!title || title.length < 3) continue

    const parsed = parseFlexDate(rawDate, year, currentMonth)
    if (!parsed) continue

    events.push({
      id:       `docx-${parsed.date}-${slugify(title)}`,
      title:    title.slice(0, 160),
      date:     parsed.date,
      time:     get(cols.time) || '09:00',
      duration: 480,
      type:     inferType(title + ' ' + get(cols.type)),
      audience: get(cols.audience).slice(0, 200),
      owner:    get(cols.owner).slice(0, 100),
      notes:    (get(cols.notes) + (get(cols.location) ? ` · ${get(cols.location)}` : '')).slice(0, 500),
      status:   inferStatus(get(cols.status)),
      _source:  'sharepoint-docx',
    })
  }

  return { events, lastMonth: currentMonth }
}

function parseDocxHtml(html, year) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const root = doc.body.firstChild
  const events = []
  let currentMonth = -1

  // Walk top-level elements
  for (const el of [...(root?.children || [])]) {
    // Headings can carry month names ("JANUARY 2026", "February")
    if (/^H[1-6]$/.test(el.tagName)) {
      const m = extractMonthFromText(el.textContent)
      if (m >= 0) currentMonth = m
      continue
    }

    if (el.tagName === 'TABLE') {
      const { events: te, lastMonth } = parseDocxTable(el, year, currentMonth)
      events.push(...te)
      if (lastMonth >= 0) currentMonth = lastMonth
    }
  }

  // Deduplicate by date + normalised title
  const seen = new Set()
  return events.filter(e => {
    const key = `${e.date}|${e.title.toLowerCase().trim()}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// ─── SharePoint service class ─────────────────────────────────────────────────

export class SharePointService {
  constructor(config) {
    this.config  = config
    this._msal   = null
    this.account = null
    this._siteIdCache = {}   // url → graph site id
  }

  async initialize() {
    const { clientId, tenantId } = this.config
    if (!clientId || !tenantId) throw new Error('clientId and tenantId are required')

    this._msal = new PublicClientApplication({
      auth: {
        clientId,
        authority: `https://login.microsoftonline.com/${tenantId}`,
        redirectUri: window.location.origin,
      },
      cache: { cacheLocation: 'sessionStorage', storeAuthStateInCookie: false },
    })

    await this._msal.initialize()

    const accounts = this._msal.getAllAccounts()
    if (accounts.length) { this.account = accounts[0]; return true }
    return false
  }

  async signIn() {
    const r = await this._msal.loginPopup({ scopes: GRAPH_SCOPES, prompt: 'select_account' })
    this.account = r.account
    return r.account
  }

  async signOut() {
    if (this._msal) await this._msal.logoutPopup({ account: this.account }).catch(() => {})
    this.account = null
  }

  // ── Graph helpers ───────────────────────────────────────────────────────────

  async _getToken() {
    if (!this.account) throw new Error('Not signed in')
    try {
      const r = await this._msal.acquireTokenSilent({ scopes: GRAPH_SCOPES, account: this.account })
      return r.accessToken
    } catch (err) {
      if (err instanceof InteractionRequiredAuthError) {
        const r = await this._msal.acquireTokenPopup({ scopes: GRAPH_SCOPES, account: this.account })
        return r.accessToken
      }
      throw err
    }
  }

  async _get(path) {
    const token = await this._getToken()
    const url   = path.startsWith('http') ? path : `${GRAPH_BASE}${path}`
    const resp  = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } })
    if (!resp.ok) throw new Error(`Graph ${resp.status} ${resp.statusText}: ${path.slice(0, 80)}`)
    return resp.json()
  }

  async _getSiteId(siteUrl) {
    if (this._siteIdCache[siteUrl]) return this._siteIdCache[siteUrl]
    const u    = new URL(siteUrl)
    const site = await this._get(`/sites/${u.hostname}:${u.pathname}`)
    this._siteIdCache[siteUrl] = site.id
    return site.id
  }

  /** Download a file from SharePoint drive as an ArrayBuffer. */
  async _getFileBuffer(siteId, filePath) {
    // filePath is relative to the drive root, e.g. "General/2026 Education and Events Calendar.docx"
    const encoded = filePath.split('/').map(encodeURIComponent).join('/')
    const token   = await this._getToken()
    const url     = `${GRAPH_BASE}/sites/${siteId}/drive/root:/${encoded}:/content`

    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'follow',
    })
    if (!resp.ok) throw new Error(`File download failed (${resp.status}): ${filePath}`)
    return resp.arrayBuffer()
  }

  // ── Public: fetch events (dispatches on sourceType) ────────────────────────

  async fetchEvents() {
    if (this.config.sourceType === 'list') return this._fetchListEvents()
    return this._fetchDocxEvents()
  }

  // ── DOCX source ─────────────────────────────────────────────────────────────

  async _fetchDocxEvents() {
    const { docSiteUrl, docFiles = [] } = this.config
    const enabled = docFiles.filter(f => f.enabled !== false)
    if (!enabled.length) throw new Error('No document files enabled — check SharePoint settings.')

    const siteId = await this._getSiteId(docSiteUrl)

    const results = await Promise.allSettled(
      enabled.map(async ({ path, year }) => {
        const buffer = await this._getFileBuffer(siteId, path)
        const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer })
        return parseDocxHtml(html, year || new Date().getFullYear())
      })
    )

    // Flatten successes; re-throw if ALL failed
    const events = []
    const errors = []
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') events.push(...r.value)
      else errors.push(`${enabled[i].path}: ${r.reason?.message || r.reason}`)
    })

    if (events.length === 0 && errors.length) throw new Error(errors.join('\n'))

    // Deduplicate across documents
    const seen = new Set()
    return events.filter(e => {
      const key = `${e.date}|${e.title.toLowerCase().trim()}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }

  // ── List source ─────────────────────────────────────────────────────────────

  async _fetchListEvents() {
    const { siteUrl, listName, fieldMap = {} } = this.config
    const siteId = await this._getSiteId(siteUrl)

    let items = []
    let next  = `/sites/${siteId}/lists/${encodeURIComponent(listName)}/items?expand=fields&$top=200`
    while (next) {
      const page = await this._get(next)
      items = items.concat(page.value || [])
      next  = page['@odata.nextLink'] || null
    }
    return this._mapListItems(items, fieldMap)
  }

  _mapListItems(items, fm) {
    const fv = (f, key, ...aliases) => {
      const configured = fm[key]
      for (const k of configured ? [configured, ...aliases] : aliases) {
        if (f[k] !== undefined && f[k] !== null && f[k] !== '') return String(f[k])
      }
      return ''
    }

    return items.flatMap(item => {
      const f = item.fields || {}
      const rawDate = fv(f, 'date', 'EventDate', 'StartDate', 'Date')
      if (!rawDate) return []
      const d = new Date(rawDate)
      if (isNaN(d)) return []

      const rawEnd = fv(f, 'endDate', 'EndDate', 'DueDate')
      let duration = 480
      if (rawEnd) {
        const end = new Date(rawEnd)
        if (!isNaN(end) && end > d) duration = Math.round((end - d) / 60000)
      }

      return [{
        id:       `sp-live-${item.id}`,
        title:    fv(f, 'title', 'Title', 'EventTitle').slice(0, 160) || 'Untitled',
        date:     `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
        time:     `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
        duration,
        type:     inferType(fv(f, 'type', 'EventType', 'Category', 'Type')),
        tool:     fv(f, 'tool', 'DemoTool', 'Tool'),
        audience: fv(f, 'audience', 'Audience', 'TargetAudience'),
        owner:    fv(f, 'owner', 'Owner', 'Organizer', 'Author'),
        notes:    fv(f, 'notes', 'Body', 'Description', 'Notes').slice(0, 500),
        status:   inferStatus(fv(f, 'status', 'Status')),
        _source:  'sharepoint',
      }]
    })
  }
}

// ─── Default config ───────────────────────────────────────────────────────────

export const DEFAULT_SP_CONFIG = {
  sourceType:  'docx',   // 'docx' | 'list'

  // ── DOCX source ──────────────────────────────────────────────────────────
  docSiteUrl: 'https://share.philips.com/sites/CoronaryEducationMarketingCalendar',
  docFiles: [
    { path: 'General/2026 Education and Events Calendar.docx', year: 2026, enabled: true },
    { path: 'General/2027 Education and Events Calendar.docx', year: 2027, enabled: true },
  ],

  // ── List source (alternative) ─────────────────────────────────────────────
  siteUrl:  'https://share.philips.com/sites/MarketingandTrainingEventsDemos',
  listName: 'Events',
  fieldMap: {},

  // ── Azure AD ──────────────────────────────────────────────────────────────
  clientId: '',
  tenantId: '',
}
