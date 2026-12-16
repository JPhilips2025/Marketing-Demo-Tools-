<#
.SYNOPSIS
    Builds the app and pushes dist/ to the gh-pages branch for GitHub Pages hosting.
    No extra npm packages required - uses plain git.
#>

$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path $PSScriptRoot -Parent
$DistPath = Join-Path $RepoRoot 'dist'
$TempDir  = Join-Path $env:TEMP 'mdt-gh-pages-deploy'
$Remote   = 'https://github.com/JPhilips2025/Marketing-Demo-Tools-.git'

# ---- 1. Build ----------------------------------------------------------------
Write-Host ""
Write-Host "[1/3] Building app..." -ForegroundColor Cyan
Push-Location $RepoRoot
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
Pop-Location
Write-Host "    Build complete." -ForegroundColor Green

# ---- 2. Push dist/ to gh-pages branch ---------------------------------------
Write-Host ""
Write-Host "[2/3] Pushing dist/ to gh-pages branch..." -ForegroundColor Cyan

if (Test-Path $TempDir) { Remove-Item $TempDir -Recurse -Force }
New-Item -ItemType Directory -Path $TempDir | Out-Null
Copy-Item -Path "$DistPath\*" -Destination $TempDir -Recurse

Push-Location $TempDir
git init
git checkout -b gh-pages
git add .
git commit -m "Deploy $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
git remote add origin $Remote
git push --force origin gh-pages
Pop-Location

Remove-Item $TempDir -Recurse -Force
Write-Host "    Pushed." -ForegroundColor Green

# ---- 3. Point GitHub Pages at the gh-pages branch ---------------------------
Write-Host ""
Write-Host "[3/3] Switching GitHub Pages source to gh-pages branch..." -ForegroundColor Cyan

$json = '{"source":{"branch":"gh-pages","path":"/"}}'
$json | gh api repos/JPhilips2025/Marketing-Demo-Tools-/pages --method PUT --input - 2>&1 | Out-Null

Write-Host "    Done." -ForegroundColor Green
Write-Host ""
Write-Host "Live URL (ready in ~60 seconds):" -ForegroundColor White
Write-Host "https://jphilips2025.github.io/Marketing-Demo-Tools-/" -ForegroundColor Cyan
Write-Host ""
