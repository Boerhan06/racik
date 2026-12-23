use reqwest::header::{ACCEPT, ACCEPT_LANGUAGE, REFERER};
use scraper::{Html, Selector};
use serde::{Deserialize, Serialize};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JobListing {
    pub id: String,
    pub title: String,
    pub company: String,
    pub location: String,
    pub source: String,
    pub job_type: String,
    pub posted_at: String,
    pub posted_ts: i64,
    pub url: String,
    pub snippet: String,
    pub salary: Option<String>,
    pub salary_max: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JobSearchResponse {
    pub jobs: Vec<JobListing>,
    pub warnings: Vec<String>,
    pub has_more: bool,
}

fn now_ts() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn build_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(14))
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| format!("Gagal membuat HTTP client: {e}"))
}

fn clean_text(raw: &str) -> String {
    raw.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn strip_html(raw: &str) -> String {
    let doc = Html::parse_fragment(raw);
    clean_text(&doc.root_element().text().collect::<String>())
}

fn is_restricted_region(loc: &str, target_loc: &str) -> bool {
    let target = target_loc.trim().to_lowercase();
    if target.is_empty() || target.contains("us") || target.contains("global") {
        return false;
    }
    let l = loc.to_lowercase();
    let restricted = [
        "us only",
        "usa only",
        "united states",
        "uk only",
        "canada only",
        "europe only",
        "eu only",
        "north america",
        "latam",
        "emea",
    ];
    restricted.iter().any(|r| l.contains(r))
}

fn expand_search_query_for_api(query: &str) -> String {
    let q = query.trim().to_lowercase();
    if q == "meka" || q == "mekatronika" {
        return "mechatronics".to_string();
    }
    if q == "ai" {
        return "AI Machine Learning".to_string();
    }
    query.trim().to_string()
}

fn expand_query_terms(query: &str) -> Vec<String> {
    let base: Vec<String> = query
        .to_lowercase()
        .split(|c: char| !c.is_alphanumeric())
        .filter(|w| w.len() >= 2)
        .map(String::from)
        .collect();
    let mut expanded = base.clone();
    for t in &base {
        match t.as_str() {
            "ai" => expanded.extend(
                ["artificial", "intelligence", "machine", "learning", "llm", "nlp", "ml", "vision", "pytorch", "tensorflow"]
                    .iter()
                    .map(|s| s.to_string()),
            ),
            "meka" | "mekatronika" | "mechatronics" => expanded.extend(
                ["mekatronika", "mechatronics", "robotics", "robotika", "embedded", "iot", "automation", "plc", "firmware", "hardware", "electrical"]
                    .iter()
                    .map(|s| s.to_string()),
            ),
            "admin" | "administrasi" => expanded.extend(
                ["admin", "administrator", "administrasi", "administration", "operations", "assistant", "coordinator", "office", "clerk"]
                    .iter()
                    .map(|s| s.to_string()),
            ),
            "data" => expanded.extend(
                ["data", "analytics", "analyst", "scientist", "sql", "etl", "bigquery", "tableau"]
                    .iter()
                    .map(|s| s.to_string()),
            ),
            _ => {}
        }
    }
    expanded.sort();
    expanded.dedup();
    expanded
}

/// Pencocokan ketat berbasis batas kata (word-boundary):
/// - Kata pendek (<=3 huruf seperti "ai", "ml", "it", "qa") HARUS cocok kata utuh (tidak cocok "maintain"/"email").
/// - Kata >=4 huruf cocok di awal kata (prefix), mis. "meka" -> "mekatronika", "admin" -> "administrasi".
fn matches_query(haystack: &str, query: &str) -> bool {
    let terms = expand_query_terms(query);
    if terms.is_empty() {
        return true;
    }
    let words: Vec<String> = haystack
        .to_lowercase()
        .split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
        .map(String::from)
        .collect();

    terms.iter().any(|term| {
        if term.len() <= 3 {
            words.iter().any(|w| w == term)
        } else {
            words.iter().any(|w| w.starts_with(term))
        }
    })
}

fn days_from_civil(y: i64, m: i64, d: i64) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

fn unix_ts_to_ymd(ts: i64) -> String {
    let z = ts.div_euclid(86_400) + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = mp + if mp < 10 { 3 } else { -9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}-{m:02}-{d:02}")
}

fn parse_iso_ts(date_str: &str) -> i64 {
    // Parse YYYY-MM-DD (plus opsional THH:MM:SS / HH:MM:SS) ke Unix epoch UTC akurat
    let trimmed = date_str.trim();
    let parts: Vec<&str> = trimmed.get(0..10).unwrap_or("").split('-').collect();
    if parts.len() == 3 {
        if let (Ok(y), Ok(m), Ok(d)) = (
            parts[0].parse::<i64>(),
            parts[1].parse::<i64>(),
            parts[2].parse::<i64>(),
        ) {
            if (1970..=2100).contains(&y) && (1..=12).contains(&m) && (1..=31).contains(&d) {
                let mut ts = days_from_civil(y, m, d) * 86_400;
                if let Some(time_part) = trimmed.get(11..19) {
                    let tparts: Vec<&str> = time_part.split(':').collect();
                    if tparts.len() == 3 {
                        if let (Ok(hh), Ok(mm), Ok(ss)) = (
                            tparts[0].parse::<i64>(),
                            tparts[1].parse::<i64>(),
                            tparts[2].parse::<i64>(),
                        ) {
                            ts += hh * 3_600 + mm * 60 + ss;
                        }
                    }
                }
                return ts.min(now_ts());
            }
        }
    }
    0
}

fn parse_relative_ts(text: &str) -> Option<i64> {
    let lower = text.trim().to_lowercase();
    if lower.is_empty() {
        return None;
    }
    let now = now_ts();
    if lower.contains("baru saja") || lower.contains("just now") || lower.contains("today") || lower.contains("hari ini") {
        return Some(now);
    }
    let num: i64 = lower
        .split(|c: char| !c.is_ascii_digit())
        .find(|s| !s.is_empty())
        .and_then(|s| s.parse::<i64>().ok())?;

    if lower.contains("detik") || lower.contains("sec") {
        Some(now - num)
    } else if lower.contains("menit") || lower.contains("min") {
        Some(now - num * 60)
    } else if lower.contains("jam") || lower.contains("hour") || lower.contains("hr") {
        Some(now - num * 3_600)
    } else if lower.contains("hari") || lower.contains("day") {
        Some(now - num * 86_400)
    } else if lower.contains("minggu") || lower.contains("week") || lower.contains("wk") {
        Some(now - num * 7 * 86_400)
    } else if lower.contains("bulan") || lower.contains("month") || lower.contains("mo") {
        Some(now - num * 30 * 86_400)
    } else {
        None
    }
}

// 1. PRIORITAS UTAMA: LinkedIn (2 batch 7 hari terakhir = 20 item segar per page) dengan fallback 30 hari
async fn scrape_linkedin_chunk(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
    start: u32,
    page: u32,
    chunk_idx: u32,
    tpr_param: &str,
) -> Result<Vec<JobListing>, String> {
    let f_jt = match job_type {
        "intern" => "&f_JT=I",
        "fulltime" => "&f_JT=F",
        _ => "",
    };
    let loc = if location.trim().is_empty() {
        "Indonesia"
    } else {
        location.trim()
    };
    let guest_url = format!(
        "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords={}&location={}{}{}&sortBy=DD&start={}",
        urlencoding::encode(query),
        urlencoding::encode(loc),
        f_jt,
        tpr_param,
        start
    );
    let fallback_url = format!(
        "https://www.linkedin.com/jobs/search?keywords={}&location={}{}{}&sortBy=DD&position=1&pageNum={}",
        urlencoding::encode(query),
        urlencoding::encode(loc),
        f_jt,
        tpr_param,
        start / 10
    );

    let mut html_opt: Option<String> = None;
    let mut last_status = String::new();

    for (attempt, target_url) in [&guest_url, &guest_url, &fallback_url].iter().enumerate() {
        if attempt == 1 {
            let _ = tauri::async_runtime::spawn_blocking(|| {
                std::thread::sleep(Duration::from_millis(1200));
            })
            .await;
        }
        let res = client
            .get(*target_url)
            .header(ACCEPT, "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
            .header(ACCEPT_LANGUAGE, "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7")
            .header(REFERER, "https://www.linkedin.com/jobs/")
            .header("Sec-Fetch-Dest", "document")
            .header("Sec-Fetch-Mode", "navigate")
            .header("Sec-Fetch-Site", "same-origin")
            .send()
            .await;

        match res {
            Ok(resp) if resp.status().is_success() => {
                if let Ok(text) = resp.text().await {
                    if !text.trim().is_empty() {
                        html_opt = Some(text);
                        break;
                    }
                }
            }
            Ok(resp) => {
                last_status = format!("{}", resp.status().as_u16());
                if resp.status().as_u16() != 429 && attempt == 0 {
                    // Langsung lompat ke fallback URL
                    continue;
                }
            }
            Err(e) => {
                last_status = e.to_string();
            }
        }
    }

    let html = match html_opt {
        Some(h) => h,
        None => {
            if last_status == "429" {
                return Err("LinkedIn membatasi permintaan sementara (coba lagi beberapa detik lagi).".to_string());
            }
            return Err("LinkedIn sementara tidak merespons.".to_string());
        }
    };
    let doc = Html::parse_document(&html);

    let card_sel = Selector::parse("li").unwrap();
    let title_sel = Selector::parse("h3.base-search-card__title").unwrap();
    let company_sel = Selector::parse("h4.base-search-card__subtitle").unwrap();
    let loc_sel = Selector::parse("span.job-search-card__location").unwrap();
    let link_sel = Selector::parse("a.base-card__full-link").unwrap();
    let time_sel = Selector::parse("time").unwrap();

    let mut out = Vec::new();
    for (idx, card) in doc.select(&card_sel).enumerate() {
        let title = card
            .select(&title_sel)
            .next()
            .map(|el| clean_text(&el.text().collect::<String>()))
            .unwrap_or_default();
        if title.is_empty() {
            continue;
        }
        let company = card
            .select(&company_sel)
            .next()
            .map(|el| clean_text(&el.text().collect::<String>()))
            .unwrap_or_else(|| "Perusahaan".to_string());
        let loc_text = card
            .select(&loc_sel)
            .next()
            .map(|el| clean_text(&el.text().collect::<String>()))
            .unwrap_or_else(|| loc.to_string());
        let job_url = card
            .select(&link_sel)
            .next()
            .and_then(|el| el.value().attr("href"))
            .map(|s| s.split('?').next().unwrap_or(s).to_string())
            .unwrap_or_default();
        if job_url.is_empty() {
            continue;
        }
        let time_el = card.select(&time_sel).next();
        let posted = time_el
            .map(|el| clean_text(&el.text().collect::<String>()))
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Baru saja".to_string());
        let posted_ts = parse_relative_ts(&posted)
            .or_else(|| {
                time_el
                    .and_then(|el| el.value().attr("datetime"))
                    .map(parse_iso_ts)
            })
            .unwrap_or_else(|| now_ts() - (idx as i64) * 3600);

        let is_intern = title.to_lowercase().contains("intern")
            || title.to_lowercase().contains("magang")
            || job_type == "intern";

        out.push(JobListing {
            id: format!("li_p{page}_c{chunk_idx}_{idx}"),
            title,
            company,
            location: loc_text,
            source: "LinkedIn".to_string(),
            job_type: if is_intern { "Magang" } else { "Full-time" }.to_string(),
            posted_at: posted,
            posted_ts,
            url: job_url,
            snippet: "Klik untuk memuat deskripsi lengkap dari LinkedIn.".to_string(),
            salary: None,
            salary_max: 0,
        });
    }

    Ok(out)
}

async fn scrape_linkedin(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    // LinkedIn guest endpoint mengembalikan 10 item per start; pakai f_TPR=r604800 (7 hari terakhir)
    // agar lowongan hitungan jam & 1-6 hari lalu selalu masuk di urutan teratas.
    let base_start = page.saturating_sub(1) * 20;
    let mut combined = scrape_linkedin_chunk(
        client,
        query,
        location,
        job_type,
        base_start,
        page,
        0,
        "&f_TPR=r604800",
    )
    .await?;

    // Fallback ke 30 hari terakhir jika keyword sangat spesifik & 7 hari terakhir kosong
    let active_tpr = if combined.is_empty() {
        combined = scrape_linkedin_chunk(
            client,
            query,
            location,
            job_type,
            base_start,
            page,
            0,
            "&f_TPR=r2592000",
        )
        .await?;
        "&f_TPR=r2592000"
    } else {
        "&f_TPR=r604800"
    };

    if !combined.is_empty() {
        let _ = tauri::async_runtime::spawn_blocking(|| {
            std::thread::sleep(Duration::from_millis(350));
        })
        .await;
        if let Ok(mut second) = scrape_linkedin_chunk(
            client,
            query,
            location,
            job_type,
            base_start + 10,
            page,
            1,
            active_tpr,
        )
        .await
        {
            combined.append(&mut second);
        }
    }
    Ok(combined)
}

// 2. JobStreet Indonesia via Public SEEK JSON Search API (menghindari blokir 403 HTML)
async fn scrape_jobstreet(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let work_type = if job_type == "intern" { "&worktype=244" } else { "" };
    let loc_param = if location.trim().is_empty()
        || location.trim().eq_ignore_ascii_case("indonesia")
    {
        String::new()
    } else {
        format!("&where={}", urlencoding::encode(location.trim()))
    };
    let url = format!(
        "https://id.jobstreet.com/api/chalice-search/v4/search?siteKey=ID-Main&sourcesystem=houston&sortmode=ListedDate&keywords={}{loc_param}&page={page}&pageSize=32{work_type}",
        urlencoding::encode(query)
    );

    let res = client
        .get(&url)
        .header(ACCEPT, "application/json, text/plain, */*")
        .header(ACCEPT_LANGUAGE, "id-ID,id;q=0.9,en;q=0.8")
        .header(REFERER, "https://id.jobstreet.com/")
        .send()
        .await
        .map_err(|_| "JobStreet sementara tidak dapat diakses.".to_string())?;
    if !res.status().is_success() {
        return Err("JobStreet membatasi akses otomatis.".to_string());
    }

    let body = res
        .text()
        .await
        .map_err(|_| "JobStreet: gagal membaca respons.".to_string())?;
    let json: serde_json::Value = serde_json::from_str(&body)
        .map_err(|_| "JobStreet: format respons berubah.".to_string())?;
    let arr = json["data"].as_array().cloned().unwrap_or_default();

    let mut out = Vec::new();
    for (idx, item) in arr.into_iter().enumerate() {
        let title = item["title"].as_str().unwrap_or("").trim().to_string();
        let job_id = item["id"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() || job_id.is_empty() {
            continue;
        }
        let company = item["companyName"]
            .as_str()
            .or_else(|| item["advertiser"]["description"].as_str())
            .unwrap_or("Perusahaan")
            .to_string();
        let loc_text = item["locations"]
            .as_array()
            .and_then(|a| a.first())
            .and_then(|v| v["label"].as_str())
            .or_else(|| item["location"].as_str())
            .unwrap_or("Indonesia")
            .to_string();
        let salary = item["salaryLabel"]
            .as_str()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
        let raw_date = item["listingDate"].as_str().unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();
        let teaser = item["teaser"]
            .as_str()
            .unwrap_or("Klik untuk melihat detail lowongan JobStreet.")
            .to_string();
        let is_intern = title.to_lowercase().contains("intern")
            || title.to_lowercase().contains("magang")
            || job_type == "intern";

        out.push(JobListing {
            id: format!("js_{job_id}_{idx}"),
            title,
            company,
            location: loc_text,
            source: "JobStreet".to_string(),
            job_type: if is_intern { "Magang" } else { "Full-time" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(raw_date),
            url: format!("https://id.jobstreet.com/id/job/{job_id}"),
            snippet: teaser.chars().take(240).collect(),
            salary,
            salary_max: 0,
        });
    }
    Ok(out)
}

// 3. Kalibrr Public Search API (Indonesia & SEA)
async fn scrape_kalibrr(
    client: &reqwest::Client,
    query: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let offset = page.saturating_sub(1) * 30;
    let url = format!(
        "https://www.kalibrr.com/kjs/job_board/search?limit=30&offset={offset}&text={}&country=Indonesia",
        urlencoding::encode(query)
    );
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|e| format!("Kalibrr: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Kalibrr status {}", res.status()));
    }
    let json: serde_json::Value = res.json().await.map_err(|e| format!("Kalibrr json: {e}"))?;
    let jobs_arr = json["jobs"].as_array().cloned().unwrap_or_default();

    let mut out = Vec::new();
    for (idx, item) in jobs_arr.into_iter().enumerate() {
        let title = item["name"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() {
            continue;
        }
        let is_intern = title.to_lowercase().contains("intern")
            || title.to_lowercase().contains("magang");
        if job_type == "intern" && !is_intern {
            continue;
        }
        let company = item["company_name"]
            .as_str()
            .unwrap_or("Kalibrr Company")
            .to_string();
        let slug = item["slug"].as_str().unwrap_or("");
        let comp_code = item["company"]["code"].as_str().unwrap_or("company");
        let id_num = item["id"].as_i64().unwrap_or(idx as i64);
        let url = format!("https://www.kalibrr.com/c/{comp_code}/jobs/{id_num}/{slug}");
        let loc = item["google_location"]["address_components"]["city"]
            .as_str()
            .unwrap_or("Indonesia")
            .to_string();
        let raw_date = item["activation_date"].as_str().unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();
        let sal_max = item["maximum_salary"].as_i64().unwrap_or(0);
        let sal_min = item["base_salary"].as_i64().unwrap_or(0);
        let salary = if sal_max > 0 {
            Some(format!("Rp {} - Rp {}", sal_min, sal_max))
        } else {
            None
        };

        out.push(JobListing {
            id: format!("kal_{id_num}"),
            title,
            company,
            location: loc,
            source: "Kalibrr".to_string(),
            job_type: if is_intern { "Magang" } else { "Full-time" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(raw_date),
            url,
            snippet: strip_html(item["description"].as_str().unwrap_or(""))
                .chars()
                .take(240)
                .collect(),
            salary,
            // Konversi kasar IDR -> USD ekuivalen tahunan agar bisa di-sort setara dengan gaji global
            salary_max: if sal_max > 100_000 { (sal_max / 15_500) * 12 } else { sal_max },
        });
    }
    Ok(out)
}

// 4. Dealls Public Explore API (Magang & Fresh Graduate Indonesia)
async fn scrape_dealls(
    client: &reqwest::Client,
    query: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let emp_filter = if job_type == "intern" {
        "&employmentTypes=internship"
    } else {
        ""
    };
    let url = format!(
        "https://api.sejutacita.id/v1/explore-job/job?page={page}&sortParam=createdAt&sortBy=desc&published=true&limit=30&search={}{emp_filter}",
        urlencoding::encode(query)
    );
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .header(REFERER, "https://dealls.com/")
        .send()
        .await
        .map_err(|_| "Dealls sementara tidak dapat diakses.".to_string())?;
    if !res.status().is_success() {
        return Err("Dealls membatasi permintaan sementara.".to_string());
    }
    let body = res
        .text()
        .await
        .map_err(|_| "Dealls: gagal membaca respons.".to_string())?;
    let json: serde_json::Value = serde_json::from_str(&body)
        .map_err(|_| "Dealls: format respons tidak valid.".to_string())?;
    let arr = json["data"]["docs"]
        .as_array()
        .or_else(|| json["data"].as_array())
        .cloned()
        .unwrap_or_default();

    let mut out = Vec::new();
    for (idx, item) in arr.into_iter().enumerate() {
        let title = item["role"]
            .as_str()
            .or_else(|| item["title"].as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        if title.is_empty() {
            continue;
        }
        let company = item["company"]["name"]
            .as_str()
            .unwrap_or("Dealls Partner")
            .to_string();
        let slug = item["slug"].as_str().unwrap_or("");
        let comp_slug = item["company"]["slug"].as_str().unwrap_or("company");
        let job_url = if !slug.is_empty() {
            format!("https://dealls.com/loker/{slug}~{comp_slug}")
        } else {
            "https://dealls.com/".to_string()
        };
        let loc = item["city"]["name"]
            .as_str()
            .or_else(|| item["country"]["name"].as_str())
            .unwrap_or("Indonesia")
            .to_string();
        let emp_types = item["employmentTypes"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default()
            .to_lowercase();
        let is_intern = emp_types.contains("intern")
            || title.to_lowercase().contains("intern")
            || title.to_lowercase().contains("magang");
        let sal_min = item["salaryRange"]["start"].as_i64().unwrap_or(0);
        let sal_max = item["salaryRange"]["end"].as_i64().unwrap_or(0);
        let salary = if sal_max > 0 {
            Some(format!("Rp {} - Rp {}", sal_min, sal_max))
        } else {
            None
        };
        let raw_date = item["updatedAt"]
            .as_str()
            .or_else(|| item["createdAt"].as_str())
            .unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();

        out.push(JobListing {
            id: format!("dealls_p{page}_{idx}"),
            title,
            company,
            location: loc,
            source: "Dealls".to_string(),
            job_type: if is_intern { "Magang" } else { "Full-time" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(raw_date),
            url: job_url,
            snippet: "Lowongan terverifikasi dari Dealls Indonesia. Klik untuk membuka detail & melamar.".to_string(),
            salary,
            salary_max: if sal_max > 100_000 { (sal_max / 15_500) * 12 } else { sal_max },
        });
    }
    Ok(out)
}

// 5. Himalayas Public JSON API (Remote Global + Gaji Transparan)
async fn scrape_himalayas(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let offset = page.saturating_sub(1) * 50;
    let url = format!("https://himalayas.app/jobs/api?limit=50&offset={offset}");
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|e| format!("Himalayas: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Himalayas status {}", res.status()));
    }
    let json: serde_json::Value = res.json().await.map_err(|e| format!("Himalayas json: {e}"))?;
    let arr = json["jobs"].as_array().cloned().unwrap_or_default();

    let mut out = Vec::new();
    for (idx, item) in arr.into_iter().enumerate() {
        let title = item["title"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() {
            continue;
        }
        let cat = item["category"].as_str().unwrap_or("");
        let tags = item["tags"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        if !matches_query(&format!("{title} {cat} {tags}"), query) {
            continue;
        }
        let company = item["companyName"].as_str().unwrap_or("Remote").to_string();
        let cats = item["categories"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        let desc = strip_html(item["description"].as_str().unwrap_or(""));
        // Cocokkan judul + kategori + nama perusahaan agar tidak meleset ke kata umum di deskripsi panjang
        if !matches_query(&format!("{title} {cats} {company}"), query) {
            continue;
        }
        let is_intern = title.to_lowercase().contains("intern")
            || item["seniority"]
                .as_array()
                .map(|a| a.iter().any(|v| v.as_str().unwrap_or("").to_lowercase().contains("intern")))
                .unwrap_or(false);
        if job_type == "intern" && !is_intern {
            continue;
        }
        let locs = item["locationRestrictions"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(", "))
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Worldwide".to_string());
        if is_restricted_region(&locs, location) {
            continue;
        }
        let url = item["applicationLink"]
            .as_str()
            .or_else(|| item["guid"].as_str())
            .unwrap_or("")
            .to_string();
        if url.is_empty() {
            continue;
        }
        let min_s = item["minSalary"].as_i64().unwrap_or(0);
        let max_s = item["maxSalary"].as_i64().unwrap_or(0);
        let salary = if max_s > 0 {
            Some(format!("${min_s} - ${max_s}/yr"))
        } else {
            None
        };
        let raw_ts = item["pubDate"].as_i64().unwrap_or(0);
        let ts = if raw_ts > 0 { raw_ts.min(now_ts()) } else { 0 };
        let posted_at = if ts > 0 {
            unix_ts_to_ymd(ts)
        } else {
            "Tanpa tanggal".to_string()
        };

        out.push(JobListing {
            id: format!("him_p{page}_{idx}"),
            title,
            company,
            location: locs,
            source: "Himalayas".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at,
            posted_ts: ts,
            url,
            snippet: desc.chars().take(240).collect(),
            salary,
            salary_max: max_s,
        });
    }
    Ok(out)
}

// 6. Remotive Public JSON API
async fn scrape_remotive(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
) -> Result<Vec<JobListing>, String> {
    let url = format!(
        "https://remotive.com/api/remote-jobs?search={}&limit=50",
        urlencoding::encode(query)
    );
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|e| format!("Remotive: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Remotive status {}", res.status()));
    }
    let json: serde_json::Value = res.json().await.map_err(|e| format!("Remotive json: {e}"))?;
    let arr = json["jobs"].as_array().cloned().unwrap_or_default();

    let mut out = Vec::new();
    for item in arr {
        let title = item["title"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() {
            continue;
        }
        let cat = item["category"].as_str().unwrap_or("");
        let tags = item["tags"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        if !matches_query(&format!("{title} {cat} {tags}"), query) {
            continue;
        }
        let loc = item["candidate_required_location"]
            .as_str()
            .filter(|s| !s.is_empty())
            .unwrap_or("Worldwide")
            .to_string();
        if is_restricted_region(&loc, location) {
            continue;
        }
        let is_intern = title.to_lowercase().contains("intern")
            || item["job_type"].as_str().unwrap_or("").to_lowercase().contains("intern");
        if job_type == "intern" && !is_intern {
            continue;
        }
        let sal_str = item["salary"]
            .as_str()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());
        let raw_date = item["publication_date"].as_str().unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();

        out.push(JobListing {
            id: format!("rem_{}", item["id"].as_i64().unwrap_or(0)),
            title,
            company: item["company_name"].as_str().unwrap_or("Remote").to_string(),
            location: loc,
            source: "Remotive".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(raw_date),
            url: item["url"].as_str().unwrap_or("").to_string(),
            snippet: strip_html(item["description"].as_str().unwrap_or(""))
                .chars()
                .take(240)
                .collect(),
            salary: sal_str,
            salary_max: 0,
        });
    }
    Ok(out)
}

// 7. Jobicy Public JSON API
async fn scrape_jobicy(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
) -> Result<Vec<JobListing>, String> {
    let first_word = query.split_whitespace().next().unwrap_or("engineer");
    let url = format!(
        "https://jobicy.com/api/v2/remote-jobs?count=50&tag={}",
        urlencoding::encode(first_word)
    );
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|e| format!("Jobicy: {e}"))?;
    if !res.status().is_success() {
        return Err(format!("Jobicy status {}", res.status()));
    }
    let json: serde_json::Value = res.json().await.map_err(|e| format!("Jobicy json: {e}"))?;
    let arr = json["jobs"].as_array().cloned().unwrap_or_default();

    let mut out = Vec::new();
    for item in arr {
        let title = item["jobTitle"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() {
            continue;
        }
        let industry = item["jobIndustry"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        let excerpt = strip_html(item["jobExcerpt"].as_str().unwrap_or(""));
        // Jobicy sering mengembalikan lowongan default saat tag tidak dikenal -> wajib filter ketat!
        if !matches_query(&format!("{title} {industry} {excerpt}"), query) {
            continue;
        }
        let loc = item["jobGeo"]
            .as_str()
            .filter(|s| !s.is_empty())
            .unwrap_or("Worldwide")
            .to_string();
        if is_restricted_region(&loc, location) {
            continue;
        }
        let is_intern = title.to_lowercase().contains("intern")
            || item["jobLevel"].as_str().unwrap_or("").to_lowercase().contains("intern");
        if job_type == "intern" && !is_intern {
            continue;
        }
        let sal_max = item["annualSalaryMax"].as_i64().unwrap_or(0);
        let sal_min = item["annualSalaryMin"].as_i64().unwrap_or(0);
        let salary = if sal_max > 0 {
            Some(format!("${sal_min} - ${sal_max}/yr"))
        } else {
            None
        };
        let raw_date = item["pubDate"].as_str().unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();

        out.push(JobListing {
            id: format!("jby_{}", item["id"].as_i64().unwrap_or(0)),
            title,
            company: item["companyName"].as_str().unwrap_or("Remote").to_string(),
            location: loc,
            source: "Jobicy".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(raw_date),
            url: item["url"].as_str().unwrap_or("").to_string(),
            snippet: strip_html(item["jobExcerpt"].as_str().unwrap_or(""))
                .chars()
                .take(240)
                .collect(),
            salary,
            salary_max: sal_max,
        });
    }
    Ok(out)
}

// 8. RemoteOK Public JSON API (safe text decode)
async fn scrape_remoteok(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
) -> Result<Vec<JobListing>, String> {
    let res = client
        .get("https://remoteok.com/api")
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|_| "RemoteOK sementara tidak merespons.".to_string())?;
    if !res.status().is_success() {
        return Err("RemoteOK membatasi permintaan sementara.".to_string());
    }
    let body = res
        .text()
        .await
        .map_err(|_| "RemoteOK: gagal membaca respons.".to_string())?;
    if !body.trim_start().starts_with('[') {
        return Err("RemoteOK sementara tidak mengembalikan JSON.".to_string());
    }
    let items: Vec<serde_json::Value> = serde_json::from_str(&body)
        .map_err(|_| "RemoteOK: respons tidak dapat diparse.".to_string())?;

    let mut out = Vec::new();
    for item in items.into_iter().skip(1) {
        let title = item["position"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() {
            continue;
        }
        let company = item["company"].as_str().unwrap_or("Remote").to_string();
        let tags = item["tags"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        let desc = strip_html(item["description"].as_str().unwrap_or(""));
        if !matches_query(&format!("{title} {tags} {company}"), query) {
            continue;
        }
        let is_intern = title.to_lowercase().contains("intern");
        if job_type == "intern" && !is_intern {
            continue;
        }
        let loc = item["location"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or("Worldwide")
            .to_string();
        if is_restricted_region(&loc, location) {
            continue;
        }
        let job_url = item["url"]
            .as_str()
            .map(|u| if u.starts_with("http") { u.to_string() } else { format!("https://remoteok.com{u}") })
            .unwrap_or_default();
        if job_url.is_empty() {
            continue;
        }
        let sal_min = item["salary_min"].as_i64().unwrap_or(0);
        let sal_max = item["salary_max"].as_i64().unwrap_or(0);
        let salary = if sal_max > 0 {
            Some(format!("${sal_min} - ${sal_max}/yr"))
        } else {
            None
        };
        let date_str = item["date"].as_str().unwrap_or("").chars().take(10).collect::<String>();

        out.push(JobListing {
            id: format!("rok_{}", item["id"].as_str().unwrap_or(&out.len().to_string())),
            title,
            company,
            location: loc,
            source: "RemoteOK".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: item["epoch"].as_i64().unwrap_or_else(|| parse_iso_ts(&date_str)),
            url: job_url,
            snippet: desc.chars().take(240).collect(),
            salary,
            salary_max: sal_max,
        });
        if out.len() >= 40 {
            break;
        }
    }
    Ok(out)
}

// 9. Arbeitnow Public JSON API (Pekerjaan & Magang Tech/Remote)
async fn scrape_arbeitnow(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let url = format!("https://www.arbeitnow.com/api/job-board-api?page={page}");
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|_| "Arbeitnow sementara tidak merespons.".to_string())?;
    if !res.status().is_success() {
        return Err(format!("Arbeitnow status {}", res.status()));
    }
    let json: serde_json::Value = res
        .json()
        .await
        .map_err(|_| "Arbeitnow: gagal memparse JSON.".to_string())?;
    let arr = json["data"].as_array().cloned().unwrap_or_default();

    let mut out = Vec::new();
    for (idx, item) in arr.into_iter().enumerate() {
        let title = item["title"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() {
            continue;
        }
        let company = item["company_name"].as_str().unwrap_or("Company").to_string();
        let tags = item["tags"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        let job_types = item["job_types"]
            .as_array()
            .map(|a| a.iter().filter_map(|v| v.as_str()).collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        if !matches_query(&format!("{title} {tags} {company}"), query) {
            continue;
        }
        let is_intern = title.to_lowercase().contains("intern")
            || title.to_lowercase().contains("working student")
            || job_types.to_lowercase().contains("intern")
            || job_types.to_lowercase().contains("student");
        if job_type == "intern" && !is_intern {
            continue;
        }
        let remote = item["remote"].as_bool().unwrap_or(false);
        let loc = item["location"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or(if remote { "Remote" } else { "Global" })
            .to_string();
        if !remote && is_restricted_region(&loc, location) {
            continue;
        }
        let job_url = item["url"].as_str().unwrap_or("").to_string();
        if job_url.is_empty() {
            continue;
        }
        let raw_ts = item["created_at"].as_i64().unwrap_or(0);
        let ts = if raw_ts > 0 { raw_ts.min(now_ts()) } else { 0 };
        let desc = strip_html(item["description"].as_str().unwrap_or(""));

        out.push(JobListing {
            id: format!("arb_p{page}_{idx}"),
            title,
            company,
            location: if remote { format!("{loc} (Remote)") } else { loc },
            source: "Arbeitnow".to_string(),
            job_type: if is_intern {
                "Magang"
            } else if remote {
                "Remote"
            } else {
                "Full-time"
            }
            .to_string(),
            posted_at: if ts > 0 { unix_ts_to_ymd(ts) } else { "Tanpa tanggal".to_string() },
            posted_ts: ts,
            url: job_url,
            snippet: desc.chars().take(240).collect(),
            salary: None,
            salary_max: 0,
        });
        if out.len() >= 35 {
            break;
        }
    }
    Ok(out)
}

// 10. Working Nomads Public JSON API (Remote Tech & Magang Global)
async fn scrape_working_nomads(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
) -> Result<Vec<JobListing>, String> {
    let res = client
        .get("https://www.workingnomads.com/api/exposed_jobs/")
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|_| "Working Nomads sementara tidak merespons.".to_string())?;
    if !res.status().is_success() {
        return Err(format!("Working Nomads status {}", res.status()));
    }
    let arr: Vec<serde_json::Value> = res
        .json()
        .await
        .map_err(|_| "Working Nomads: gagal memparse JSON.".to_string())?;

    let mut out = Vec::new();
    for (idx, item) in arr.into_iter().enumerate() {
        let title = item["title"].as_str().unwrap_or("").trim().to_string();
        if title.is_empty() {
            continue;
        }
        let company = item["company_name"].as_str().unwrap_or("Remote").to_string();
        let cat = item["category_name"].as_str().unwrap_or("");
        let tags = item["tags"].as_str().unwrap_or("");
        if !matches_query(&format!("{title} {cat} {tags} {company}"), query) {
            continue;
        }
        let is_intern = title.to_lowercase().contains("intern")
            || tags.to_lowercase().contains("intern");
        if job_type == "intern" && !is_intern {
            continue;
        }
        let loc = item["location"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or("Worldwide")
            .to_string();
        if is_restricted_region(&loc, location) {
            continue;
        }
        let job_url = item["url"].as_str().unwrap_or("").to_string();
        if job_url.is_empty() {
            continue;
        }
        let raw_date = item["pub_date"].as_str().unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();
        let desc = strip_html(item["description"].as_str().unwrap_or(""));

        out.push(JobListing {
            id: format!("wn_{idx}"),
            title,
            company,
            location: loc,
            source: "Working Nomads".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str },
            posted_ts: parse_iso_ts(raw_date),
            url: job_url,
            snippet: desc.chars().take(240).collect(),
            salary: None,
            salary_max: 0,
        });
        if out.len() >= 35 {
            break;
        }
    }
    Ok(out)
}

fn is_generic_scholarship_query(query: &str) -> bool {
    let q = query.trim().to_lowercase();
    q.is_empty()
        || q == "beasiswa"
        || q == "scholarship"
        || q == "magang"
        || q == "intern"
        || q == "beasiswa magang"
        || q == "beasiswa & magang"
}

// 11. Beasiswa.id (WordPress REST API — Beasiswa Indonesia & Luar Negeri)
async fn scrape_beasiswa_id(
    client: &reqwest::Client,
    query: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let search_param = if is_generic_scholarship_query(query) {
        String::new()
    } else {
        format!("&search={}", urlencoding::encode(query.trim()))
    };
    let url = format!(
        "https://beasiswa.id/wp-json/wp/v2/posts?per_page=25&page={page}{search_param}"
    );
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|_| "Beasiswa.id sementara tidak merespons.".to_string())?;
    if !res.status().is_success() {
        return Err(format!("Beasiswa.id status {}", res.status()));
    }
    let arr: Vec<serde_json::Value> = res
        .json()
        .await
        .map_err(|_| "Beasiswa.id: gagal memparse JSON.".to_string())?;

    let mut out = Vec::new();
    for item in arr {
        let title = strip_html(item["title"]["rendered"].as_str().unwrap_or(""));
        if title.is_empty() {
            continue;
        }
        let job_url = item["link"].as_str().unwrap_or("").to_string();
        if job_url.is_empty() {
            continue;
        }
        let raw_date = item["date_gmt"]
            .as_str()
            .or_else(|| item["date"].as_str())
            .unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();
        let excerpt = strip_html(item["excerpt"]["rendered"].as_str().unwrap_or(""));
        let is_intern = title.to_lowercase().contains("magang")
            || title.to_lowercase().contains("intern");

        out.push(JobListing {
            id: format!("bid_{}", item["id"].as_i64().unwrap_or(0)),
            title,
            company: "Beasiswa.id".to_string(),
            location: "Indonesia / Global".to_string(),
            source: "Beasiswa.id".to_string(),
            job_type: if is_intern { "Magang" } else { "Beasiswa" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str },
            posted_ts: parse_iso_ts(raw_date),
            url: job_url,
            snippet: excerpt.chars().take(240).collect(),
            salary: None,
            salary_max: 0,
        });
    }
    Ok(out)
}

// 12. Opportunities For Youth (WordPress REST API — Beasiswa, Fellowship & Magang Global)
async fn scrape_opportunities_for_youth(
    client: &reqwest::Client,
    query: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let search_param = if is_generic_scholarship_query(query) {
        if job_type == "intern" {
            "&search=internship".to_string()
        } else {
            String::new()
        }
    } else {
        format!("&search={}", urlencoding::encode(query.trim()))
    };
    let url = format!(
        "https://opportunitiesforyouth.org/wp-json/wp/v2/posts?per_page=25&page={page}{search_param}"
    );
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|_| "OpportunitiesForYouth sementara tidak merespons.".to_string())?;
    if !res.status().is_success() {
        return Err(format!("OpportunitiesForYouth status {}", res.status()));
    }
    let arr: Vec<serde_json::Value> = res
        .json()
        .await
        .map_err(|_| "OpportunitiesForYouth: gagal memparse JSON.".to_string())?;

    let mut out = Vec::new();
    for item in arr {
        let title = strip_html(item["title"]["rendered"].as_str().unwrap_or(""));
        if title.is_empty() {
            continue;
        }
        let job_url = item["link"].as_str().unwrap_or("").to_string();
        if job_url.is_empty() {
            continue;
        }
        let raw_date = item["date_gmt"]
            .as_str()
            .or_else(|| item["date"].as_str())
            .unwrap_or("");
        let date_str = raw_date.chars().take(10).collect::<String>();
        let excerpt = strip_html(item["excerpt"]["rendered"].as_str().unwrap_or(""));
        let lower = title.to_lowercase();
        let is_intern = lower.contains("intern") || lower.contains("trainee");
        if job_type == "intern" && !is_intern {
            continue;
        }

        out.push(JobListing {
            id: format!("ofy_{}", item["id"].as_i64().unwrap_or(0)),
            title,
            company: "Opportunities For Youth".to_string(),
            location: "Global / Internasional".to_string(),
            source: "OpportunitiesForYouth".to_string(),
            job_type: if is_intern { "Magang" } else { "Beasiswa" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str },
            posted_ts: parse_iso_ts(raw_date),
            url: job_url,
            snippet: excerpt.chars().take(240).collect(),
            salary: None,
            salary_max: 0,
        });
    }
    Ok(out)
}

// 13. YouthOp (Public JSON API — Beasiswa, Grant, Fellowship & Magang Global)
async fn scrape_youthop(
    client: &reqwest::Client,
    query: &str,
    job_type: &str,
    page: u32,
) -> Result<Vec<JobListing>, String> {
    let search_param = if is_generic_scholarship_query(query) {
        if job_type == "intern" {
            "&search=internship".to_string()
        } else {
            String::new()
        }
    } else {
        format!("&search={}", urlencoding::encode(query.trim()))
    };
    let url = format!(
        "https://www.youthop.com/wp-json/wp/v2/posts?per_page=25&page={page}{search_param}"
    );
    let res = client
        .get(&url)
        .header(ACCEPT, "application/json")
        .send()
        .await
        .map_err(|_| "YouthOp sementara tidak merespons.".to_string())?;
    if !res.status().is_success() {
        return Err(format!("YouthOp status {}", res.status()));
    }
    let arr: Vec<serde_json::Value> = res
        .json()
        .await
        .map_err(|_| "YouthOp: gagal memparse JSON.".to_string())?;

    let mut out = Vec::new();
    for (idx, item) in arr.into_iter().enumerate() {
        let title_raw = item["title"]
            .as_str()
            .or_else(|| item["title"]["rendered"].as_str())
            .unwrap_or("");
        let title = strip_html(title_raw);
        if title.is_empty() {
            continue;
        }
        // Saring arsip lama (mis. "2019", "2020", "2021", "2022", "2023", "2024")
        if ["2018", "2019", "2020", "2021", "2022", "2023", "2024"]
            .iter()
            .any(|yr| title.contains(yr))
        {
            continue;
        }
        let id_num = item["id"].as_i64().unwrap_or(idx as i64);
        let job_url = item["link"]
            .as_str()
            .filter(|s| !s.is_empty())
            .map(String::from)
            .unwrap_or_else(|| format!("https://www.youthop.com/?p={id_num}"));
        let region = item["region"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .unwrap_or("Global")
            .to_string();
        let cat = item["category"].as_str().unwrap_or("Scholarship / Opportunity");
        let deadline = item["deadline"].as_str().unwrap_or("").trim();
        let lower = format!("{title} {cat}").to_lowercase();
        let is_intern = lower.contains("intern") || lower.contains("fellowship");
        if job_type == "intern" && !is_intern {
            continue;
        }
        // Jika YouthOp tidak mengirim field date, beri timestamp 0 agar tidak menyalip lowongan bertanggal asli
        let ts = item["date_gmt"]
            .as_str()
            .or_else(|| item["date"].as_str())
            .map(parse_iso_ts)
            .unwrap_or(0);

        out.push(JobListing {
            id: format!("yop_{id_num}"),
            title,
            company: format!("YouthOp · {cat}"),
            location: region,
            source: "YouthOp".to_string(),
            job_type: if is_intern { "Magang" } else { "Beasiswa" }.to_string(),
            posted_at: if !deadline.is_empty() {
                format!("Deadline: {deadline}")
            } else if ts > 0 {
                unix_ts_to_ymd(ts)
            } else {
                "Info Beasiswa".to_string()
            },
            posted_ts: ts,
            url: job_url,
            snippet: format!("Kategori: {cat}. Klik untuk membuka info pendaftaran lengkap di YouthOp."),
            salary: None,
            salary_max: 0,
        });
    }
    Ok(out)
}

#[tauri::command]
pub async fn search_jobs(
    query: String,
    location: String,
    job_type: String,
    portals: Vec<String>,
    page: Option<u32>,
) -> Result<JobSearchResponse, String> {
    let client = build_client()?;
    let page_num = page.unwrap_or(1).max(1);
    let api_query = expand_search_query_for_api(&query);
    let active: std::collections::HashSet<String> =
        portals.into_iter().map(|p| p.to_lowercase()).collect();
    let all = active.is_empty() || active.contains("all");
    let only_scholarship = job_type == "scholarship" || active.contains("beasiswa") || active.contains("scholarship");

    let mut jobs = Vec::new();
    let mut warnings = Vec::new();

    // Jalankan seluruh scraper aktif secara paralel agar cepat dan hasil langsung melimpah
    let mut handles: Vec<tauri::async_runtime::JoinHandle<Result<Vec<JobListing>, String>>> =
        Vec::new();

    if !only_scholarship && (all || active.contains("linkedin")) {
        let c = client.clone();
        let q = api_query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_linkedin(&c, &q, &l, &jt, page_num).await
        }));
    }
    if !only_scholarship && (all || active.contains("dealls") || active.contains("indonesia")) {
        let c = client.clone();
        let q = api_query.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_dealls(&c, &q, &jt, page_num).await
        }));
    }
    if !only_scholarship && (all || active.contains("kalibrr") || active.contains("indonesia")) {
        let c = client.clone();
        let q = api_query.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_kalibrr(&c, &q, &jt, page_num).await
        }));
    }
    if !only_scholarship && (all || active.contains("jobstreet") || active.contains("indonesia")) {
        let c = client.clone();
        let q = api_query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_jobstreet(&c, &q, &l, &jt, page_num).await
        }));
    }
    if !only_scholarship && (all || active.contains("himalayas") || active.contains("remote")) {
        let c = client.clone();
        let q = query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_himalayas(&c, &q, &l, &jt, page_num).await
        }));
    }
    if !only_scholarship && (all || active.contains("arbeitnow") || active.contains("remote")) {
        let c = client.clone();
        let q = query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_arbeitnow(&c, &q, &l, &jt, page_num).await
        }));
    }
    if !only_scholarship && page_num == 1 && (all || active.contains("workingnomads") || active.contains("remote")) {
        let c = client.clone();
        let q = query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_working_nomads(&c, &q, &l, &jt).await
        }));
    }
    if !only_scholarship && page_num == 1 && (all || active.contains("remotive") || active.contains("remote")) {
        let c = client.clone();
        let q = api_query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_remotive(&c, &q, &l, &jt).await
        }));
    }
    if !only_scholarship && page_num == 1 && (all || active.contains("jobicy") || active.contains("remote")) {
        let c = client.clone();
        let q = api_query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_jobicy(&c, &q, &l, &jt).await
        }));
    }
    if !only_scholarship && page_num == 1 && (all || active.contains("remoteok") || active.contains("remote")) {
        let c = client.clone();
        let q = query.clone();
        let l = location.clone();
        let jt = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_remoteok(&c, &q, &l, &jt).await
        }));
    }
    // 3 Portal Beasiswa & Magang (Beasiswa.id, OpportunitiesForYouth, YouthOp)
    let want_beasiswa = only_scholarship || all || job_type == "intern" || active.contains("beasiswa");
    if want_beasiswa {
        if job_type != "intern" {
            let c = client.clone();
            let q = query.clone();
            handles.push(tauri::async_runtime::spawn(async move {
                scrape_beasiswa_id(&c, &q, page_num).await
            }));
        }
        let c2 = client.clone();
        let q2 = query.clone();
        let jt2 = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_opportunities_for_youth(&c2, &q2, &jt2, page_num).await
        }));
        let c3 = client.clone();
        let q3 = query.clone();
        let jt3 = job_type.clone();
        handles.push(tauri::async_runtime::spawn(async move {
            scrape_youthop(&c3, &q3, &jt3, page_num).await
        }));
    }

    let mut seen_urls = std::collections::HashSet::new();
    for handle in handles {
        match handle.await {
            Ok(Ok(list)) => {
                for job in list {
                    if seen_urls.insert(job.url.clone()) {
                        jobs.push(job);
                    }
                }
            }
            Ok(Err(err)) => warnings.push(err),
            Err(_) => {}
        }
    }

    // Default urutan backend: paling terbaru lintas seluruh portal
    jobs.sort_by(|a, b| b.posted_ts.cmp(&a.posted_ts));

    // Jika sudah banyak lowongan yang berhasil ditarik, hanya tampilkan peringatan LinkedIn (jika ada)
    // agar layar tidak penuh pesan teknis portal sekunder.
    let final_warnings = if !jobs.is_empty() {
        warnings
            .into_iter()
            .filter(|w| w.to_lowercase().contains("linkedin"))
            .collect()
    } else {
        warnings
    };

    let has_more = !jobs.is_empty();
    Ok(JobSearchResponse {
        jobs,
        warnings: final_warnings,
        has_more,
    })
}

