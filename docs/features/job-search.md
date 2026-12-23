# Arsitektur & Logika Pencarian Lowongan (Racik)

Dokumen ini menjelaskan alur lengkap fitur **Lowongan** (`JobsView.tsx` -> `job-search.ts` -> `src-tauri/src/jobs.rs`), termasuk cara kerja agregasi paralel 13 portal, filter kata kunci, normalisasi waktu posting, dan pagination.

---

## 1. Bagan Alur Utama (End-to-End)

```mermaid
flowchart TD
    U["Pengguna input Keyword, Lokasi, Filter Tipe/Portal, & klik Cari"] --> UI["JobsView.tsx (Frontend)"]
    UI --> RT{"Runtime Tauri Desktop?"}

    RT -- "Ya (.exe / Tauri)" --> IPC["invoke('search_jobs', { query, location, jobType, portals, page })"]
    RT -- "Tidak (Browser Dev)" --> WEB["Fallback Browser: Remotive, Himalayas, Jobicy, RemoteOK"]

    IPC --> EXP["Ekspansi Query API (expand_search_query_for_api)"]
    EXP --> ROUTE{"Filter Tipe / Portal Aktif"}

    ROUTE --> G1["LinkedIn (f_TPR=r604800 + sortBy=DD, 2 batch x 10 item)"]
    ROUTE --> G2["Portal ID: JobStreet, Kalibrr, Dealls"]
    ROUTE --> G3["Remote Global: Himalayas, Arbeitnow, Working Nomads, Remotive, Jobicy, RemoteOK"]
    ROUTE --> G4["Beasiswa & Magang: Beasiswa.id, OpportunitiesForYouth, YouthOp"]

    G1 & G2 & G3 & G4 --> PAR["Semua scraper aktif berjalan paralel via tauri::async_runtime::spawn"]
    PAR --> FILT["Filter ketat per portal (matches_query, region filter, filter magang/beasiswa)"]
    FILT --> TS["Normalisasi timestamp (parse_relative_ts / parse_iso_ts / unix epoch)"]
    TS --> DEDUP["Deduplikasi berdasarkan URL unik (HashSet)"]
    DEDUP --> SORT_BE["Urutkan awal: posted_ts terbaru di atas"]
    SORT_BE --> RESP["Kirim JobSearchResponse { jobs, warnings, hasMore } ke UI"]

    WEB --> RESP
    RESP --> SORT_FE["sortJobListings() sesuai dropdown Urutkan di UI"]
    SORT_FE --> PAGE["Pagination lokal 30 kartu/halaman + tombol + Muat Lebih Banyak (page + 1)"]
```

---

## 2. Bagan Logika Penentuan Waktu & Urutan Terbaru

```mermaid
flowchart LR
    RAW["Data Tanggal Mentah dari Portal"] --> T1{"Teks relatif? (mis. 13 jam yang lalu)"}
    T1 -- "Ya (LinkedIn)" --> REL["parse_relative_ts(): now - N detik/menit/jam/hari/minggu"]
    T1 -- "Tidak" --> T2{"Unix Epoch angka?"}
    T2 -- "Ya (RemoteOK, Himalayas, Arbeitnow)" --> EPOCH["Ambil epoch, clamp <= now_ts(), format YYYY-MM-DD"]
    T2 -- "Tidak" --> T3{"Format ISO YYYY-MM-DD[THH:MM:SS]?"}
    T3 -- "Ya (JobStreet, Kalibrr, Dealls, dll.)" --> ISO["parse_iso_ts(): days_from_civil() akurat + jam:menit:detik, clamp <= now_ts()"]
    T3 -- "Tidak / Kosong" --> ZERO["posted_ts = 0 (ditaruh di paling bawah agar tidak menyalip lowongan bertanggal asli)"]

    REL & EPOCH & ISO & ZERO --> FINAL["Sorting descending berdasarkan posted_ts"]
```

---

## 3. Daftar 13 Portal & Aturan Scraping

