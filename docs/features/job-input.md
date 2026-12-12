# Fitur: Job Input

## Tujuan
Menangkap informasi lowongan (*Job Description*) dengan cepat sebagai bahan utama penyesuaian CV dan interpolasi Bank Jawaban.

## Fungsionalitas MVP
1. **Metadata Lowongan**:
   - Nama Perusahaan (contoh: `PT Contoh Teknologi`)
   - Nama Posisi / Role (contoh: `Frontend Engineer`)
2. **Input Job Description**:
   - Textarea tempel langsung teks JD (Bahasa Indonesia maupun Inggris).
   - Opsi muat JD dari file (`.txt`, `.md`, `.docx`, `.pdf`).
3. **Ekstraksi Kata Kunci Otomatis**:
   - Secara *real-time* mengekstrak hingga 30 kata kunci teratas berdasarkan frekuensi kemunculan setelah penyaringan stopword ID/EN dan normalisasi istilah teknis.
   - Memisahkan hasil menjadi **Sudah Ada di CV** (hijau) dan **Belum Ada di CV** (netral/peringatan).
