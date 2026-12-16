<#
.SYNOPSIS
    Builds the Marketing Demo Tools calendar app and publishes it to SharePoint.

.DESCRIPTION
    1. Runs "npm run build" to produce the dist/ folder.
    2. Connects to the target SharePoint site using PnP PowerShell (interactive login).
    3. Creates a "CalendarApp" folder inside Site Assets if it does not exist.
    4. Uploads every file from dist/ (preserving sub-folders).
    5. Outputs the final URL you can embed in a SharePoint page.

.NOTES
    Prerequisites
    -------------
    * Node.js >= 18 and npm in PATH
    * PnP.PowerShell module:
        Install-Module PnP.PowerShell -Scope CurrentUser -Force

    Run this script from the repo root, or pass -RepoRoot to point it elsewhere.

.PARAMETER ClientId
    Azure AD Application (client) ID used to authenticate.
    This is the same App Registration you use for the calendar's SharePoint
    data connection. The app needs the Sites.ReadWrite.All delegated permission
    (in addition to Sites.Read.All) so it can upload files.

.PARAMETER SiteUrl
    SharePoint site to publish to.
    Default: https://share.philips.com/sites/MarketingandTrainingEventsDemos

.PARAMETER LibraryName
    Document library that will host the app files.
    Default: SiteAssets

.PARAMETER AppFolder
    Sub-folder inside the library.
    Default: CalendarApp

.PARAMETER RepoRoot
    Path to the repository root (where package.json lives).
    Default: the folder containing this script's parent.

.EXAMPLE
    .\deploy\deploy-to-sharepoint.ps1 -ClientId "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"