| No | Portal | Kategori | Batas per Page | Pengurutan / Filter API | Cara Ambil Tanggal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **LinkedIn** | Global & ID | 2 batch x 10 (20/page) | `f_TPR=r604800` (7 hari) + `sortBy=DD`, fallback `r2592000` (30 hari) | `parse_relative_ts()` dari teks, fallback `datetime` |
| 2 | **JobStreet** | Portal ID | 32/page | `sortmode=ListedDate` + filter magang `worktype=244` | ISO `listingDate` |
| 3 | **Kalibrr** | Portal ID | 30/page | `country=Indonesia` + offset pagination | ISO `activation_date` |
| 4 | **Dealls** | Portal ID | 30/page | `sortParam=createdAt&sortBy=desc` + filter `internship` | ISO `updatedAt` / `createdAt` |
| 5 | **Himalayas** | Remote Global | 50/page | Offset pagination + filter kata kunci & region | Unix `pubDate` -> `YYYY-MM-DD` |
| 6 | **Arbeitnow** | Remote / Tech | 35/page | Page pagination + deteksi *intern / working student* | Unix `created_at` -> `YYYY-MM-DD` |
| 7 | **Working Nomads** | Remote Global | 35 (page 1) | Filter kata kunci & region | ISO `pub_date` |
| 8 | **Remotive** | Remote Global | 50 (page 1) | Query `search` + filter kata kunci & region | ISO `publication_date` |
| 9 | **Jobicy** | Remote Global | 50 (page 1) | Query `tag` + filter kata kunci ketat | ISO `pubDate` |
| 10 | **RemoteOK** | Remote Global | 40 (page 1) | Filter kata kunci & region | Unix `epoch` |
| 11 | **Beasiswa.id** | Beasiswa | 25/page | WP REST API (`per_page=25`) | ISO `date_gmt` |
| 12 | **OpportunitiesForYouth** | Beasiswa & Magang | 25/page | WP REST API (`per_page=25`) | ISO `date_gmt` |
| 13 | **YouthOp** | Beasiswa & Magang | 25/page | WP REST API + saring arsip tahun `2018..2024` | `date_gmt` (jika kosong -> `0`, tampilkan deadline) |

---

## 4. Aturan Filter & Pencocokan Kata Kunci

1. **Ekspansi Kata Kunci (`expand_query_terms`):**
   - `ai` diperluas ke `artificial, intelligence, machine, learning, llm, nlp, ml, vision, pytorch, tensorflow`.
   - `meka / mekatronika` diperluas ke `mechatronics, robotics, embedded, iot, automation, plc, firmware, hardware, electrical`.
   - `data` diperluas ke `analytics, analyst, scientist, sql, etl, bigquery, tableau`.
2. **Pencocokan Batas Kata (`matches_query`):**
   - Kata pendek (`<= 3` huruf seperti `ai`, `ml`, `it`, `qa`) wajib cocok **kata utuh** supaya `ai` tidak ikut mencocokkan kata `maintain` atau `email`.
   - Kata `>= 4` huruf memakai pencocokan awalan (*prefix*), misalnya `meka` cocok dengan `mekatronika`.
3. **Filter Region (`is_restricted_region`):**
   - Jika lokasi target bukan `US` / `Global` (misalnya `Indonesia`), lowongan remote yang tertulis `US only`, `UK only`, `EU only`, `Canada only`, `LATAM`, atau `EMEA` otomatis dibuang.
4. **Mode Pagination & Muat Lebih Banyak:**
   - Di frontend (`JobsView.tsx`), hasil ditampilkan 30 kartu per halaman (`JOBS_PER_PAGE = 30`).
   - Tombol **+ Muat Lebih Banyak** (atau **Berikutnya** di halaman terakhir) memanggil `search_jobs` dengan `page + 1`, lalu menggabungkan hasil baru (deduplikasi URL) dan langsung mengurutkan ulang seluruh daftar sesuai mode `Urutkan` aktif (bawaan: **Terbaru (Semua Portal)**).
