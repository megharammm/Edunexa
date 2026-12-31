#![recursion_limit = "1024"]

pub mod app;
pub mod inkfolk_studio;
pub mod python_curriculum;
pub mod runtime_config;

#[cfg(feature = "hydrate")]
fn process_auth_hash(window: &web_sys::Window) -> bool {
    use wasm_bindgen::JsCast;
    let location = window.location();
    let hash = location.hash().unwrap_or_default();
    if hash.is_empty() {
        return false;
    }
    let hash_str = hash.trim_start_matches('#');
    let get_param = |key: &str| -> Option<String> {
        for pair in hash_str.split('&') {
            if let Some((k, v)) = pair.split_once('=') {
                if k == key {
                    return js_sys::decode_uri_component(v).ok().and_then(|s| s.as_string());
                }
            }
        }
        None
    };
    let Some(at) = get_param("access_token") else {
        return false;
    };
    let Some(mut payload_b64) = at.split('.').nth(1).map(|s| s.to_string()) else {
        return false;
    };
    payload_b64 = payload_b64.replace('-', "+").replace('_', "/");
    while payload_b64.len() % 4 != 0 {
        payload_b64.push('=');
    }
    let Ok(payload_text) = window.atob(&payload_b64) else { return false };
    let Ok(payload) = serde_json::from_str::<serde_json::Value>(&payload_text) else {
        return false;
    };
    let session = serde_json::json!({
        "access_token": at,
        "refresh_token": get_param("refresh_token").unwrap_or_default(),
        "token_type": get_param("token_type").unwrap_or_else(|| "bearer".to_string()),
        "expires_at": get_param("expires_at").and_then(|s| s.parse::<i64>().ok()).unwrap_or_else(|| payload.get("exp").and_then(|v| v.as_i64()).unwrap_or(0)),
        "user": {
            "id": payload.get("sub").cloned().unwrap_or(serde_json::Value::Null),
            "email": payload.get("email").cloned().unwrap_or(serde_json::Value::Null),
            "app_metadata": payload.get("app_metadata").cloned().unwrap_or_else(|| serde_json::json!({})),
            "user_metadata": payload.get("user_metadata").cloned().unwrap_or_else(|| serde_json::json!({})),
            "identities": [],
            "created_at": payload.get("created_at").cloned().unwrap_or(serde_json::Value::Null)
        }
    });
    let Some(document) = window.document() else { return false };
    let html_doc: web_sys::HtmlDocument = document.unchecked_into();
    let key = crate::runtime_config::auth_cookie_base();
    let encoded = js_sys::encode_uri_component(&session.to_string())
        .as_string()
        .unwrap_or_default();
    let clear = |name: &str, doc: &web_sys::HtmlDocument| {
        doc.set_cookie(&format!("{name}=; path=/; max-age=0; SameSite=Lax"));
    };
    clear(&key, &html_doc);
    let mut idx = 0;
    loop {
        let name = format!("{key}.{idx}");
        if !html_doc.cookie().unwrap_or_default().contains(&format!("{name}=")) {
            break;
        }
        clear(&name, &html_doc);
        idx += 1;
        if idx > 20 {
            break;
        }
    }
    if encoded.len() <= 3000 {
        html_doc.set_cookie(&format!("{key}={encoded}; path=/; max-age=2592000; SameSite=Lax"));
    } else {
        let mut start = 0;
        let mut chunk_idx = 0;
        while start < encoded.len() {
            let end = (start + 3000).min(encoded.len());
            html_doc.set_cookie(&format!(
                "{key}.{chunk_idx}={}; path=/; max-age=2592000; SameSite=Lax",
                &encoded[start..end]
            ));
            start = end;
            chunk_idx += 1;
        }
    }
    html_doc.set_cookie(&format!(
        "{}=; path=/; max-age=0; SameSite=Lax",
        key.replace("-auth-token", "-auth-loggedout")
    ));
    let target = if get_param("type").as_deref() == Some("recovery") {
        "/login?mode=recovery"
    } else if location.search().unwrap_or_default().split(['?', '&']).any(|p| p == "redirect=/admin" || p == "redirect=%2Fadmin") {
        "/admin"
    } else {
        "/auth/continue"
    };
    let _ = location.set_href(target);
    true
}

#[cfg(feature = "hydrate")]
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn hydrate() {
    use crate::app::*;
    console_error_panic_hook::set_once();
    if let Err(message) = crate::runtime_config::try_current() {
        web_sys::console::error_1(
            &format!("EduNexa configuration error: {message}").into(),
        );
        return;
    }
    if let Some(window) = web_sys::window() {
        if process_auth_hash(&window) {
            return;
        }
    }
    leptos::mount::hydrate_body(App);
    if let Some(window) = web_sys::window() {
        let _ = js_sys::Reflect::set(
            window.as_ref(),
            &"__edunexaHydrated".into(),
            &true.into(),
        );
        let _ = window.dispatch_event(&web_sys::CustomEvent::new("edunexa:hydrated").unwrap());
    }
}
