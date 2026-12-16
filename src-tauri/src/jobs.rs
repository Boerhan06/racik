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

fn parse_iso_ts(date_str: &str) -> i64 {
    // Parse YYYY-MM-DD sederhana ke estimasi timestamp detik untuk sorting
    let parts: Vec<&str> = date_str.get(0..10).unwrap_or("").split('-').collect();
    if parts.len() == 3 {
        if let (Ok(y), Ok(m), Ok(d)) = (
            parts[0].parse::<i64>(),
            parts[1].parse::<i64>(),
            parts[2].parse::<i64>(),
        ) {
            return (y - 1970) * 31_536_000 + (m - 1) * 2_592_000 + d * 86_400;
        }
    }
    now_ts() - 86_400
}

// 1. PRIORITAS UTAMA: LinkedIn (paginated start=0, 25, 50...) dengan auto-retry 429 & fallback
async fn scrape_linkedin(
    client: &reqwest::Client,
    query: &str,
    location: &str,
    job_type: &str,
    page: u32,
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
    let start = page.saturating_sub(1) * 25;
    let guest_url = format!(
        "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords={}&location={}{}&start={}",
        urlencoding::encode(query),
        urlencoding::encode(loc),
        f_jt,
        start
    );
    let fallback_url = format!(
        "https://www.linkedin.com/jobs/search?keywords={}&location={}{}&position=1&pageNum={}",
        urlencoding::encode(query),
        urlencoding::encode(loc),
        f_jt,
        page.saturating_sub(1)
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
        let posted_ts = time_el
            .and_then(|el| el.value().attr("datetime"))
            .map(parse_iso_ts)
            .unwrap_or_else(|| now_ts() - (idx as i64) * 3600);

        let is_intern = title.to_lowercase().contains("intern")
            || title.to_lowercase().contains("magang")
            || job_type == "intern";

        out.push(JobListing {
            id: format!("li_p{page}_{idx}"),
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
        "https://id.jobstreet.com/api/chalice-search/v4/search?siteKey=ID-Main&sourcesystem=houston&keywords={}{loc_param}&page={page}&pageSize=18{work_type}",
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
        let date_str = item["listingDate"]
            .as_str()
            .unwrap_or("")
            .chars()
            .take(10)
            .collect::<String>();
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
            posted_ts: parse_iso_ts(&date_str),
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
    let offset = page.saturating_sub(1) * 15;
    let url = format!(
        "https://www.kalibrr.com/kjs/job_board/search?limit=15&offset={offset}&text={}&country=Indonesia",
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
        let date_str = item["activation_date"]
            .as_str()
            .unwrap_or("")
            .chars()
            .take(10)
            .collect::<String>();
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
            posted_ts: parse_iso_ts(&date_str),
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
        "https://api.sejutacita.id/v1/explore-job/job?page={page}&sortParam=mostRelevant&sortBy=asc&published=true&limit=18&search={}{emp_filter}",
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
        let date_str = item["updatedAt"]
            .as_str()
            .or_else(|| item["createdAt"].as_str())
            .unwrap_or("")
            .chars()
            .take(10)
            .collect::<String>();

        out.push(JobListing {
            id: format!("dealls_p{page}_{idx}"),
            title,
            company,
            location: loc,
            source: "Dealls".to_string(),
            job_type: if is_intern { "Magang" } else { "Full-time" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(&date_str),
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
    let offset = page.saturating_sub(1) * 20;
    let url = format!("https://himalayas.app/jobs/api?limit=20&offset={offset}");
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
        let ts = item["pubDate"].as_i64().unwrap_or_else(now_ts);

        out.push(JobListing {
            id: format!("him_p{page}_{idx}"),
            title,
            company,
            location: locs,
            source: "Himalayas".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at: "Terbaru".to_string(),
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
        "https://remotive.com/api/remote-jobs?search={}&limit=20",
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
        let date_str = item["publication_date"]
            .as_str()
            .unwrap_or("")
            .chars()
            .take(10)
            .collect::<String>();

        out.push(JobListing {
            id: format!("rem_{}", item["id"].as_i64().unwrap_or(0)),
            title,
            company: item["company_name"].as_str().unwrap_or("Remote").to_string(),
            location: loc,
            source: "Remotive".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(&date_str),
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
        "https://jobicy.com/api/v2/remote-jobs?count=20&tag={}",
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
        let date_str = item["pubDate"]
            .as_str()
            .unwrap_or("")
            .chars()
            .take(10)
            .collect::<String>();

        out.push(JobListing {
            id: format!("jby_{}", item["id"].as_i64().unwrap_or(0)),
            title,
            company: item["companyName"].as_str().unwrap_or("Remote").to_string(),
            location: loc,
            source: "Jobicy".to_string(),
            job_type: if is_intern { "Magang" } else { "Remote" }.to_string(),
            posted_at: if date_str.is_empty() { "Terbaru".to_string() } else { date_str.clone() },
            posted_ts: parse_iso_ts(&date_str),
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
        if out.len() >= 15 {
            break;
        }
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

    let mut jobs = Vec::new();
    let mut warnings = Vec::new();

    // 1. PRIORITAS UTAMA: LinkedIn selalu diambil lebih dulu
    if all || active.contains("linkedin") {
        match scrape_linkedin(&client, &api_query, &location, &job_type, page_num).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }

    // 2. Portal Indonesia (Dealls, Kalibrr, JobStreet)
    if all || active.contains("dealls") || active.contains("indonesia") {
        match scrape_dealls(&client, &api_query, &job_type, page_num).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }
    if all || active.contains("kalibrr") || active.contains("indonesia") {
        match scrape_kalibrr(&client, &api_query, &job_type, page_num).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }
    if all || active.contains("jobstreet") || active.contains("indonesia") {
        match scrape_jobstreet(&client, &api_query, &location, &job_type, page_num).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }

    // 3. Portal Remote Global (Himalayas, Remotive, Jobicy, RemoteOK)
    if all || active.contains("himalayas") || active.contains("remote") {
        match scrape_himalayas(&client, &query, &location, &job_type, page_num).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }
    if page_num == 1 && (all || active.contains("remotive") || active.contains("remote")) {
        match scrape_remotive(&client, &api_query, &location, &job_type).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }
    if page_num == 1 && (all || active.contains("jobicy") || active.contains("remote")) {
        match scrape_jobicy(&client, &api_query, &location, &job_type).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }
    if page_num == 1 && (all || active.contains("remoteok") || active.contains("remote")) {
        match scrape_remoteok(&client, &query, &location, &job_type).await {
            Ok(mut list) => jobs.append(&mut list),
            Err(err) => warnings.push(err),
        }
    }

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
