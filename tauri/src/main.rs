// tauri/src/main.rs
#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

use std::{collections::HashMap, sync::Arc, time::{Duration, Instant, SystemTime, UNIX_EPOCH}};
use once_cell::sync::Lazy;
use parking_lot::Mutex;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use base64::{engine::general_purpose as b64, Engine as _};
use futures_util::{future::{AbortHandle, Abortable}, StreamExt};
use tokio::io::AsyncWriteExt;

use reqwest::{Client, Method, Version};
use reqwest::cookie::Jar;
use reqwest::header::CONTENT_TYPE;
use reqwest::redirect::Policy;

fn ct_is_text(ct: &str) -> bool {
  let ct = ct.to_ascii_lowercase();
  ct.starts_with("text/")
    || ct.contains("+json")
    || ct.contains("/json")
    || ct.contains("javascript")
    || ct.contains("/xml")
    || ct.contains("application/graphql")
}

fn ct_is_image(ct: &str) -> bool {
  let ct = ct.to_ascii_lowercase();
  ct.starts_with("image/")
}

static INFLIGHT: Lazy<Mutex<HashMap<String, AbortHandle>>> =
    Lazy::new(|| Mutex::new(HashMap::new()));

static COOKIE_JARS: Lazy<Mutex<HashMap<String, Arc<Jar>>>> =
    Lazy::new(|| Mutex::new(HashMap::new()));

#[derive(Debug, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
enum ProxyCfg {
  #[serde(rename = "env")]
  Env,
  #[serde(rename = "custom")]
  Custom { url: String },
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MtlsCfg {
  ca_pem: Option<String>,
  client_cert_pem: Option<String>,
  client_key_pem: Option<String>,
}

// -------------------- Shared K/V --------------------
#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct KV {
  key: String,
  value: String,
  #[serde(default)]
  enabled: Option<bool>,
}

