/**
 * SharePoint Service
 *
 * Handles Microsoft authentication (MSAL) and fetches calendar events
 * from a SharePoint list via the Microsoft Graph API.
 *
 * Target site: https://share.philips.com/sites/MarketingandTrainingEventsDemos
 */

import { PublicClientApplication, InteractionRequiredAuthError } from '@azure/msal-browser'

const GRAPH_BASE = 'https://graph.microsoft.com/v1.0'
const GRAPH_SCOPES = ['https://graph.microsoft.com/Sites.Read.All']

// ─── field normalisation helpers ─────────────────────────────────────────────

function dateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function normalizeType(raw = '') {
  const s = raw.toLowerCase().replace(/[\s_]+/g, '-')
  const exact = ['conference', 'training', 'hands-on', 'product-demo', 'webinar', 'campaign']
  if (exact.includes(s)) return s
  if (s.includes('conference') || s.includes('congress') || s.includes('symposium')) return 'conference'
  if (s.includes('train') || s.includes('workshop') || s.includes('bootcamp') || s.includes('fellows')) return 'training'
  if (s.includes('webinar') || s.includes('virtual')) return 'webinar'
  if (s.includes('demo') || s.includes('showcase')) return 'product-demo'
  if (s.includes('campaign') || s.includes('launch') || s.includes('marketing')) return 'campaign'
  if (s.includes('hands') || s.includes('lab') || s.includes('hands-on')) return 'hands-on'
  return 'conference'
}

function normalizeStatus(raw = '') {
  const s = raw.toLowerCase()
  if (s.includes('complet') || s.includes('done') || s.includes('past') || s.includes('closed')) return 'completed'
  if (s.includes('tentative') || s.includes('pending') || s.includes('provisional') || s.includes('draft')) return 'tentative'
  return 'confirmed'
}

// pick the first non-empty value from an object given a priority list of keys
function pick(obj, ...keys) {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return String(obj[k])
  }
  return ''
}

// ─── SharePoint service class ─────────────────────────────────────────────────

export class SharePointService {
  constructor(config) {
    this.config = config
    this._msal = null
    this.account = null
  }

  /**
   * Initialise MSAL. Returns true if a cached session already exists.
   */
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
    if (accounts.length) {
      this.account = accounts[0]
      return true  // already signed in
    }
    return false
  }

  async signIn() {
    const result = await this._msal.loginPopup({
      scopes: GRAPH_SCOPES,
      prompt: 'select_account',
    })
    this.account = result.account
    return result.account
  }

  async signOut() {
    if (!this._msal) return
    await this._msal.logoutPopup({ account: this.account })
    this.account = null
  }

  // ─── Graph API helpers ──────────────────────────────────────────────────────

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
    const url = path.startsWith('http') ? path : `${GRAPH_BASE}${path}`
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    if (!resp.ok) {
      const body = await resp.text()
      throw new Error(`Graph ${resp.status}: ${body.slice(0, 200)}`)
    }
    return resp.json()
  }

  // ─── Event fetching ─────────────────────────────────────────────────────────

  async fetchEvents() {
    const { siteUrl, listName } = this.config

    // Resolve site id from URL
    const u = new URL(siteUrl)
    const site = await this._get(`/sites/${u.hostname}:${u.pathname}`)
    const siteId = site.id

    // Page through all list items
    let items = []
    let next = `/sites/${siteId}/lists/${encodeURIComponent(listName)}/items?expand=fields&$top=200`
    while (next) {
      const page = await this._get(next)
      items = items.concat(page.value || [])
      next = page['@odata.nextLink'] || null
    }

    return this._mapItems(items)
  }

  _mapItems(items) {
    const fm = this.config.fieldMap || {}

    // Helper: get field value using configured name, then common aliases
    const fv = (fields, key, ...aliases) => {
      const configured = fm[key]
      return pick(fields, ...(configured ? [configured] : []), ...aliases)
    }

    return items.flatMap(item => {
      const f = item.fields || {}

      // Date is required
      const rawDate = fv(f, 'date', 'EventDate', 'StartDate', 'Date', 'Start', 'ScheduledDate')
      if (!rawDate) return []
      const eventDate = new Date(rawDate)
      if (isNaN(eventDate)) return []

      // Duration from end date
      const rawEnd = fv(f, 'endDate', 'EndDate', 'DueDate', 'End', 'EndTime')
      let duration = 480
      if (rawEnd) {
        const end = new Date(rawEnd)
        if (!isNaN(end) && end > eventDate) duration = Math.round((end - eventDate) / 60000)
      }

      return [{
        id: `sp-live-${item.id}`,
        title: fv(f, 'title', 'Title', 'EventTitle', 'Name').slice(0, 160) || 'Untitled',
        date: dateKey(eventDate),
        time: `${String(eventDate.getHours()).padStart(2, '0')}:${String(eventDate.getMinutes()).padStart(2, '0')}`,
        duration,
        type: normalizeType(fv(f, 'type', 'EventType', 'Category', 'Type', 'ProgramType')),
        tool: fv(f, 'tool', 'DemoTool', 'Tool', 'Equipment'),
        audience: fv(f, 'audience', 'Audience', 'TargetAudience', 'Attendees'),
        owner: fv(f, 'owner', 'Owner', 'Organizer', 'ProgramOwner', 'Author'),
        notes: fv(f, 'notes', 'Body', 'Description', 'Notes', 'Comments').slice(0, 500),
        status: normalizeStatus(fv(f, 'status', 'Status', 'EventStatus')),
        _source: 'sharepoint',
      }]
    })
  }
}

// ─── Default config ───────────────────────────────────────────────────────────

export const DEFAULT_SP_CONFIG = {
  siteUrl: 'https://share.philips.com/sites/MarketingandTrainingEventsDemos',
  listName: 'Events',
  clientId: '',
  tenantId: '',
  fieldMap: {},
}
