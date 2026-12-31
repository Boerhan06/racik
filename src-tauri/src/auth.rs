use std::io::{Read, Write};
use std::net::TcpListener;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[cfg(target_os = "android")]
use tauri_plugin_opener::OpenerExt;

static OAUTH_GENERATION: AtomicU64 = AtomicU64::new(0);

fn open_in_system_browser(app: &tauri::AppHandle, url: &str) -> Result<(), String> {
    if !url.starts_with("http://") && !url.starts_with("https://") {
        return Err("URL OAuth tidak valid.".to_string());
    }

    #[cfg(target_os = "windows")]
    {
        let _ = app;
        // Gunakan PowerShell Start-Process dengan single-quote agar karakter '&' pada URL OAuth tidak terpotong oleh cmd.exe
        let escaped = url.replace('\'', "''");
        std::process::Command::new("powershell.exe")
            .args([
                "-NoProfile",
                "-NonInteractive",
                "-WindowStyle",
                "Hidden",
                "-Command",
                &format!("Start-Process '{escaped}'"),
            ])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        let _ = app;
        std::process::Command::new("open")
            .arg(url)
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
    }
    #[cfg(all(unix, not(target_os = "macos"), not(target_os = "android")))]
    {
        let _ = app;
        std::process::Command::new("xdg-open")
            .arg(url)
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
    }
    #[cfg(target_os = "android")]
    {
        app.opener()
            .open_url(url, None::<&str>)
            .map_err(|e| format!("Gagal membuka browser Android: {e}"))?;
    }

    Ok(())
}

fn extract_query_param(request_line: &str, key: &str) -> Option<String> {
    let path = request_line.split_whitespace().nth(1)?;
    let query = path.split_once('?')?.1;
    for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            if k == key {
                return urlencoding::decode(v).ok().map(|s| s.into_owned());
            }
        }
    }
    None
}

/// Membuka halaman login Google (Supabase OAuth PKCE) di browser sistem
/// lalu menangkap callback `http://127.0.0.1:<port>/auth/callback?code=...`.
/// Jika tombol login diklik ulang, listener lama otomatis dibatalkan sehingga port langsung dilepas.
#[tauri::command]
pub async fn oauth_wait_callback(
    app: tauri::AppHandle,
    auth_url: String,
    port: Option<u16>,
) -> Result<String, String> {
    let listen_port = port.unwrap_or(43821);
    let my_gen = OAUTH_GENERATION.fetch_add(1, Ordering::SeqCst) + 1;

    // 1. Bind port callback terlebih dahulu di thread blocking singkat
    let listener = tauri::async_runtime::spawn_blocking(move || {
        let mut listener_opt = None;
        let mut last_err = String::new();
        for _ in 0..15 {
            match TcpListener::bind(("127.0.0.1", listen_port)) {
                Ok(l) => {
                    listener_opt = Some(l);
                    break;
                }
                Err(e) => {
                    last_err = e.to_string();
                    std::thread::sleep(Duration::from_millis(100));
                }
            }
        }

        let listener = listener_opt.ok_or_else(|| {
            format!("Gagal membuka port callback OAuth ({listen_port}): {last_err}")
        })?;
        listener
            .set_nonblocking(true)
            .map_err(|e| format!("Gagal mengatur listener OAuth: {e}"))?;
        Ok::<TcpListener, String>(listener)
    })
    .await
    .map_err(|e| format!("Thread bind OAuth gagal: {e}"))??;

    // 2. Buka browser sistem (pada Android, jika gagal otomatis jangan batalkan listener agar link manual di UI tetap bisa dipakai)
    #[cfg(target_os = "android")]
    {
        let _ = open_in_system_browser(&app, &auth_url);
    }
    #[cfg(not(target_os = "android"))]
    {
        open_in_system_browser(&app, &auth_url)?;
    }

    // 3. Tunggu callback OAuth dari browser
    tauri::async_runtime::spawn_blocking(move || {
        let deadline = Instant::now() + Duration::from_secs(180);
        loop {
            if OAUTH_GENERATION.load(Ordering::SeqCst) != my_gen {
                return Err("Sesi login sebelumnya digantikan oleh permintaan baru.".to_string());
            }

            match listener.accept() {
                Ok((mut stream, _)) => {
                    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
                    let mut buf = [0u8; 4096];
                    let n = stream.read(&mut buf).unwrap_or(0);
                    let req = String::from_utf8_lossy(&buf[..n]);
                    let first_line = req.lines().next().unwrap_or("");

                    if first_line.contains("/favicon.ico") {
                        let _ = stream.write_all(
                            b"HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n",
                        );
                        continue;
                    }

                    if let Some(code) = extract_query_param(first_line, "code") {
                        let html = r#"<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Login Racik Berhasil</title><style>body{font-family:system-ui,-apple-system,sans-serif;background:#F7F8FC;color:#23263A;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}.card{background:#fff;border:1px solid #E7E8F0;border-radius:18px;padding:32px;max-width:420px;text-align:center;box-shadow:0 8px 30px rgba(35,38,58,.08)}h1{font-size:20px;margin:0 0 8px}p{font-size:14px;color:#6B7089;margin:0}</style></head><body><div class="card"><h1>Login Google Berhasil!</h1><p>Kamu bisa menutup tab browser ini dan kembali ke aplikasi desktop <strong>Racik</strong>.</p></div></body></html>"#;
                        let resp = format!(
                            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                            html.len(),
                            html
                        );
                        let _ = stream.write_all(resp.as_bytes());
                        let _ = stream.flush();
                        return Ok(code);
                    }

                    let err_msg = extract_query_param(first_line, "error_description")
                        .or_else(|| extract_query_param(first_line, "error"))
                        .unwrap_or_else(|| "Autentikasi dibatalkan atau gagal.".to_string());
                    let html = format!(
                        r#"<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Login Gagal</title></head><body style="font-family:system-ui;padding:40px;text-align:center"><h2>Login Gagal</h2><p>{err_msg}</p></body></html>"#
                    );
                    let resp = format!(
                        "HTTP/1.1 400 Bad Request\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                        html.len(),
                        html
                    );
                    let _ = stream.write_all(resp.as_bytes());
                    let _ = stream.flush();
                    return Err(err_msg);
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    if Instant::now() >= deadline {
                        return Err(
                            "Waktu login Google habis (timeout 3 menit). Silakan coba lagi."
                                .to_string(),
                        );
                    }
                    std::thread::sleep(Duration::from_millis(100));
                }
                Err(e) => return Err(format!("Error menerima callback OAuth: {e}")),
            }
        }
    })
    .await
    .map_err(|e| format!("Thread OAuth gagal: {e}"))?
}
