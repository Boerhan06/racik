# Fitur: Template & Ekspor (DOCX + PDF)

## Tujuan
Menghasilkan dokumen CV berukuran A4 satu kolom yang bersih, profesional, dan aman dibaca oleh sistem ATS (*Applicant Tracking System*).

## Fungsionalitas MVP
1. **2 Template ATS-Friendly**:
   - **Klasik ATS**: Header rata tengah, garis pemisah tipis di bawah judul bagian, font sans-serif bersih (`Calibri` di DOCX / system sans di PDF), hierarki tegas.
   - **Modern Bersih**: Header rata kiri dengan aksen garis vertikal/warna slate gelap halus, spacing lega, tipografi modern tetap 1 kolom murni (tanpa tabel multi-kolom yang merusak ATS).
2. **Live Preview A4**:
   - Pratinjau langsung di layar yang diperbarui seketika saat JD, cutoff, toggle bullet, atau template berubah.
3. **Ekspor DOCX Native**:
   - Dihasilkan langsung di sisi klien menggunakan library `docx` (ukuran kertas A4 21 × 29,7 cm, margin rapi, `keepNext` pada judul agar tidak terpisah dari isi di pergantian halaman).
   - Di Tauri: membuka dialog *Save File* native; di browser dev: langsung unduh file `.docx`.
4. **Ekspor PDF (Print-to-PDF)**:
   - Stylesheet `@media print` khusus yang menyembunyikan seluruh UI aplikasi dan hanya mencetak kanvas CV A4 dengan margin nol-gangguan sehingga `window.print()` menghasilkan PDF presisi.