#[tauri::command]
pub async fn fetch_job_detail(url: String, source: String) -> Result<String, String> {
    let client = build_client()?;
    let target_url = if source.eq_ignore_ascii_case("linkedin") {
        let digits: String = url
            .split('-')
            .last()
            .unwrap_or("")
            .chars()
            .take_while(|c| c.is_ascii_digit())
            .collect();
        if !digits.is_empty() {
            format!("https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/{digits}")
        } else {
            url.clone()
        }
    } else {
        url.clone()
    };

    let res = client
        .get(&target_url)
        .header(ACCEPT, "text/html,application/xhtml+xml")
        .header(ACCEPT_LANGUAGE, "id-ID,id;q=0.9,en;q=0.8")
        .send()
        .await
        .map_err(|e| format!("Gagal memuat halaman: {e}"))?;

    if !res.status().is_success() {
        return Err(format!("Status {}", res.status()));
    }

    let html = res.text().await.map_err(|e| format!("Gagal baca HTML: {e}"))?;
    let doc = Html::parse_document(&html);

    let selectors = [
        "div.show-more-less-html__markup",
        "div[data-automation='jobAdDetails']",
        "div.description__text",
        "main",
        "article",
    ];

    for sel_str in selectors {
        if let Ok(sel) = Selector::parse(sel_str) {
            if let Some(el) = doc.select(&sel).next() {
                let text = el
                    .text()
                    .map(|t| t.trim())
                    .filter(|t| !t.is_empty())
                    .collect::<Vec<_>>()
                    .join("\n");
                if text.len() > 80 {
                    return Ok(text);
                }
            }
        }
    }

    Err("Detail JD butuh login. Gunakan 'Buka Link Asli'.".to_string())
}

#[tauri::command]
pub fn open_external_url(url: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("cmd")
            .args(["/C", "start", "", &url])
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&url)
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
    }
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&url)
            .spawn()
            .map_err(|e| format!("Gagal membuka browser: {e}"))?;
    }
    Ok(())
}
