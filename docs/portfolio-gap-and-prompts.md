# Peta Gap Portofolio & 5 Blueprint Dummy Project (Lengkap dengan Prompt Siap Pakai)

Dokumen ini memetakan **skill yang paling sering dicari** di 30 lowongan & magang target (`Enseval/Kalbe`, `Triputra`, `ALVA`, `Schneider Electric`, `Thales`, `GoTo Financial`, `Tencent Cloud`, `BCA Digital`, `Sinar Mas`, `Astra`, `Traveloka`, `Tiket.com`, `Kredivo`, `IYKRA`, `Live Play Mobile`) tetapi belum ada bukti proyeknya di Master Profile kamu saat ini.

> **Prinsip Wajib Racik (Anti-Halusinasi):** Jangan pernah menulis angka atau skill fiktif di CV. Setiap proyek di bawah dirancang agar menghasilkan **benchmark nyata yang terukur** (latensi ms, throughput RPS, Recall/PR-AUC, test coverage, Docker image size) supaya bisa langsung masuk ke Master Profile secara jujur.

---

## Ringkasan Gap dari 30 Lowongan Target

| Gap Utama | Perusahaan Target yang Membutuhkan | Proyek Penutup Gap |
| :--- | :--- | :--- |
| **1. Production RAG, Vector DB & Eval LLM** | Tencent Cloud, Thales, IYKRA, Neuram.ai, NTT DATA, Live Play Mobile | **Proyek 1: DocuGuard RAG** (Hybrid Search + Qdrant/pgvector + RAGAS/Faithfulness Eval) |
| **2. Backend Go/TypeScript + Docker + Redis + Postgres** | Kredivo, Traveloka, Tiket.com, Astra, Enseval, Triputra | **Proyek 2: PayFlow Ledger API** (Go/Fiber atau NestJS + PostgreSQL + Redis + Docker + Load Test) |
| **3. Fraud / KYC Risk Scoring + SQL Analytics Pipeline** | GoTo Financial (KYC), BCA Digital, Sinar Mas, Garudafood | **Proyek 3: RiskLens KYC & Cohort Pipeline** (DuckDB/PostgreSQL + dbt + XGBoost/LightGBM + SHAP + PR-AUC) |
| **4. Industrial IoT Telemetry (MQTT/Modbus) + HIL Validation** | ALVA (EV), Schneider Electric, Kalbe OT / Manufacturing | **Proyek 4: VoltTwin EV & Plant Telemetry** (MQTT + TimescaleDB/Influx + FastAPI + HIL Test Harness) |
| **5. Enterprise HRIS / RBAC + CI/CD + Security Audit** | Triputra HRIS, Sampoerna, Dans Multi Pro, ASTRNT | **Proyek 5: GateKeep Enterprise RBAC Portal** (Next.js + Postgres RLS + Audit Log + OWASP/Playwright CI) |

---

## Proyek 1: DocuGuard RAG (Production Hybrid RAG + Eval Suite + Docker)

- **Menutup gap untuk:** Tencent Cloud (*AI Native Solution Architecture*), Thales (*AI Engineer*), IYKRA, NTT DATA, Neuram.ai, Live Play Mobile.
- **Tech Stack:** Python 3.12, FastAPI, PostgreSQL (`pgvector`) atau Qdrant, BM25 (`rank_bm25`) + Dense Embedding Hybrid Search, Cross-Encoder Reranker, Docker Compose, GitHub Actions CI, `pytest`.
- **Metrik nyata yang harus diukur:** Recall@5 (BM25 vs Dense vs Hybrid + Rerank), Faithfulness / Citation accuracy pada 50 pertanyaan uji, p95 latency (ms) di CPU, jumlah unit/integration tests.

### Prompt Lengkap (Siap Copy-Paste ke AI Coding Agent)