// -------------------- Rich bodies --------------------
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawBody {
  #[serde(rename = "contentType")]
  content_type: String,
  text: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MpFile {
  #[serde(rename = "id")]
  _id: Option<String>, // only for UI identity
  field: String,
  #[serde(rename = "fileName")]
  file_name: Option<String>,
  #[serde(rename = "contentType")]
  content_type: Option<String>,
  base64: Option<String>,
  #[serde(default)]
  enabled: Option<bool>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MultipartBody {
  fields: Vec<KV>,
  files: Vec<MpFile>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct GraphQLBody {
  query: String,
  variables: String, // JSON string
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct BinaryBody {
  #[serde(rename = "fileName")]
  _file_name: Option<String>, // optional; not required for raw bodies
  #[serde(rename = "contentType")]
  content_type: Option<String>,
  base64: Option<String>,
}

// -------------------- Request / Response --------------------
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RequestInput {
  method: String,
  url: String,
  headers: Vec<KV>,
  params: Vec<KV>,
  body_kind: String,

  // legacy/simple
  body: Option<String>, // used for JSON/Text

  // rich
  raw: Option<RawBody>,               // Text
  form: Option<Vec<KV>>,              // x-www-form-urlencoded
  multipart: Option<MultipartBody>,   // multipart/form-data
  graphql: Option<GraphQLBody>,       // GraphQL
  binary: Option<BinaryBody>,         // Binary

  // knobs
  timeout_ms: Option<u64>,
  follow_redirects: Option<bool>,
  max_preview_bytes: Option<usize>,

  proxy: Option<ProxyCfg>,
  mtls: Option<MtlsCfg>,
  use_cookie_jar: Option<bool>,
  cookie_scope: Option<String>,
  pin_spki_sha256: Option<Vec<String>>,
  request_id: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct HeaderOut {
  key: String,
  value: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct ResponseOutput {
  ok: bool,
  status: u16,
  status_text: String,
  duration_ms: u128,
  size_bytes: usize,
  headers: Vec<HeaderOut>,
  body: String,
  error: Option<String>,

  // extras (optional)
  #[serde(skip_serializing_if = "Option::is_none")]
  http_version: Option<String>,
  #[serde(skip_serializing_if = "Option::is_none")]
  body_truncated: Option<bool>,
  #[serde(skip_serializing_if = "Option::is_none")]
  body_path: Option<String>,
  #[serde(skip_serializing_if = "Option::is_none")]
  content_type: Option<String>,
  #[serde(skip_serializing_if = "Option::is_none")]
  preview_base64: Option<String>,
  #[serde(skip_serializing_if = "Option::is_none")]
  preview_is_text: Option<bool>,
}

fn has_content_type(headers: &[KV]) -> bool {
  headers
    .iter()
    .filter(|h| h.enabled.unwrap_or(true))
    .any(|h| h.key.eq_ignore_ascii_case("content-type"))
}

fn get_cookie_jar(scope: &str) -> Arc<Jar> {
  let mut map = COOKIE_JARS.lock();
  map.entry(scope.to_string())
     .or_insert_with(|| Arc::new(Jar::default()))
     .clone()
}

fn build_client(req: &RequestInput) -> Result<Client, String> {
  let mut builder = reqwest::Client::builder()
      .user_agent("Invar/0.1 (+https://example.com)")
      .http2_adaptive_window(true);

  // timeouts & redirects
  if let Some(ms) = req.timeout_ms {
    builder = builder.timeout(Duration::from_millis(ms));
  }
  builder = match req.follow_redirects {
    Some(false) => builder.redirect(Policy::none()),
    _ => builder.redirect(Policy::limited(10)),
  };

  // proxy
  if let Some(proxy) = &req.proxy {
    match proxy {
      ProxyCfg::Env => {
        // reqwest uses system/env proxies by default
      }
      ProxyCfg::Custom { url } => {
        builder = builder.proxy(reqwest::Proxy::all(url).map_err(|e| e.to_string())?);
      }
    }
  }

  // mTLS
  if let Some(m) = &req.mtls {
    if let Some(ca_pem) = &m.ca_pem {
      let cert = reqwest::Certificate::from_pem(ca_pem.as_bytes()).map_err(|e| e.to_string())?;
      builder = builder.add_root_certificate(cert);
    }
    let (cert_pem, key_pem) = (m.client_cert_pem.as_deref(), m.client_key_pem.as_deref());
    if let Some(cert) = cert_pem {
      // If a separate key is provided, append; else assume single PEM contains both
      let pem = if let Some(key) = key_pem {
        let mut s = String::new();
        s.push_str(cert);
        s.push('\n');
        s.push_str(key);
        s
      } else {
        cert.to_string()
      };
      let id = reqwest::Identity::from_pem(pem.as_bytes()).map_err(|e| e.to_string())?;
      builder = builder.identity(id);
    }
  }

  // cookies
  if req.use_cookie_jar.unwrap_or(false) {
    let scope = req.cookie_scope.as_deref().unwrap_or("default");
    builder = builder.cookie_provider(get_cookie_jar(scope));
  }

  // (optional) cert pinning – stubbed: fail fast if user passed pins
  if let Some(pins) = &req.pin_spki_sha256 {
    if !pins.is_empty() {
      return Err("Certificate pinning is not enabled in this build. Remove pins or enable a custom rustls verifier.".into());
    }
  }

  builder.build().map_err(|e| e.to_string())
}

#[tauri::command]
fn cancel_request(id: String) -> bool {
  if let Some(handle) = INFLIGHT.lock().remove(&id) {
    handle.abort();
    true
  } else {
    false
  }
}

// -------------------- Command --------------------
#[tauri::command]
async fn send_request(req: RequestInput) -> Result<ResponseOutput, String> {
  let client = build_client(&req)?;

  // URL + query params
  let mut url = req.url.clone();
  if !req.params.is_empty() {
    let mut u = reqwest::Url::parse(&url).map_err(|e| e.to_string())?;
    {
      let mut qp = u.query_pairs_mut();
      for p in req.params.iter().filter(|p| !p.key.trim().is_empty()) {
        qp.append_pair(&p.key, &p.value);
      }
    }
    url = u.into(); // Into<String>
  }

  // Method
  let method = req.method.parse::<Method>().map_err(|e| e.to_string())?;
  let mut rb = client.request(method, &url);

  // Headers
  for h in req.headers.iter().filter(|h| h.enabled.unwrap_or(true) && !h.key.trim().is_empty()) {
    rb = rb.header(&h.key, &h.value);
  }

  // Body
  let ct_already = has_content_type(&req.headers);

  match req.body_kind.as_str() {
    "JSON" => {
      if let Some(b) = &req.body {
        if !ct_already {
          rb = rb.header(CONTENT_TYPE, "application/json");
        }
        rb = rb.body(b.clone());
      }
    }
    "Text" => {
      if let Some(raw) = &req.raw {
        if !ct_already {
          if !raw.content_type.is_empty() {
            rb = rb.header(CONTENT_TYPE, raw.content_type.clone());
          } else {
            rb = rb.header(CONTENT_TYPE, "text/plain; charset=utf-8");
          }
        }
        rb = rb.body(raw.text.clone());
      } else if let Some(b) = &req.body {
        if !ct_already {
          rb = rb.header(CONTENT_TYPE, "text/plain; charset=utf-8");
        }
        rb = rb.body(b.clone());
      }
    }
    // Accept both our new "Form" and legacy "FormUrlEncoded"
    "Form" | "FormUrlEncoded" => {
      let pairs: Vec<(String, String)> = match req.form.as_ref() {
        Some(form) => form
          .iter()
          .filter(|kv| !kv.key.trim().is_empty())
          .map(|kv| (kv.key.clone(), kv.value.clone()))
          .collect(),
        None => Vec::new(),
      };
      let encoded = serde_urlencoded::to_string(&pairs).map_err(|e| e.to_string())?;
      if !ct_already {
        rb = rb.header(CONTENT_TYPE, "application/x-www-form-urlencoded");
      }
      rb = rb.body(encoded);
    }
    "Multipart" => {
      let mut form = reqwest::multipart::Form::new();
      if let Some(mp) = req.multipart.as_ref() {
        for kv in mp.fields.iter().filter(|kv| !kv.key.trim().is_empty()) {
          form = form.text(kv.key.clone(), kv.value.clone());
        }
        for f in mp.files.iter().filter(|f| f.enabled.unwrap_or(true) && !f.field.trim().is_empty()) {
          if let Some(b64s) = &f.base64 {
            let bytes = b64::STANDARD.decode(b64s).map_err(|e| e.to_string())?;
            let mut part = reqwest::multipart::Part::bytes(bytes);
            if let Some(ct) = &f.content_type {
              part = part.mime_str(&ct).map_err(|e| e.to_string())?;
            }
            if let Some(name) = &f.file_name {
              part = part.file_name(name.clone());
            }
            form = form.part(f.field.clone(), part);
          }
        }
      }
      rb = rb.multipart(form);
    }
    "GraphQL" => {
      if let Some(g) = &req.graphql {
        let vars: Value = serde_json::from_str(&g.variables).unwrap_or(Value::Null);
        let payload = serde_json::json!({ "query": g.query, "variables": vars });
        if !ct_already {
          rb = rb.header(CONTENT_TYPE, "application/json");
        }
        rb = rb.body(payload.to_string());
      }
    }
    "Binary" => {
      if let Some(b) = &req.binary {
        if let Some(ct) = &b.content_type {
          rb = rb.header(CONTENT_TYPE, ct.clone());
        }
        if let Some(b64s) = &b.base64 {
          let bytes = b64::STANDARD.decode(b64s).map_err(|e| e.to_string())?;
          rb = rb.body(bytes);
        }
      }
    }
    _ => { /* None/unknown: no body */ }
  }

  // Send (abortable)
  let request_id = req.request_id.clone();
  let (abort_handle, abort_reg) = AbortHandle::new_pair();
  if let Some(id) = request_id.as_ref() {
    INFLIGHT.lock().insert(id.clone(), abort_handle);
  }

  let start = Instant::now();
  let send_fut = async move { rb.send().await };
  let result = match Abortable::new(send_fut, abort_reg).await {
    Ok(res) => res,
    Err(_aborted) => {
      if let Some(id) = request_id.as_ref() {
        INFLIGHT.lock().remove(id);
      }
      return Err("Request aborted".into());
    }
  };
  let duration = start.elapsed().as_millis();

  if let Some(id) = request_id.as_ref() {
    INFLIGHT.lock().remove(id);
  }

  match result {
    Ok(rsp) => {
      let status = rsp.status();
      let http_version = match rsp.version() {
        Version::HTTP_11 => "HTTP/1.1",
        Version::HTTP_2 => "HTTP/2",
        _ => "HTTP/1.1",
      }
      .to_string();

      let headers_out = rsp
        .headers()
        .iter()
        .map(|(k, v)| HeaderOut {
          key: k.to_string(),
          value: v.to_str().unwrap_or("").to_string(),
        })
        .collect::<Vec<_>>();


        let content_type = rsp.headers()
          .get(reqwest::header::CONTENT_TYPE)
          .and_then(|v| v.to_str().ok())
          .map(|s| s.to_string());

    let cap = req.max_preview_bytes.unwrap_or(1024 * 1024 * 2);

    let ts = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_millis();
    let mut temp_path = std::env::temp_dir();
    temp_path.push(format!("invar-body-{}.bin", ts));
    let mut file = tokio::fs::File::create(&temp_path).await.map_err(|e| e.to_string())?;

    let mut preview: Vec<u8> = Vec::with_capacity(cap.min(128 * 1024));
    let mut total: usize = 0;

    let mut stream = rsp.bytes_stream();
    while let Some(chunk_res) = stream.next().await {
      let chunk = chunk_res.map_err(|e| e.to_string())?;
      total += chunk.len();
      file.write_all(&chunk).await.map_err(|e| e.to_string())?;
      if preview.len() < cap {
        let remaining = cap - preview.len();
        if chunk.len() <= remaining {
          preview.extend_from_slice(&chunk);
        } else {
          preview.extend_from_slice(&chunk[..remaining]);
        }
      }
    }

    let size_bytes = total;
    let body_truncated = preview.len() < size_bytes;
    let body_path = Some(temp_path.to_string_lossy().to_string());

    let (body, preview_base64, preview_is_text) = match content_type.as_deref() {
      Some(ct) if ct_is_text(ct) => {
        (String::from_utf8_lossy(&preview).to_string(), None, Some(true))
      }
      Some(ct) if ct_is_image(ct) => {
        (String::new(), Some(b64::STANDARD.encode(&preview)), Some(false))
      }
      _ => {
        (String::new(), Some(b64::STANDARD.encode(&preview)), Some(false))
      }
    };

    Ok(ResponseOutput {
      ok: status.is_success(),
      status: status.as_u16(),
      status_text: status.canonical_reason().unwrap_or("").to_string(),
      duration_ms: duration,
      size_bytes,
      headers: headers_out,
      body,
      error: None,
      http_version: Some(http_version),
      body_truncated: Some(body_truncated),
      body_path,
      content_type,
      preview_base64,
      preview_is_text,
    })

    }
    Err(e) => Ok(ResponseOutput {
      ok: false,
      status: 0,
      status_text: "".into(),
      duration_ms: duration,
      size_bytes: 0,
      headers: vec![],
      body: "".into(),
      error: Some(e.to_string()),
      http_version: None,
      body_truncated: None,
      body_path: None,
      content_type: None,
      preview_base64: None,
      preview_is_text: None,
    }),
  }
}

#[tauri::command]
async fn read_file_range(path: String, offset: u64, max_bytes: u64) -> Result<String, String> {
  use tokio::io::{AsyncReadExt, AsyncSeekExt};
  let mut f = tokio::fs::File::open(&path).await.map_err(|e| e.to_string())?;
  f.seek(std::io::SeekFrom::Start(offset)).await.map_err(|e| e.to_string())?;
  let mut buf = vec![0u8; max_bytes as usize];
  let n = f.read(&mut buf).await.map_err(|e| e.to_string())?;
  buf.truncate(n);
  Ok(b64::STANDARD.encode(&buf)) // return base64
}

#[tauri::command]
async fn copy_file(src: String, dest: String) -> Result<(), String> {
  tokio::fs::copy(&src, &dest).await.map_err(|e| e.to_string())?;
  Ok(())
}

fn main() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![send_request, read_file_range, copy_file, cancel_request])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
