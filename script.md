# Script Build & Rilis Racik

Panduan perintah terminal (PowerShell) untuk membuild dan merilis versi baru Racik sendiri tanpa memakan token sesi AI.

## 1. Rilis Versi Baru ke GitHub (Otomatis Auto-Update)

Jalankan satu perintah ini dari folder root `d:\Projek\2026\racik`. Script otomatis menaikkan versi di 4 file, menjalankan `npm run test` dan `npm run build`, lalu commit, tag, dan push ke GitHub agar GitHub Actions membuat `.exe`, `.msi`, `.sig`, dan `latest.json`.

```powershell
.\scripts\release.ps1 -Version 0.2.2 -Message "rapikan halaman login dan lowongan"
```

Setelah push selesai, pantau status build di terminal:

```powershell
gh run list -R Boerhan06/racik --limit 3
```

Atau buka langsung halaman Actions di browser:
https://github.com/Boerhan06/racik/actions

Begitu statusnya `completed / success`, aplikasi Racik pengguna otomatis menampilkan tombol **Update v0.2.2** di TitleBar dan sidebar.

---

## 2. Build Installer Lokal di Laptop (Opsional)

Gunakan ini kalau hanya ingin mengetes installer `.exe` dan `.msi` secara lokal tanpa rilis ke GitHub:

```powershell
$env:TAURI_SIGNING_PRIVATE_KEY = (Get-Content "$env:USERPROFILE\.tauri\racik.key" -Raw).Trim()
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ""
npm run tauri build
```

Hasil installer tersimpan di:
- `src-tauri\target\release\bundle\nsis\Racik_<versi>_x64-setup.exe`
- `src-tauri\target\release\bundle\msi\Racik_<versi>_x64_en-US.msi`

---

## 3. Cek Cepat Sebelum Rilis

```powershell
npm run test
npm run build
Push-Location src-tauri; cargo check; Pop-Location
```

## 4. Menjalankan Mode Pengembangan (Desktop Dev)

```powershell
npm run tauri dev
```