```text
Buatkan proyek portofolio production-grade bernama "DocuGuard RAG" di folder proyek baru.

TUJUAN:
Sistem Retrieval-Augmented Generation (RAG) hybrid yang dapat diaudit untuk dokumen SOP / kebijakan perusahaan (Bahasa Indonesia & Inggris) dengan fokus pada reproduksibilitas, zero-hallucination citation, dan benchmark kuantitatif.

ARSITEKTUR & TECH STACK:
- Backend: Python 3.12, FastAPI, Pydantic v2, Uvicorn
- Retrieval Hybrid: BM25 (rank_bm25) + Dense Embeddings (sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 atau bge-small) disimpan di PostgreSQL + pgvector (disediakan via docker-compose.yml)
- Reranker: Reciprocal Rank Fusion (RRF) + opsional Cross-Encoder reranker
- Guardrails & Citation: setiap jawaban wajib menyertakan [doc_id#chunk_id]; jika skor relevansi di bawah threshold, sistem wajib menjawab "Tidak ditemukan bukti pada dokumen" (refusal rate terukur)
- Frontend ringan: Next.js atau Streamlit dashboard untuk upload PDF/MD, chat dengan highlight kutipan sumber, dan tab Benchmark Eval
- Infra & Quality: Dockerfile, docker-compose.yml (app + postgres pgvector), GitHub Actions CI (ruff + pytest)

DELIVERABLES WAJIB:
1. Folder struktur rapi: `src/ingest.py`, `src/retriever.py`, `src/eval.py`, `src/api.py`, `tests/`, `eval_dataset.jsonl` (minimal 30 pasang pertanyaan-jawaban berbasis 5 dokumen SOP contoh yang ikut disertakan di repo).
2. Script evaluasi reproducible `python -m src.eval` yang membandingkan 3 mode:
   - BM25 only
   - Dense vector only
   - Hybrid (BM25 + Dense RRF)
   dan mencetak tabel Markdown berisi: Recall@3, Recall@5, MRR, p50/p95 retrieval latency (ms), dan Abstention/Refusal Accuracy pada 10 pertanyaan jebakan (out-of-domain).
3. Minimal 15 unit & API integration tests (pytest) yang semuanya lulus 100%.
4. README.md profesional berbahasa Inggris berisi diagram arsitektur Mermaid, tabel hasil benchmark NYATA dari hasil run `src.eval` (dilarang mengarang angka), cara menjalankan dengan `docker compose up`, dan dokumentasi endpoint OpenAPI.

Jalankan seluruh test dan script eval setelah selesai, lalu masukkan angka asli hasil run ke README.md.
```

---

## Proyek 2: PayFlow Ledger API (High-Reliability Backend Go + PostgreSQL + Redis + Docker)

- **Menutup gap untuk:** Kredivo (*Backend Engineer Golang*), Traveloka (*Flight TDM / Customer Care*), Tiket.com, Astra GSI, Enseval/Kalbe.
- **Tech Stack:** Go 1.23 (Gin atau Fiber), PostgreSQL (`pgx` + migrasi SQL), Redis (idempotency key + rate limiter), Docker Compose, OpenTelemetry/Prometheus metrics, k6 / Go benchmark load test.
- **Metrik nyata yang harus diukur:** Throughput (req/s), p95/p99 latency (ms) di bawah 100 concurrent users, 0 double-spend pada 500 concurrent transfer requests (idempotency test), test coverage (%).

### Prompt Lengkap (Siap Copy-Paste ke AI Coding Agent)

