param(
  [Parameter(Mandatory = $true)]
  [string]$Version,
  [string]$Message = ""
)

$ErrorActionPreference = "Stop"

if ($Version -notmatch '^\d+\.\d+\.\d+$') {
  Write-Error "Format versi harus semver, contoh: 0.2.2"
  exit 1
}

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "[1/5] Mengubah versi ke $Version..." -ForegroundColor Cyan

# package.json
(Get-Content "package.json" -Raw) -replace '"version":\s*"[^"]+"', "`"version`": `"$Version`"" |
  Set-Content "package.json" -NoNewline

# src-tauri/tauri.conf.json
(Get-Content "src-tauri/tauri.conf.json" -Raw) -replace '"version":\s*"[^"]+"', "`"version`": `"$Version`"" |
  Set-Content "src-tauri/tauri.conf.json" -NoNewline

# src-tauri/Cargo.toml
(Get-Content "src-tauri/Cargo.toml" -Raw) -replace '(?m)^version = "[^"]+"', "version = `"$Version`"" |
  Set-Content "src-tauri/Cargo.toml" -NoNewline

# src/lib/updater.ts
(Get-Content "src/lib/updater.ts" -Raw) -replace 'FALLBACK_APP_VERSION = "[^"]+"', "FALLBACK_APP_VERSION = `"$Version`"" |
  Set-Content "src/lib/updater.ts" -NoNewline

Write-Host "[2/5] Menjalankan unit test..." -ForegroundColor Cyan
npm run test
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[3/5] Mengecek build frontend..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[4/5] Commit perubahan..." -ForegroundColor Cyan
$commitMsg = if ($Message.Trim()) { "release: v$Version ($Message)" } else { "release: v$Version" }
git add -A
git commit -m $commitMsg
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[5/5] Push main & tag v$Version ke GitHub..." -ForegroundColor Cyan
git tag -f "v$Version"
git push origin main
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
git push origin "v$Version"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Selesai! GitHub Actions sedang membuild Racik v$Version." -ForegroundColor Green
Write-Host "Pantau progres di: https://github.com/Boerhan06/racik/actions"
