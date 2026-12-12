# 00 — Overview PRD: Racik

## 1. Masalah & Tujuan

**Masalah**: Setiap kali melamar ke lowongan baru, pencari kerja harus mengedit CV secara manual dari beberapa versi dokumen lama yang tercecer, memilih proyek/poin yang paling relevan dengan *Job Description* (JD), dan menulis ulang jawaban pertanyaan pendaftaran yang sering berulang ("kenapa tertarik di perusahaan ini?", "ceritakan proyek terbaikmu").

**Tujuan**: Dari satu **Master Profile** terstruktur yang tersimpan lokal, **Racik** membantu menghasilkan CV yang disesuaikan dengan JD serta menyiapkan jawaban pendaftaran dalam hitungan menit — **100% offline, tanpa AI, tanpa API key, dan tanpa risiko halusinasi**.

## 2. Target Pengguna & Use Case

Target awal adalah **single user** (pemakaian pribadi sekaligus proyek portofolio desktop modern).

Skenario utama:
1. **Konsolidasi CV lama**: Pilih 3–5 file lama (`.docx`, `.pdf`, `.txt`, `.md`) → Racik membaca, mengelompokkan per bagian, dan menggabungkan duplikat menjadi satu Master Profile.
2. **Meracik CV untuk lowongan**: Tempel teks JD → Racik mengurutkan poin pengalaman, proyek, dan skill paling relevan + menampilkan daftar kata kunci JD yang belum ada di CV → pengguna review & ekspor ke DOCX atau PDF.
3. **Menyiapkan jawaban form lamaran**: Pilih template jawaban dari Bank Jawaban → variabel `{{company}}`, `{{role}}`, dan `{{top_skills}}` terisi otomatis dari lowongan aktif → salin 1 klik.
4. **Melacak versi lamaran**: Simpan snapshot CV, JD, skor kecocokan, dan jawaban untuk setiap perusahaan agar mudah dibuka atau diekspor ulang saat dipanggil wawancara.

## 3. Ruang Lingkup: MVP vs Nanti

### MVP (Versi 1.0)
- **Master Profile terstruktur**: Nama, kontak, Ringkasan, Pengalaman, Proyek, Pendidikan, Skill, Sertifikasi, Organisasi, Prestasi, Bahasa.
- **Import Multi-Dokumen & Backup**: Baca `.docx`, `.pdf`, `.txt`, `.md` sekaligus dengan auto-deduplikasi; import/export `master.md` dan backup `.json`.
- **Job Input & Ekstraksi Kata Kunci**: Tempel JD, masukkan nama perusahaan & posisi, ekstrak kata kunci penting (ID/EN).
- **CV Tailoring Deterministik**: Urutkan ulang bullet, proyek, dan skill berdasarkan bobot kata kunci JD; opsi batas maks poin per entri dan maks proyek; toggle aktif/nonaktif & edit inline; laporan kata kunci cocok vs belum ada.
- **Bank Jawaban Offline**: CRUD template jawaban dengan tag, pencarian, dan interpolasi variabel otomatis (`{{company}}`, `{{role}}`, `{{top_skills}}`, `{{name}}`).
- **Template & Ekspor**: 2 template ramah ATS satu kolom A4 (**Klasik ATS** dan **Modern Bersih**), live preview A4, ekspor **DOCX** native dan cetak/simpan **PDF**.
- **Riwayat Lamaran**: Simpan dan muat ulang snapshot lamaran di SQLite.

### Nanti (Post-MVP / v2)
- Opsi mode AI opsional (BYOK Gemini/Claude/Ollama) di balik interface provider untuk *rewriting* dengan diff review.
- Tracker status lamaran (Kanban: Dilamar → Screening → Interview → Offer).
- OCR untuk PDF hasil scan/gambar.
- Ekstensi browser untuk menangkap JD langsung dari LinkedIn/JobStreet/Glints.
- Multi-profile (misalnya profil khusus Frontend vs Data Analyst).

## 4. Prinsip & Keputusan Desain (Portofolio Highlight)

1. **Mengapa Tauri 2, bukan Electron atau Tkinter?**
   - Installer kecil (~5–15 MB) dan konsumsi RAM rendah dengan tampilan web modern (React + Tailwind + shadcn/ui).
2. **Mengapa Deterministik Offline (Zero-AI) untuk MVP?**
   - Masalah terbesar CV generator berbasis LLM adalah halusinasi klaim palsu dan ketergantungan pada kuota/biaya API. Pendekatan pencocokan kata kunci + *stable ranking* menjamin **0% fabrikasi fakta**, instan (<50 ms), dan bekerja sepenuhnya offline.
3. **Human-in-the-Loop**:
   - Ekstraksi berbasis pola bisa meleset pada dokumen tak terstruktur; karena itu Master Profile selalu tampil untuk direview dan diedit sebelum digunakan.

## 5. Metrik Sukses & Risiko

- **Metrik**: Waktu dari tempel JD hingga CV DOCX/PDF siap kirim < 3 menit; 0 panggilan jaringan eksternal; ukuran build ringan.
- **Risiko & Mitigasi**:
  - *PDF hasil scan tidak memiliki lapisan teks* → tampilkan peringatan jelas per file saat import.
  - *Stemming/stopword menyisakan noise* → daftar stopword ID/EN terkurasi + daftar token pendek teknis (`go`, `c#`, `c++`, `ai`, `ml`, `ui`, `ux`, `qa`, `js`, dll.).
  - *Format DOCX/PDF berantakan* → gunakan layout satu kolom A4 standar ATS dengan tipografi dan margin teruji.