```text
Buatkan proyek backend microservice production-grade bernama "PayFlow Ledger API" menggunakan Go (Golang) untuk portofolio Backend Software Engineer.

TUJUAN:
Layanan double-entry wallet & transfer ledger yang tahan race condition, mendukung idempotency key (anti double-charge), rate limiting, dan dapat diuji bebannya secara lokal.

ARSITEKTUR & TECH STACK:
- Bahasa & Framework: Go 1.23+, Gin (atau Chi), pgx/v5
- Database: PostgreSQL 16 (double-entry ledger tables: accounts, ledger_entries, transfers dengan SERIALIZABLE / SELECT FOR UPDATE lock ordering anti-deadlock)
- Cache & Guard: Redis 7 untuk Idempotency-Key caching (TTL 24 jam) dan sliding-window rate limiter per user
- Observability: structured JSON logging (`slog`), endpoint `/healthz` dan `/metrics` (Prometheus format)
- Infra: multi-stage Dockerfile (<25 MB image), `docker-compose.yml` (api + postgres + redis), GitHub Actions CI (`go test -race ./...`)

DELIVERABLES WAJIB:
1. Clean architecture: `cmd/api`, `internal/domain`, `internal/repository`, `internal/service`, `internal/handler`, `migrations/`.
2. Endpoint REST lengkap:
   - `POST /v1/accounts`
   - `GET /v1/accounts/:id/balance`
   - `POST /v1/transfers` (wajib header `Idempotency-Key`)
   - `GET /v1/transfers/:id`
3. Concurrency & Race Test (`go test -race ./...`):
   - Simulasi 100 goroutine mengirim transfer bersamaan dengan saldo terbatas -> pastikan saldo akhir selalu konsisten (invariant sum = 0) dan tidak pernah negatif.
   - Simulasi 50 request duplikat dengan `Idempotency-Key` sama -> pastikan hanya 1 transaksi tercatat.
4. Script load test (`scripts/bench.go` atau `k6/load.js`) yang mengukur throughput (RPS), p50/p95/p99 latency, dan error rate.
5. README.md berbahasa Inggris dengan diagram arsitektur, hasil nyata `go test -race`, ukuran image Docker, dan hasil benchmark RPS/latency aktual.

Jalankan `go test -race ./...` dan script benchmark, lalu tulis angka hasil nyata ke README.md.
```

---

## Proyek 3: RiskLens KYC & Cohort Analytics (SQL Warehouse + dbt + Fraud ML + SHAP)

- **Menutup gap untuk:** GoTo Financial (*Data Scientist Intern - KYC*), BCA Digital (*Performance & Data Management*), Sinar Mas (*Data Migration*), Garudafood (*IT Data Scientist*), Bumi Amartha.
- **Tech Stack:** Python 3.12, DuckDB / PostgreSQL, SQL (CTEs, Window Functions, Cohort/Retention), Polars/Pandas, LightGBM + XGBoost, SHAP explainability, Streamlit BI Dashboard, `pytest`.
- **Metrik nyata yang harus diukur:** PR-AUC & Recall@1% FPR (penting untuk imbalanced fraud/KYC!), perbandingan baseline vs tuned model dengan Stratified/Time-based split, waktu eksekusi query SQL pada >=100.000 baris transaksi.

### Prompt Lengkap (Siap Copy-Paste ke AI Coding Agent)

```text
Buatkan proyek Data Science & Analytics end-to-end bernama "RiskLens KYC & Cohort Analytics" untuk portofolio Data Scientist / Data Analyst di fintech & perbankan digital.

TUJUAN:
Pipeline deteksi anomali transaksi / verifikasi risiko KYC (imbalanced classification) sekaligus analitik retensi & migrasi data SQL yang reproducible.

ARSITEKTUR & TECH STACK:
- Data Layer & SQL: DuckDB (atau PostgreSQL) dengan skema star-schema (users_kyc, transactions, device_events) berisi generator dataset sintetis realistis (>=100.000 transaksi, rasio fraud ~1.5% dengan pola velocity, device-sharing, dan night-spike) + file SQL analitik (Window Functions, 7-day rolling velocity, monthly cohort retention, data quality reconciliation checks)
- Modeling: Python 3.12, Polars, Scikit-learn, XGBoost, LightGBM, Optuna/threshold tuning, SHAP feature attribution
- Validasi ketat: Time-based split (train bulan 1-4, val bulan 5, test bulan 6) agar 0% data leakage; fokus metrik PR-AUC, ROC-AUC, Recall @ 1% FPR, dan estimasi cost-savings matriks
- Dashboard BI: Streamlit multi-halaman (1. Executive Funnel & Cohort Retention, 2. KYC Risk Queue & SHAP Explanation per akun, 3. Data Quality & Migration Audit)
- Quality: minimal 15 pytest (validasi skema SQL, zero data leakage check, model inference sanity check)

DELIVERABLES WAJIB:
1. `sql/01_schema.sql`, `sql/02_features_window.sql`, `sql/03_cohort_retention.sql`, `sql/04_data_quality_audit.sql`
2. `src/generate_data.py`, `src/train_benchmark.py`, `src/app.py`, `tests/`
3. Benchmark nyata di terminal membandingkan Logistic Regression vs Random Forest vs XGBoost vs LightGBM pada locked test set.
4. README.md berbahasa Inggris dengan tabel perbandingan model (PR-AUC, Recall@1%FPR, inference ms), contoh query SQL window function, screenshot/deskripsi dashboard, dan hasil audit kualitas data nyata.

Jalankan seluruh pipeline (`generate_data` -> `train_benchmark` -> `pytest`) dan masukkan angka aktual ke README.md.
```

