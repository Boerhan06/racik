# 07 — Integrasi MCP (Model Context Protocol)

Racik menyediakan **MCP Server lokal** (`mcp/racik-mcp-server.mjs`) berbasis JSON-RPC 2.0 (stdio) sehingga kamu dapat menghubungkan **Master Profile**, **Bank Jawaban**, dan **Riwayat Lamaran** langsung ke AI client seperti **Antigravity**, **Gemini CLI**, **Claude Desktop**, dan **Cursor** — tanpa API key di sisi Racik dan tetap 100% lokal.

## Langkah Cepat

1. Buka tab **Pengaturan → Koneksi MCP AI** di Racik.
2. Klik **Ekspor Data** untuk menyimpan `racik-mcp-data.json` (misalnya ke `C:/Users/<Nama>/.racik/racik-mcp-data.json`).
3. Pilih client AI (**Antigravity**, **Gemini**, **Claude**, atau **Cursor**) lalu klik **Salin Config**.
4. Tempel konfigurasi ke file config MCP client pilihanmu:
   - **Antigravity**: `~/.gemini/antigravity/mcp_config.json`
   - **Gemini CLI**: `~/.gemini/settings.json`
   - **Claude Desktop**: `%APPDATA%\Claude\claude_desktop_config.json` (Windows) / `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS)
   - **Cursor**: `.cursor/mcp.json`
5. Untuk **Gemini Web Chat (`gemini.google.com`)**: klik **Salin ke Gemini Chat** untuk menyalin konteks Master Profile + JD aktif + aturan anti-halusinasi siap tempel.

## Tools, Resources & Prompts

- **Tools**: `get_master_profile`, `tailor_cv_for_jd`, `list_answer_templates`, `list_applications`, `add_profile_bullet`
- **Resources**: `racik://master-profile.md`, `racik://master-profile.json`, `racik://answer-bank.json`, `racik://applications.json`
- **Prompts**: `review_cv_for_job`, `draft_application_answers`
