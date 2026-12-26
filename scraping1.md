# Panduan Teknik Scraping terhadap Situs Besar & Resmi (seperti LinkedIn)

> **Disclaimer:** Penjelasan ini hanya untuk tujuan edukasi dan pengembangan keamanan situs. Pengguna bertanggung jawab untuk tidak melanggar ketentuan layanan (Terms of Service) atau regulasi privasi yang berlaku.

## 1. Mengapa Situs Besar & Resmi Masih Bisa "Di-Scrape"?

Situs seperti LinkedIn memiliki:
- Proteksi anti-bot yang ketat (CAPTCHA, rate limiting, fingerprinting).
- Struktur HTML yang dinamis dan dilindungi.
- Logika otentikasi yang kompleks (OAuth, sesi logged-in).

Namun beberapa faktor membuatnya tetap bisa diekstraksi:
1. **Data publik tersedia tanpa login** – sebagian profil atau halaman perusahaan bisa diakses langsung.
2. **Endpoint API internal** – aplikasi web memanggil API JSON yang datanya sama dengan halaman, sehingga bisa ditargetkan langsung.
3. **Kekuatan infrastruktur crawler** – kombinasi proxy rotasi, User-Agent acak, dan headless browser bisa meniru perilaku manusia.
4. **Anti-scraping berevolusi, tapi crawler juga berevolusi** – pertahanan selalu memiliki celah yang bisa dimanfaatkan.

## 2. Teknik Umum yang Digunakan dalam Kode Scraping

Teknik dibagi menjadi tiga lapisan: *network*, *browser*, dan *extraction*.

### 2.1 Lapisan Network (HTTP Client)

| Teknik | Deskripsi |
|--------|-----------|
| **Raw HTTP Request** (`requests`, `aiohttp`) | Mengirim GET/POST dengan header kustom. Cepat namun tidak menjalankan JavaScript. |
| **Proxy Rotation** | Mengganti IP terus-menerus dari daftar proxy (datacenter, residential, mobile). |
| **User-Agent Spoofing** | Mengubah header `User-Agent` agar terlihat seperti browser desktop/mobile populer. |
| **Header Masking** | Menambah `Accept-Language`, `Referer`, `X-Forwarded-For` agar lalu lintas terlihat alami. |
| **Rate Limiting & Throttling** | Menunda antar-request (`sleep`) agar tidak memicu pembatasan. |

### 2.2 Lapisan Browser (Headless / DOM)

| Teknik | Deskripsi |
|--------|-----------|
| **Selenium / undetected-chromedriver** | Mengendalikan Chrome/Firefox headless; varian *undetected* dirancang menghindari deteksi otomatis. |
| **Playwright** | Framework modern dengan auto-wait, emulasi perangkat, dan fitur anti-detection. |
| **Puppeteer (Node.js)** | Umum untuk DOM extraction dan screenshot halaman dinamis. |
| **Emulation Fingerprint** | Mengubah `navigator.webdriver`, ukuran layar, dan bahasa agar konsisten dengan manusia. |

### 2.3 Lapisan Extraction (Data Parsing)

| Teknik | Deskripsi |
|--------|-----------|
| **HTML Parsing** (BeautifulSoup, lxml) | Mengubah HTML ke tree objek untuk mengambil elemen berdasarkan tag/class/ID. |
| **XPath / CSS Selectors** | Navigasi fleksibel pada elemen bertingkat. |
| **Regex** | Mengekstrak pola tertentu (email, nomor telepon) dari teks mentah. |
| **API Reverse Engineering** | Mengambil data langsung dari endpoint JSON/GraphQL yang dipanggil halaman. |
| **DOM Mutation Observers** | Menunggu konten lazy-load / infinite scroll sebelum ekstraksi. |

## 3. Alur Kerja Scraping Typis (Mermaid Diagram)

```mermaid
flowchart TD
    A[Mulai] --> B{Butuh JavaScript?}
    B -- Ya --> C[Headless Browser (Playwright / Selenium)]
    B -- Tidak --> D[HTTP Client (requests / aiohttp)]

    C --> E[Setel Proxy & User-Agent]
    D --> E

    E --> F[Kirim Request / Buka Halaman]
    F --> G[Tunggu Konten Dimuat]
    G --> H[Parse HTML / Extract Data]

    H --> I[Simpan ke DB / File]
    I --> J[Rotasi Proxy / Delay]
    J --> K{Selanjutnya?}
    K -- Ya --> F
    K -- Tidak --> L[Selesai]
```

### Penjelasan alur:
1. **Mulai** – Tentukan apakah halaman membutuhkan JavaScript untuk menampilkan konten.
2. **Pilihan lapisan** – Ya → browser headless; tidak cukup HTTP client.
3. **Konfigurasi jaringan** – Aktifkan proxy rotasi dan User-Agent untuk menghindari deteksi.
4. **Eksekusi** – Kirim request atau buka halaman, lalu tunggu konten muncul (terutama lazy-load / infinite scroll).
5. **Ekstraksi** – Parsing DOM atau ambil data dari endpoint JSON/GraphQL.
6. **Simpan & loop** – Simpan hasil, ulangi dengan proxy baru atau jeda waktu hingga selesai.

## 4. Tantangan Anti-Scraping & Cara Mengatasinya

| Tantangan | Teknik Penghindar |
|-----------|-------------------|
| **CAPTCHA** | Layanan terceksti (2Captcha, Anti-Captcha) atau model AI pengenal gambar (hanya untuk tujuan uji coba). |
| **IP Blocking** | Proxy rotasi + IP residential + delay acak antar request. |
| **User-Agent Detection** | Rotasi user-agent otomatis dari database terupdate; emulasi fingerprint browser. |
| **Rate Limiting** | Adaptive throttling: mempercepat atau memperlambat berdasarkan respons HTTP (429). |
| **Dynamic Rendering** | Menargetkan endpoint API JSON yang menyajikan data tanpa perlu render penuh halaman. |
| **Honeypot Links** | Filter elemen yang tidak terlihat bagi manusia (`display:none`) sebelum crawling. |

## 5. Etika & Legal

- **Terserah TOS**: Selalu periksa Terms of Service situs sebelum scraping.
- **Privacy**: Jangan mengumpulkan data pribadi tanpa izin.
- **Rate & Volume**: Gunakan batas request yang *responsible* (misalnya <= 1 request per detik) untuk menghindari mematikan layanan.
- **Acknowledgement**: Berikan kredit kepada sumber data jika digunakan untuk publikasi.

## 6. Referensi & Alat Populer

| Alat | Bahasa / Framework |
|------|---------------------|
| `requests` + `BeautifulSoup` | Python |
| `aiohttp` + `lxml` | Python (asynchronous) |
| `Playwright` | Python / Node.js / Java |
| `undetected-chromedriver` | Python |
| `scrapy` | Python framework crawler lengkap |
| `cheerio` | Node.js |

---
*File ini dibuat sebagai bagian dari dokumentasi pemahaman teknik scraping untuk tujuan pengembangan keamanan dan edukasi. Pengguna harus selalu patuhi hukum dan kebijakan situs yang terkait.*