---

## Proyek 4: VoltTwin EV & Industrial Telemetry (MQTT + HIL Test Harness + Anomaly Dashboard)

- **Menutup gap untuk:** ALVA (*Test & Validation Mechatronic Engineer Intern*), Schneider Electric (*Automation Design Engineer*), Kalbe (*Operational Technology / Manufacturing Development*).
- **Tech Stack:** Python 3.12, Mosquitto MQTT (via Docker Compose), FastAPI + WebSocket, SQLite/TimescaleDB, Next.js/React live telemetry chart, Hardware-in-the-Loop (HIL) automated test runner (`pytest` + virtual EV BMS/motor simulator).
- **Metrik nyata yang harus diukur:** Frekuensi telemetri (Hz), jumlah fault scenario yang lulus validasi otomatis (mis. over-temperature, cell voltage imbalance, CAN/MQTT packet drop), deteksi anomali latency (ms).

### Prompt Lengkap (Siap Copy-Paste ke AI Coding Agent)

```text
Buatkan proyek Mechatronics, Industrial IoT, & Test Validation bernama "VoltTwin EV Telemetry & HIL Validator" untuk portofolio Mechatronics / Automation / OT Engineer.

TUJUAN:
Simulator telemetri Battery Management System (BMS) & motor EV (atau mesin pabrik) berbasis MQTT lengkap dengan Automated Validation Test Harness (Hardware-in-the-Loop / Software-in-the-Loop) dan dashboard monitoring real-time.

ARSITEKTUR & TECH STACK:
- Virtual Device / Firmware Simulator: Python (atau C++ opsional) yang mempublikasikan frame telemetri 20Hz ke broker MQTT (voltage per cell, pack current, motor RPM, IGBT/battery temperature, vibration RMS, fault flags) + mendukung fault injection (thermal runaway, overcurrent, sensor disconnect, packet loss)
- Broker & Storage: Eclipse Mosquitto MQTT + TimescaleDB/SQLite (via `docker-compose.yml`)
- Backend & Rule/ML Diagnostics: FastAPI subscriber + WebSocket broadcaster + detektor anomali berbasis ambang ISO/BMS & z-score/IsolationForest
- Automated Validation Harness (`tests/test_hil_validation.py`): minimal 12 skenario uji otomatis yang menyuntikkan fault ke simulator dan memverifikasi waktu respons alarm (<200 ms), akurasi klasifikasi fault, dan recovery state, lalu mengekspor laporan JSON/HTML Test Validation Report
- Dashboard: Next.js + TypeScript (atau Streamlit) untuk grafik live telemetry, tombol Fault Injection, dan riwayat alarm

DELIVERABLES WAJIB:
1. `simulator/`, `backend/`, `frontend/`, `tests/test_hil_validation.py`, `docker-compose.yml`.
2. Script benchmark validasi yang mengukur throughput pesan/detik, p95 alarm latency (ms), dan pass rate dari seluruh skenario uji fault.
3. README.md berbahasa Inggris berisi diagram alur arsitektur (Mermaid), tabel skenario Test & Validation (Pass/Fail + latency nyata), dan instruksi `docker compose up`.

Jalankan seluruh suite validasi dan tulis hasil metrik aktual ke README.md.
```

---

## Proyek 5: GateKeep Enterprise Portal (Next.js + Postgres RBAC/RLS + Security CI)

