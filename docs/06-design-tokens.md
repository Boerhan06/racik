# 06 — Design System & CSS Tokens (Racik Pastel)

Token desain resmi Racik yang diterapkan di [`src/index.css`](../src/index.css) (grid 8px, mode terang utama, satu warna pastel dominan lavender-blue, warna pastel lain sebagai aksen kecil).

```css
:root {
  /* Warna Permukaan & Border */
  --bg-app: #f7f7fb;
  --surface-card: #ffffff;
  --surface-subtle: #f2f3f9;
  --border-subtle: #e7e8f0;

  /* Warna Primer (Pastel Lavender-Blue) */
  --primary-pastel: #bfc8ff;
  --primary-pastel-hover: #aab6ff;
  --primary-soft: #eef0ff;
  --primary-accent: #4c5bd4;

  /* Warna Sekunder Pastel (Aksen Kecil) */
  --pastel-mint: #cff1e3;
  --pastel-mint-text: #1f6b50;
  --pastel-peach: #ffe0cf;
  --pastel-peach-text: #8a3d1c;
  --pastel-pink: #ffd9e6;
  --pastel-pink-text: #8a1f4a;
  --pastel-butter: #fff1c2;
  --pastel-butter-text: #7a5b00;
  --pastel-rose: #f9c6cf;
  --pastel-rose-text: #8a1f3a;

  /* Tipografi & Teks */
  --text-primary: #23263a;
  --text-secondary: #6b7089;
  --text-muted: #9398b0;

  --font-sans: "Plus Jakarta Sans", "Inter", system-ui, -apple-system, sans-serif;
  --text-page-title: 1.75rem;    /* 28px semibold */
  --text-section-title: 1.125rem;/* 18px semibold */
  --text-body: 0.875rem;         /* 14px regular */
  --text-caption: 0.75rem;       /* 12px */

  /* Radius */
  --radius-control: 12px;
  --radius-card: 16px;
  --radius-pill: 999px;

  /* Spacing Grid (8px) */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;

  /* Bayangan Lembut */
  --shadow-soft: 0 10px 30px -14px rgba(35, 38, 58, 0.08),
    0 2px 8px -2px rgba(35, 38, 58, 0.04);
  --shadow-float: 0 20px 44px -18px rgba(35, 38, 58, 0.14),
    0 4px 12px -4px rgba(35, 38, 58, 0.06);
}
```
