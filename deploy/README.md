# Publishing & SharePoint Integration

This app connects to — and can be hosted on — the Philips SharePoint site:  
**https://share.philips.com/sites/MarketingandTrainingEventsDemos**

---

## 1 · Publishing the app to SharePoint

The script `deploy/deploy-to-sharepoint.ps1` builds the app and uploads it to the
site's **Site Assets** library so it can be embedded on any SharePoint page.

### Prerequisites

| Tool | Install |
|------|---------|
| Node.js ≥ 18 | https://nodejs.org |
| PnP.PowerShell | `Install-Module PnP.PowerShell -Scope CurrentUser -Force` |

### Run it

Open PowerShell from the repo root and run:

```powershell
.\deploy\deploy-to-sharepoint.ps1
```

The script will:
1. Run `npm run build` to produce `dist/`
2. Sign you in to SharePoint (browser popup)
3. Create `SiteAssets/CalendarApp/` and upload all build files
4. Print the final URL, e.g.:
   ```
   https://share.philips.com/sites/MarketingandTrainingEventsDemos/SiteAssets/CalendarApp/index.html
   ```

### Embedding on a SharePoint page

1. Navigate to the target page → **Edit**
2. Click **+** to add a web part → search **Embed**
3. Paste the app URL printed by the script
4. **Republish** the page

> **Re-deploying after changes:** just re-run the script — it overwrites existing files.

---

## 2 · Connecting the calendar to a SharePoint list

The calendar can pull live event dates from a SharePoint list on the same site.

### Azure AD app registration (one-time setup)

1. Open [portal.azure.com](https://portal.azure.com) → **Azure Active Directory → App registrations → New registration**
2. Name: `Marketing Demo Tools Calendar`
3. Supported account types: **Accounts in this organizational directory only**
4. Redirect URI → **Single-page application (SPA)**  
   - `http://localhost:5173` (dev)  
   - `https://share.philips.com/sites/MarketingandTrainingEventsDemos/SiteAssets/CalendarApp/index.html` (production)
5. After creation, copy:
   - **Application (client) ID**
   - **Directory (tenant) ID**
6. Go to **API permissions → Add permission → Microsoft Graph → Delegated**  
   Add: `Sites.Read.All`  
   Grant admin consent if required by your tenant policy.

### In the app

1. Open the calendar → click the **SharePoint** tab
2. The site URL is pre-filled: `https://share.philips.com/sites/MarketingandTrainingEventsDemos`
3. Enter the **List Name** (the SharePoint list that holds the events, e.g. `Events`)
4. Paste your **Client ID** and **Tenant ID**
5. Click **Save Configuration** then **Connect & Sign In** — a Microsoft login popup appears
6. After sign-in the calendar syncs automatically; a green banner shows the event count

Events from SharePoint appear on the calendar with a dashed border and a **SharePoint** badge in the detail modal. They are merged with the existing static and locally-added events.

### SharePoint list column mapping

The service tries common column names automatically (`EventDate`, `EndDate`, `Category`, etc.).
If your list uses different internal names, expand **Advanced: SharePoint column name mapping**
in the SharePoint tab and enter the correct names.

Typical list columns for a SharePoint calendar:

| App field | Common SP column name |
|-----------|----------------------|
| Start date/time | `EventDate` |
| End date/time | `EndDate` |
| Event type | `Category` |
| Audience | `Audience` |
| Owner | `Owner` |
| Notes | `Body` |
| Status | `Status` |

### Finding internal column names

In SharePoint: **List settings → (column name) → look at the URL** — the `Field=` parameter is the internal name.

---

## 3 · Local development

```powershell
npm install
npm run dev
```

The dev server runs on `http://localhost:5173`.  
Add `http://localhost:5173` as a redirect URI in your Azure AD app registration for auth to work locally.
