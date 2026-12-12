# 04 — Aturan Mesin Tailoring & Anti-Halusinasi

> Catatan: Sesuai keputusan arsitektur MVP, Racik berjalan **100% offline tanpa AI**. Dokumen ini mendefinisikan aturan deterministik yang menggantikan prompt AI sekaligus menjamin prinsip nol-fabrikasi.

## 1. Jaminan Nol-Fabrikasi (Zero Fabrication)

1. Mesin tailoring **tidak pernah** mengubah isi kalimat bullet, menambah metrik, atau menyisipkan skill yang tidak ada di Master Profile.
2. Transformasi yang diizinkan hanya:
   - **Mengurutkan ulang (*stable sort*)** bullet dalam setiap entri `Pengalaman`, `Proyek`, `Pendidikan`, dan `Organisasi` berdasarkan skor kecocokan terhadap kata kunci JD.
   - **Mengurutkan ulang** daftar `Proyek` berdasarkan total skor judul + seluruh bullet-nya.
   - **Mengurutkan ulang** daftar `Skill` berdasarkan kecocokan dengan JD.
   - **Memotong (*slice*)** jumlah bullet per entri (`maxBullets`) dan jumlah proyek (`maxProjects`) jika diatur > 0 oleh pengguna.
3. Jika pengguna ingin menambahkan kata kunci JD yang belum ada di CV, sistem hanya menampilkannya pada panel **Kata Kunci Belum Ada** disertai pengingat: *"Tambahkan hanya jika kamu memang memiliki pengalamannya."*

## 2. Tokenisasi & Pembobotan Kata Kunci (ID + EN)

- Pola token: `[a-z0-9][a-z0-9+#.]*` (mempertahankan `c++`, `c#`, `node.js`, `next.js`, `ci/cd`).
- **Daftar pengecualian kata pendek (`SHORT_OK`)**: `c`, `r`, `go`, `ai`, `ml`, `ui`, `ux`, `qa`, `hr`, `bi`, `c#`, `c++`, `js`, `ts`, `db`, `os`.
- **Stemming aman**: Hanya memangkas akhiran `s` tunggal untuk kata > 4 huruf yang bukan akhiran `ss` dan bukan kata teknis baku seperti `kubernetes`, `postgres`, `nextjs`, `reactjs`, `express`, `cypress`, `jenkins`, `devops`, `windows`, `pandas`, `keras`, `redis`, `axios`, `nestjs`.
- **Stopwords**: Menyaring kata hubung dan kata generik lowongan dalam Bahasa Indonesia (`yang`, `dan`, `mencari`, `menguasai`, `dibutuhkan`, `pengalaman`, dll.) maupun Bahasa Inggris (`the`, `and`, `experience`, `strong`, `skills`, `ability`, dll.).
- **Skor relevansi**: Bobot setiap token = frekuensinya di JD. Skor satu bullet = jumlah bobot untuk **token unik** di bullet yang muncul di JD (agar pengulangan kata tidak memanipulasi skor).

## 3. Deduplikasi Multi-Dokumen

- Normalisasi teks: huruf kecil, karakter non-alfanumerik diganti spasi tunggal.
- Dua bullet dianggap duplikat jika kesamaan teks (Ratcliff/Obershelp `similarity`) ≥ `0.85`. Versi yang **lebih panjang/lengkap** yang dipertahankan.
- Dua entri (misalnya nama perusahaan/proyek yang sama dari dua file CV lama) digabung jika kesamaan judul ≥ `0.80` atau salah satu judul (≥ 8 karakter) merupakan substring dari judul lainnya.

## 4. Kontrak Ekstensi Masa Depan (Opsional v2)

Jika mode AI ditambahkan di versi mendatang, mode AI harus berada di balik interface `TailorProvider` terpisah, bersifat *opt-in*, wajib melampirkan `sourceBulletId` untuk setiap bullet hasil ubahan, dan menampilkan diff kata-per-kata sebelum disetujui pengguna.
