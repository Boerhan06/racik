# Panduan Setup Google Auth (Supabase) & Auto-Update Rilis Racik

## 1. Setup Login Google & Database Cloud (Supabase)

1. Buat proyek gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** → salin & jalankan seluruh isi file `supabase/schema.sql`.
   - Ini membuat 4 tabel (`master_profiles`, `answer_templates`, `job_applications`, `vault_items`) lengkap dengan **Row Level Security (RLS)** agar data tiap akun Google terisolasi penuh.
3. Aktifkan **Google Provider**:
   - Buka **Authentication → Providers → Google** → aktifkan dan isi Google OAuth Client ID & Client Secret dari Google Cloud Console.
   - Buka **Authentication → URL Configuration → Redirect URLs** lalu tambahkan:
     - `http://127.0.0.1:43821/auth/callback` *(untuk aplikasi desktop Tauri `.exe`)*
     - `http://localhost:1420` *(untuk mode browser `npm run dev`)*
4. Salin `.env.example` menjadi `.env` di root repo, lalu isi:
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
5. Untuk build rilis GitHub Actions, tambahkan juga `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di **GitHub Repo → Settings → Secrets and variables → Actions** dan teruskan ke step build di `.github/workflows/release.yml`.

---

## 2. Setup Auto-Update & Cara Rilis Versi Baru

1. **Sekali saja — Generate Signing Key:**
   ```bash
   npx tauri signer generate -w "$HOME/.tauri/racik.key"
   ```
   - Salin isi **public key** (`racik.key.pub`) ke `src-tauri/tauri.conf.json` menggantikan `"REPLACE_WITH_TAURI_SIGNER_PUBKEY"`.
   - Salin isi **private key** (`racik.key`) ke GitHub Repository Secret bernama `TAURI_SIGNING_PRIVATE_KEY` (dan password-nya ke `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`).
2. **Setiap kali mau rilis versi baru (misal `0.2.0`):**
   - Ubah versi dari `0.1.0` → `0.2.0` di 3 file:
     - `package.json`
     - `src-tauri/tauri.conf.json`
     - `src-tauri/Cargo.toml`
   - Commit, buat tag, dan push:
     ```bash
     git add .
     git commit -m "chore(release): v0.2.0"
     git tag v0.2.0
     git push origin main --tags
     ```
3. GitHub Actions (`.github/workflows/release.yml`) otomatis membuat build `.exe`/`.msi` + file `latest.json` di **GitHub Releases**.
4. Saat pengguna membuka Racik versi lama, aplikasi otomatis mendeteksi rilis baru dan memunculkan tombol **`Update v0.2.0`** di TitleBar/Sidebar untuk unduh & restart 1-klik.