.EXAMPLE
    .\deploy\deploy-to-sharepoint.ps1 `
        -ClientId "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" `
        -SiteUrl "https://share.philips.com/sites/MarketingandTrainingEventsDemos" `
        -AppFolder "DemoCalendar"
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [string]$ClientId,
    [string]$SiteUrl     = 'https://share.philips.com/sites/MarketingandTrainingEventsDemos',
    [string]$LibraryName = 'SiteAssets',
    [string]$AppFolder   = 'CalendarApp',
    [string]$RepoRoot    = (Split-Path $PSScriptRoot -Parent)
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# ---- 0. Require PowerShell 7+ (PnP.PowerShell 3.x needs it) ----------------

if ($PSVersionTable.PSVersion.Major -lt 7) {
    $pwshCmd = Get-Command pwsh -ErrorAction SilentlyContinue
    if ($pwshCmd) {
        $pwsh = $pwshCmd.Source
    } else {
        Write-Host ""
        Write-Host "[ 0/5 ] PowerShell 7 not found. Installing via winget..." -ForegroundColor Yellow
        winget install --id Microsoft.PowerShell --source winget --accept-package-agreements --accept-source-agreements
        $pwshCmd = Get-Command pwsh -ErrorAction SilentlyContinue
        if ($pwshCmd) {
            $pwsh = $pwshCmd.Source
        } else {
            $pwsh = "$env:ProgramFiles\PowerShell\7\pwsh.exe"
        }
    }
    Write-Host "[ 0/5 ] Re-launching under PowerShell 7..." -ForegroundColor Cyan
    $extraArgs = @('-ClientId', $ClientId)
    if ($PSBoundParameters.ContainsKey('SiteUrl'))     { $extraArgs += '-SiteUrl';     $extraArgs += $SiteUrl }
    if ($PSBoundParameters.ContainsKey('LibraryName')) { $extraArgs += '-LibraryName'; $extraArgs += $LibraryName }
    if ($PSBoundParameters.ContainsKey('AppFolder'))   { $extraArgs += '-AppFolder';   $extraArgs += $AppFolder }
    if ($PSBoundParameters.ContainsKey('RepoRoot'))    { $extraArgs += '-RepoRoot';    $extraArgs += $RepoRoot }
    & $pwsh -ExecutionPolicy Bypass -File $PSCommandPath @extraArgs
    exit $LASTEXITCODE
}

# ---- 1. Build ----------------------------------------------------------------

Write-Host ""
Write-Host "[ 1/5 ] Building app..." -ForegroundColor Cyan
Push-Location $RepoRoot
try {
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "npm build failed (exit $LASTEXITCODE)" }
} finally {
    Pop-Location
}

$DistPath = Join-Path $RepoRoot 'dist'
if (-not (Test-Path $DistPath)) {
    throw "dist/ folder not found after build. Expected: $DistPath"
}
Write-Host "    Build complete -> $DistPath" -ForegroundColor Green

# ---- 2. Connect to SharePoint ------------------------------------------------

Write-Host ""
Write-Host "[ 2/5 ] Connecting to SharePoint..." -ForegroundColor Cyan
Write-Host "    Site: $SiteUrl"

# Check PnP.PowerShell is installed
if (-not (Get-Module -ListAvailable -Name 'PnP.PowerShell')) {
    Write-Host ""
    Write-Host "    PnP.PowerShell not found. Installing..." -ForegroundColor Yellow
    Install-Module PnP.PowerShell -Scope CurrentUser -Force -AllowClobber
}

Import-Module PnP.PowerShell -Force
Connect-PnPOnline -Url $SiteUrl -Interactive -ClientId $ClientId
Write-Host "    Connected." -ForegroundColor Green

# ---- 3. Ensure target folder exists -----------------------------------------

Write-Host ""
Write-Host "[ 3/5 ] Ensuring folder '$LibraryName/$AppFolder' exists..." -ForegroundColor Cyan

$FolderUrl = "$LibraryName/$AppFolder"
try {
    $null = Get-PnPFolder -Url $FolderUrl
    Write-Host "    Folder already exists."
} catch {
    Write-Host "    Creating folder..."
    Add-PnPFolder -Name $AppFolder -Folder $LibraryName | Out-Null
    Write-Host "    Created."
}

# ---- 4. Upload files ---------------------------------------------------------

Write-Host ""
Write-Host "[ 4/5 ] Uploading files from dist/..." -ForegroundColor Cyan

$Files = Get-ChildItem -Path $DistPath -Recurse -File
$Total = $Files.Count
$i     = 0

foreach ($File in $Files) {
    $i++
    # Relative path from dist/ root (e.g. "assets\index-abc.js")
    $Relative  = $File.FullName.Substring($DistPath.Length).TrimStart('\').TrimStart('/')
    # SharePoint-style path uses forward slashes
    $RelFwd    = $Relative -replace '\\', '/'
    $TargetDir = $FolderUrl

    # For files in sub-folders, create the sub-folder in SharePoint first
    if ($RelFwd -match '/') {
        $SubPath   = $RelFwd.Substring(0, $RelFwd.LastIndexOf('/'))
        $TargetDir = "$FolderUrl/$SubPath"

        try {
            $null = Get-PnPFolder -Url $TargetDir
        } catch {
            # Create each segment of the path
            $Segments    = $SubPath -split '/'
            $CurrentPath = $FolderUrl
            foreach ($Seg in $Segments) {
                $NextPath = "$CurrentPath/$Seg"
                try {
                    $null = Get-PnPFolder -Url $NextPath
                } catch {
                    Add-PnPFolder -Name $Seg -Folder $CurrentPath | Out-Null
                }
                $CurrentPath = $NextPath
            }
            $TargetDir = $CurrentPath
        }
    }

    $Pct = [int](($i / $Total) * 100)
    Write-Progress -Activity "Uploading" -Status "$i / $Total  $RelFwd" -PercentComplete $Pct
    Add-PnPFile -Path $File.FullName -Folder $TargetDir -Values @{} | Out-Null
}

Write-Progress -Activity "Uploading" -Completed

# ---- 5. Output the URL -------------------------------------------------------

Write-Host ""
Write-Host "[ 5/5 ] Done!" -ForegroundColor Green

$SiteUrlTrimmed = $SiteUrl.TrimEnd('/')
$AppUrl = "$SiteUrlTrimmed/$FolderUrl/index.html"

Write-Host ""
Write-Host "    App URL:" -ForegroundColor White
Write-Host "    $AppUrl" -ForegroundColor Cyan
Write-Host ""
Write-Host "    To embed in a SharePoint page:" -ForegroundColor White
Write-Host "    1. Edit the target page"
Write-Host "    2. Add an 'Embed' web part"
Write-Host "    3. Paste this URL: $AppUrl"
Write-Host ""

Disconnect-PnPOnline
