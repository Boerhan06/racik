use std::fs;
use std::time::{SystemTime, UNIX_EPOCH};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// Membaca teks dari byte gambar (PNG/JPG/WEBP/BMP) menggunakan Windows Native OCR
/// (`Windows.Media.Ocr.OcrEngine`) secara 100% offline tanpa dependensi tambahan.
#[tauri::command]
pub async fn ocr_image_bytes(bytes: Vec<u8>, ext: Option<String>) -> Result<String, String> {
    if bytes.is_empty() {
        return Err("Gambar kosong.".to_string());
    }
    if bytes.len() > 20 * 1024 * 1024 {
        return Err("Ukuran gambar terlalu besar (maksimal 20 MB).".to_string());
    }

    let safe_ext = match ext
        .unwrap_or_else(|| "png".to_string())
        .trim()
        .trim_start_matches('.')
        .to_lowercase()
        .as_str()
    {
        "jpg" | "jpeg" => "jpg",
        "webp" => "webp",
        "bmp" => "bmp",
        _ => "png",
    };

    let nonce = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let temp_path = std::env::temp_dir().join(format!("racik_ocr_{nonce}.{safe_ext}"));

    fs::write(&temp_path, &bytes).map_err(|e| format!("Gagal menyimpan file sementara OCR: {e}"))?;

    let path_clone = temp_path.clone();
    let result = tauri::async_runtime::spawn_blocking(move || run_native_ocr(&path_clone))
        .await
        .map_err(|e| format!("Gagal menjalankan thread OCR: {e}"))?;

    let _ = fs::remove_file(&temp_path);
    result
}

#[cfg(target_os = "windows")]
fn run_native_ocr(image_path: &std::path::Path) -> Result<String, String> {
    let escaped = image_path
        .to_string_lossy()
        .replace('\'', "''");

    let ps_script = format!(
        r#"$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType=WindowsRuntime]
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {{ $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' }})[0]
function Await($WinRtTask, $ResultType) {{
  $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
  $netTask = $asTask.Invoke($null, @($WinRtTask))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}}
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync('{escaped}')) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
try {{
  $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
  if ($null -eq $engine) {{ throw 'Windows OCR language pack tidak tersedia.' }}
  $ocrRes = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
  ($ocrRes.Lines | ForEach-Object {{ $_.Text }}) -join "`n"
}} finally {{
  $stream.Dispose()
}}"#
    );

    let output = std::process::Command::new("powershell.exe")
        .args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", &ps_script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|e| format!("Gagal memanggil Windows OCR: {e}"))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(if stderr.is_empty() {
            "Windows OCR gagal membaca gambar.".to_string()
        } else {
            format!("Windows OCR gagal: {stderr}")
        });
    }

    let text = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if text.is_empty() {
        return Err("Tidak ada teks yang terbaca pada gambar tersebut.".to_string());
    }
    Ok(text)
}

#[cfg(not(target_os = "windows"))]
fn run_native_ocr(_image_path: &std::path::Path) -> Result<String, String> {
    Err("OCR native saat ini hanya tersedia di Windows. Silakan copas teks atau unggah PDF.".to_string())
}
