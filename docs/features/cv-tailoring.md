# Fitur: CV Tailoring (Deterministik Offline)

## Tujuan
Menyusun CV paling relevan terhadap JD tanpa mengubah atau mengarang fakta dari Master Profile.

## Fungsionalitas MVP
1. **Ranking Otomatis**:
   - Setiap bullet pada `Pengalaman`, `Proyek`, `Pendidikan`, dan `Organisasi` diberi skor kecocokan terhadap kata kunci JD, lalu diurutkan dari skor tertinggi (*stable sort* agar urutan asli tetap terjaga saat skor sama).
   - Daftar `Proyek` diurutkan berdasarkan total skor judul + seluruh bullet-nya.
   - Daftar `Skill` diurutkan agar skill yang disebut di JD muncul lebih dulu.
2. **Kontrol Pemotongan (Cutoff)**:
   - `Maks poin per entri` (`0` = tampilkan semua).
   - `Maks proyek` (`0` = tampilkan semua).
3. **Review & Kontrol Manual (Human-in-the-Loop)**:
   - Badge skor relevansi per bullet agar pengguna tahu kenapa bullet naik ke atas.
   - Checkbox untuk menyembunyikan sementara entri atau bullet tertentu pada lamaran aktif tanpa menghapusnya dari Master Profile.
4. **Laporan Kecocokan (ATS Gap Report)**:
   - Persentase kecocokan kata kunci teratas JD.
   - Daftar kata kunci yang sudah tercakup vs belum ada di CV.
