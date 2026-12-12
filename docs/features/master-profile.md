# Fitur: Master Profile

## Tujuan
Menyediakan satu sumber kebenaran (*single source of truth*) untuk seluruh riwayat karier pengguna dalam format terstruktur yang mudah diperbarui.

## Fungsionalitas MVP
1. **Identitas & Kontak**: Nama lengkap dan daftar item kontak (email, telepon, lokasi, LinkedIn, GitHub, portofolio).
2. **Bagian Terstruktur**:
   - `Ringkasan` (paragraf singkat)
   - `Pengalaman` (entri dengan judul + daftar bullet)
   - `Proyek` (entri dengan judul + daftar bullet)
   - `Pendidikan` (entri dengan judul + daftar bullet)
   - `Skill` (daftar skill terpisah atau berkategori `Kategori: item1, item2`)
   - `Sertifikasi`, `Organisasi`, `Prestasi`, `Bahasa`
3. **Import Multi-Dokumen (Offline)**:
   - Pengguna dapat memilih 1 atau banyak file `.docx`, `.pdf`, `.txt`, `.md` sekaligus.
   - Racik membaca isi setiap file, mendeteksi section (ID & EN), mengekstrak header/kontak, dan menggabungkan duplikat secara otomatis (menyimpan versi bullet yang lebih lengkap).
   - File PDF hasil scan/tanpa teks menampilkan peringatan jelas tanpa menggagalkan file lainnya.
4. **Import / Export Backup**:
   - Ekspor & Impor `master.md` (kompatibel penuh dengan format Markdown CV Rapi).
   - Ekspor & Impor `.json` (backup lengkap Master Profile).
5. **Mode Editor Ganda**:
   - Editor form terstruktur (default) untuk tambah/edit/hapus/urutkan entri dan bullet.
   - Tab/modal pratinjau & edit cepat Markdown (`master.md`) bagi pengguna yang suka mengedit teks langsung.