- **Menutup gap untuk:** Triputra (*HRIS Developer*), Sampoerna (*IT Software Dev*), Dans Multi Pro (*IT Security Intern*), ASTRNT, Visible One.
- **Tech Stack:** Next.js 15 (App Router, TypeScript), PostgreSQL / Supabase (RBAC + Row Level Security + immutable Audit Logs), Zod validation, Playwright E2E tests, OWASP security headers & rate limiting, GitHub Actions CI.
- **Metrik nyata yang harus diukur:** Jumlah role RBAC & RLS policy test yang lulus (termasuk negative security test: user biasa gagal akses data admin/divisi lain -> HTTP 403), jumlah Playwright E2E + Vitest tests, Lighthouse Performance/Accessibility score (hanya jika diukur nyata).

### Prompt Lengkap (Siap Copy-Paste ke AI Coding Agent)

```text
Buatkan proyek web enterprise bernama "GateKeep HRIS & Approval Portal" menggunakan Next.js 15 + TypeScript + PostgreSQL untuk portofolio Full-Stack & Security-Aware Software Engineer.

TUJUAN:
Aplikasi internal manajemen cuti, aset, dan approval lintas divisi dengan Role-Based Access Control (Employee, Manager, HR Admin), Row Level Security (RLS), Audit Trail immutable, dan automated security/E2E testing.

ARSITEKTUR & TECH STACK:
- Frontend & API: Next.js 15 App Router, React 19, TypeScript strict, Tailwind CSS, Zod schema validation
- Database: PostgreSQL 16 (via `docker-compose.yml`) dengan migrasi SQL, indeks teroptimasi, dan tabel `audit_logs` append-only (mencatat actor, action, diff JSON, timestamp, IP)
- Keamanan: HTTP-only signed session cookie, CSRF protection, security headers (CSP, X-Frame-Options, Referrer-Policy), parameterized queries (anti SQLi), dan rate limiting pada endpoint login/mutasi
- Testing & CI: Vitest unit/API tests + Playwright E2E tests termasuk negative authorization tests (memastikan Employee tidak bisa menyetujui request sendiri atau melihat data divisi lain -> 403 Forbidden), plus GitHub Actions CI

DELIVERABLES WAJIB:
1. Fitur lengkap: Login/Seed 3 role demo, Pengajuan Cuti/Aset, Approval Queue untuk Manager, Audit Log Viewer & Export CSV untuk HR Admin.
2. Minimal 20 automated tests (Vitest + Playwright) mencakup happy path dan security/RBAC negative cases.
3. `docker-compose.yml` untuk jalan 1 perintah (`docker compose up`) + `README.md` berbahasa Inggris berisi diagram RBAC, checklist hardening OWASP yang benar-benar diimplementasikan, dan hasil run test aktual.

Jalankan seluruh unit test dan build (`npm run test && npm run build`) serta catat hasil nyatanya di README.md.
```

---

## Urutan Eksekusi Paling Efisien (Roadmap 4 Minggu)

1. **Minggu 1:** Kerjakan **Proyek 1 (DocuGuard RAG)** -> langsung melengkapi *SentimenID* + *Racik MCP* untuk melamar **Tencent Cloud, Thales, IYKRA, NTT DATA, Live Play Mobile**.
2. **Minggu 2:** Kerjakan **Proyek 2 (PayFlow Ledger API - Go + Docker + Postgres + Redis)** -> langsung menutup gap *Docker, PostgreSQL, Redis, Golang* untuk **Kredivo, Traveloka, Tiket.com, Astra, Enseval**.
3. **Minggu 3:** Kerjakan **Proyek 3 (RiskLens KYC & SQL Analytics)** -> langsung siap untuk **GoTo Financial KYC, BCA Digital, Sinar Mas, Garudafood**.
4. **Minggu 4 (Pilih sesuai prioritas):** **Proyek 4 (VoltTwin EV/MQTT)** jika ingin menguatkan jalur **ALVA / Schneider / Kalbe OT**, atau **Proyek 5 (GateKeep RBAC)** jika fokus ke **Enterprise Full-Stack / IT Security**.
