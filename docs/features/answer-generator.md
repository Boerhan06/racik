# Fitur: Bank Jawaban (Answer Bank)

## Tujuan
Menghilangkan pekerjaan mengetik ulang jawaban pertanyaan pendaftaran yang sama berulang kali, sambil tetap personal terhadap perusahaan dan posisi yang dilamar.

## Fungsionalitas MVP
1. **CRUD Template Jawaban**:
   - Pertanyaan (misalnya: *"Mengapa kamu tertarik melamar di perusahaan ini?"*)
   - Kategori (`Motivasi`, `Pengalaman`, `Teknis`, `Gaji & Ketersediaan`, `Umum`)
   - Tag bebas (dipisahkan koma)
   - Isi template jawaban
2. **Variabel Dinamis Otomatis**:
   - `{{company}}` → nama perusahaan dari lamaran aktif
   - `{{role}}` → nama posisi dari lamaran aktif
   - `{{top_skills}}` → 5 skill/kata kunci teratas yang cocok antara Master Profile dan JD aktif
   - `{{name}}` → nama lengkap dari Master Profile
3. **Pencarian & Salin Cepat**:
   - Filter berdasarkan kata kunci pertanyaan, kategori, atau tag.
   - Pratinjau hasil jawaban dengan variabel terisi + tombol **Salin Jawaban** (1 klik ke clipboard).
4. **Template Bawaan (Starter Pack)**:
   - Menyediakan 4 contoh template jawaban Bahasa Indonesia siap pakai saat database masih kosong.
