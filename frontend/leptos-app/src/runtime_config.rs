//! Runtime Supabase configuration shared by SSR and browser hydration.
//!
//! Production deployments keep the existing built-in production project when
//! no staging configuration is supplied. Staging mode is explicit through
//! EDUNEXA_ENV=staging and fails closed: it requires staging-only URL and
//! publishable key values (from process environment or an ignored env file),
//! verifies the expected staging project reference, and refuses production,
//! mismatched, missing or secret/service-role credentials. No secret is ever
//! logged or embedded into the browser bundle.

use std::sync::OnceLock;

pub const PRODUCTION_SUPABASE_URL: &str = "https://yloagrmcpgpaxeohinzh.supabase.co";
pub const PRODUCTION_SUPABASE_PUBLISHABLE_KEY: &str =
    "sb_publishable_si6qPzCE5_q8wZ-W1EaxsA_S9lhBCJX";
pub const PRODUCTION_SUPABASE_PROJECT_REF: &str = "yloagrmcpgpaxeohinzh";
pub const STAGING_SUPABASE_PROJECT_REF: &str = "xdamlrvffgywbxwhacsv";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Environment {
    Production,
    Staging,
}

impl Environment {
    pub fn as_str(self) -> &'static str {
        match self {
            Environment::Production => "production",
            Environment::Staging => "staging",
        }
    }

    fn parse(value: &str) -> Result<Self, String> {
        match value.trim().to_ascii_lowercase().as_str() {
            "" | "production" | "prod" => Ok(Environment::Production),
            "staging" => Ok(Environment::Staging),
            other => Err(format!(
                "unsupported EDUNEXA_ENV value {other:?}; expected \"staging\" or \"production\""
            )),
        }
    }
}

#[derive(Clone, Debug)]
pub struct RuntimeConfig {
    pub environment: Environment,
    pub supabase_url: String,
    pub supabase_publishable_key: String,
    pub supabase_project_ref: String,
}

impl RuntimeConfig {
    fn production() -> Self {
        Self {
            environment: Environment::Production,
            supabase_url: PRODUCTION_SUPABASE_URL.to_string(),
            supabase_publishable_key: PRODUCTION_SUPABASE_PUBLISHABLE_KEY.to_string(),
            supabase_project_ref: PRODUCTION_SUPABASE_PROJECT_REF.to_string(),
        }
    }
}

fn project_ref_from_url(raw: &str) -> Result<(String, String), String> {
    let trimmed = raw.trim().trim_end_matches('/');
    let rest = trimmed
        .strip_prefix("https://")
        .ok_or_else(|| "Supabase URL must use https://".to_string())?;
    let host = rest
        .strip_suffix(".supabase.co")
        .ok_or_else(|| "Supabase URL must be a https://<ref>.supabase.co origin".to_string())?;
    if host.is_empty()
        || host.len() > 64
        || !host
            .chars()
            .all(|ch| ch.is_ascii_lowercase() || ch.is_ascii_digit())
    {
        return Err("Supabase URL contains an invalid project reference".to_string());
    }
    let canonical = format!("https://{host}.supabase.co");
    Ok((host.to_string(), canonical))
}

fn validate_publishable_key(key: &str) -> Result<String, String> {
    let key = key.trim();
    if key.is_empty() {
        return Err("Supabase publishable key is missing".to_string());
    }
    if key.chars().any(|ch| ch.is_whitespace()) {
        return Err("Supabase publishable key must not contain whitespace".to_string());
    }
    if !key.starts_with("sb_publishable_") {
        return Err(
            "Supabase key must be a publishable client key; secret/service-role keys are refused"
                .to_string(),
        );
    }
    Ok(key.to_string())
}

fn validate_staging_config(
    url_raw: &str,
    key_raw: &str,
    explicit_project_ref: Option<&str>,
) -> Result<RuntimeConfig, String> {
    if url_raw.trim().is_empty() {
        return Err("EDUNEXA_SUPABASE_URL is required in staging mode".to_string());
    }
    if key_raw.trim().is_empty() {
        return Err("EDUNEXA_SUPABASE_PUBLISHABLE_KEY is required in staging mode".to_string());
    }
    let (url_ref, canonical_url) = project_ref_from_url(url_raw)?;
    if url_ref == PRODUCTION_SUPABASE_PROJECT_REF {
        return Err(
            "refusing production Supabase project while EDUNEXA_ENV=staging".to_string(),
        );
    }
    if url_ref != STAGING_SUPABASE_PROJECT_REF {
        return Err(format!(
            "staging Supabase project reference mismatch: expected {}, got {}",
            STAGING_SUPABASE_PROJECT_REF, url_ref
        ));
    }
    if let Some(explicit) = explicit_project_ref.map(str::trim).filter(|v| !v.is_empty()) {
        if explicit == PRODUCTION_SUPABASE_PROJECT_REF {
            return Err(
                "refusing production Supabase project reference in staging mode".to_string(),
            );
        }
        if explicit != STAGING_SUPABASE_PROJECT_REF || explicit != url_ref {
            return Err(format!(
                "EDUNEXA_SUPABASE_PROJECT_REF does not match the staging project reference: expected {}, got {}",
                STAGING_SUPABASE_PROJECT_REF, explicit
            ));
        }
    }
    let key = validate_publishable_key(key_raw)?;
    if key == PRODUCTION_SUPABASE_PUBLISHABLE_KEY {
        return Err(
            "staging Supabase publishable key matches the production key".to_string(),
        );
    }
    if url_ref == STAGING_SUPABASE_PROJECT_REF && canonical_url != format!("https://{STAGING_SUPABASE_PROJECT_REF}.supabase.co") {
        return Err("staging Supabase URL does not match the expected staging origin".to_string());
    }
    Ok(RuntimeConfig {
        environment: Environment::Staging,
        supabase_url: canonical_url,
        supabase_publishable_key: key,
        supabase_project_ref: url_ref,
    })
}

fn validate_production_override(
    url_raw: Option<&str>,
    key_raw: Option<&str>,
    explicit_project_ref: Option<&str>,
) -> Result<(), String> {
    if let Some(url) = url_raw.map(str::trim).filter(|v| !v.is_empty()) {
        let (url_ref, _) = project_ref_from_url(url)?;
        if url_ref != PRODUCTION_SUPABASE_PROJECT_REF {
            return Err(
                "staging Supabase configuration requires EDUNEXA_ENV=staging".to_string(),
            );
        }
    }
    if let Some(key) = key_raw.map(str::trim).filter(|v| !v.is_empty()) {
        if key != PRODUCTION_SUPABASE_PUBLISHABLE_KEY {
            return Err(
                "non-production Supabase key without EDUNEXA_ENV=staging is refused".to_string(),
            );
        }
    }
    if let Some(reference) = explicit_project_ref.map(str::trim).filter(|v| !v.is_empty()) {
        if reference != PRODUCTION_SUPABASE_PROJECT_REF {
            return Err(
                "staging Supabase project reference requires EDUNEXA_ENV=staging".to_string(),
            );
        }
    }
    Ok(())
}

#[cfg(feature = "ssr")]
fn parse_env_file(content: &str) -> Result<std::collections::HashMap<String, String>, String> {
    let mut values = std::collections::HashMap::new();
    for (index, raw_line) in content.lines().enumerate() {
        let line = raw_line.trim().trim_start_matches('\u{feff}');
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let line = line.strip_prefix("export ").unwrap_or(line).trim();
        let Some((raw_key, raw_value)) = line.split_once('=') else {
            return Err(format!(
                "invalid env file entry at line {} (expected KEY=VALUE; values not shown)",
                index + 1
            ));
        };
        let key = raw_key.trim();
        if key.is_empty()
            || !key
                .chars()
                .all(|ch| ch.is_ascii_uppercase() || ch.is_ascii_digit() || ch == '_')
        {
            return Err(format!(
                "invalid env file variable name at line {} (values not shown)",
                index + 1
            ));
        }
        let mut value = raw_value.trim().to_string();
        if value.len() >= 2
            && ((value.starts_with('"') && value.ends_with('"'))
                || (value.starts_with('\'') && value.ends_with('\'')))
        {
            value = value[1..value.len() - 1].to_string();
        }
        values.insert(key.to_string(), value);
    }
    Ok(values)
}

#[cfg(feature = "ssr")]
fn env_file_values() -> Result<std::collections::HashMap<String, String>, String> {
    use std::path::PathBuf;
    let explicit = std::env::var("EDUNEXA_ENV_FILE")
        .ok()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty());
    let path: Option<PathBuf> = if let Some(path) = explicit {
        Some(PathBuf::from(path))
    } else {
        let staging = std::env::var("EDUNEXA_ENV")
            .map(|v| v.trim().eq_ignore_ascii_case("staging"))
            .unwrap_or(false);
        if staging {
            let default_path = PathBuf::from(".env.staging");
            default_path.is_file().then_some(default_path)
        } else {
            None
        }
    };
    let Some(path) = path else {
        return Ok(std::collections::HashMap::new());
    };
    let content = std::fs::read_to_string(&path).map_err(|error| {
        format!(
            "could not read env file {} ({error}); file content is never logged",
            path.display()
        )
    })?;
    parse_env_file(&content)
}

#[cfg(feature = "ssr")]
fn load_ssr_config() -> Result<RuntimeConfig, String> {
    let file_values = env_file_values()?;
    let get = |name: &str| -> Option<String> {
        std::env::var(name)
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty())
            .or_else(|| {
                file_values
                    .get(name)
                    .map(|v| v.trim().to_string())
                    .filter(|v| !v.is_empty())
            })
    };
    let environment = Environment::parse(&get("EDUNEXA_ENV").unwrap_or_default())?;
    match environment {
        Environment::Staging => validate_staging_config(
            &get("EDUNEXA_SUPABASE_URL")
                .ok_or_else(|| "EDUNEXA_SUPABASE_URL is required in staging mode".to_string())?,
            &get("EDUNEXA_SUPABASE_PUBLISHABLE_KEY").ok_or_else(|| {
                "EDUNEXA_SUPABASE_PUBLISHABLE_KEY is required in staging mode".to_string()
            })?,
            get("EDUNEXA_SUPABASE_PROJECT_REF").as_deref(),
        ),
        Environment::Production => {
            validate_production_override(
                get("EDUNEXA_SUPABASE_URL").as_deref(),
                get("EDUNEXA_SUPABASE_PUBLISHABLE_KEY").as_deref(),
                get("EDUNEXA_SUPABASE_PROJECT_REF").as_deref(),
            )?;
            Ok(RuntimeConfig::production())
        }
    }
}

#[cfg(feature = "hydrate")]
fn load_hydrate_config() -> Result<RuntimeConfig, String> {
    use wasm_bindgen::JsValue;
    let window = web_sys::window().ok_or_else(|| "browser window is unavailable".to_string())?;
    let global = js_sys::Reflect::get(
        window.as_ref(),
        &JsValue::from_str("__EDUNEXA_RUNTIME_CONFIG__"),
    )
    .map_err(|_| "could not read injected runtime configuration".to_string())?;
    if global.is_undefined() || global.is_null() {
        return Err(
            "runtime configuration was not injected by the server".to_string(),
        );
    }
    let read = |key: &str| -> Option<String> {
        js_sys::Reflect::get(&global, &JsValue::from_str(key))
            .ok()
            .and_then(|value| value.as_string())
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty())
    };
    let environment = Environment::parse(
        &read("environment").ok_or_else(|| "runtime configuration is missing environment".to_string())?,
    )?;
    match environment {
        Environment::Staging => validate_staging_config(
            &read("supabaseUrl")
                .ok_or_else(|| "runtime configuration is missing supabaseUrl".to_string())?,
            &read("supabasePublishableKey").ok_or_else(|| {
                "runtime configuration is missing supabasePublishableKey".to_string()
            })?,
            read("projectRef").as_deref(),
        ),
        Environment::Production => {
            let url = read("supabaseUrl").ok_or_else(|| {
                "runtime configuration is missing supabaseUrl".to_string()
            })?;
            let key = read("supabasePublishableKey").ok_or_else(|| {
                "runtime configuration is missing supabasePublishableKey".to_string()
            })?;
            validate_production_override(Some(&url), Some(&key), read("projectRef").as_deref())?;
            Ok(RuntimeConfig::production())
        }
    }
}

#[cfg(feature = "ssr")]
pub fn try_current() -> Result<&'static RuntimeConfig, String> {
    static CELL: OnceLock<Result<RuntimeConfig, String>> = OnceLock::new();
    match CELL.get_or_init(load_ssr_config) {
        Ok(config) => Ok(config),
        Err(message) => Err(message.clone()),
    }
}

#[cfg(feature = "hydrate")]
pub fn try_current() -> Result<&'static RuntimeConfig, String> {
    use std::cell::OnceCell;
    thread_local! {
        static CELL: OnceCell<Result<&'static RuntimeConfig, String>> = const { OnceCell::new() };
    }
    CELL.with(|cell| {
        cell.get_or_init(|| match load_hydrate_config() {
            Ok(config) => Ok(Box::leak(Box::new(config))),
            Err(message) => Err(message),
        })
        .clone()
    })
}

pub fn current() -> &'static RuntimeConfig {
    try_current().unwrap_or_else(|message| {
        panic!("EduNexa configuration error: {message}");
    })
}

pub fn supabase_url() -> &'static str {
    &current().supabase_url
}

pub fn supabase_publishable_key() -> &'static str {
    &current().supabase_publishable_key
}

pub fn supabase_project_ref() -> &'static str {
    &current().supabase_project_ref
}

pub fn auth_cookie_base() -> String {
    format!("sb-{}-auth-token", supabase_project_ref())
}

/// Serialized runtime configuration injected by SSR before hydration starts.
/// Only public client values are present (never a service-role or secret key).
pub fn hydrate_config_script() -> String {
    #[cfg(feature = "ssr")]
    {
        let config = current();
        let payload = serde_json::json!({
            "environment": config.environment.as_str(),
            "supabaseUrl": config.supabase_url,
            "supabasePublishableKey": config.supabase_publishable_key,
            "projectRef": config.supabase_project_ref,
        });
        let json = payload
            .to_string()
            .replace('<', "\\u003c")
            .replace('>', "\\u003e")
            .replace('&', "\\u0026");
        format!("window.__EDUNEXA_RUNTIME_CONFIG__ = {json};")
    }
    #[cfg(not(feature = "ssr"))]
    {
        String::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FAKE_STAGING_KEY: &str = "sb_publishable_test_only_key";

    #[test]
    fn production_defaults_match_the_existing_deployment() {
        let config = RuntimeConfig::production();
        assert_eq!(config.environment, Environment::Production);
        assert_eq!(config.supabase_url, PRODUCTION_SUPABASE_URL);
        assert_eq!(
            config.supabase_project_ref,
            PRODUCTION_SUPABASE_PROJECT_REF
        );
        assert_eq!(
            config.supabase_publishable_key,
            PRODUCTION_SUPABASE_PUBLISHABLE_KEY
        );
    }

    #[test]
    fn staging_accepts_only_the_expected_project_reference() {
        let config = validate_staging_config(
            "https://xdamlrvffgywbxwhacsv.supabase.co/",
            FAKE_STAGING_KEY,
            Some(STAGING_SUPABASE_PROJECT_REF),
        )
        .expect("valid staging config");
        assert_eq!(config.environment, Environment::Staging);
        assert_eq!(
            config.supabase_url,
            "https://xdamlrvffgywbxwhacsv.supabase.co"
        );
        assert_eq!(config.supabase_project_ref, STAGING_SUPABASE_PROJECT_REF);
    }

    #[test]
    fn staging_refuses_production_mismatched_and_missing_configuration() {
        assert!(validate_staging_config(PRODUCTION_SUPABASE_URL, FAKE_STAGING_KEY, None)
            .unwrap_err()
            .contains("production"));
        assert!(validate_staging_config(
            "https://someotherprojectref12345.supabase.co",
            FAKE_STAGING_KEY,
            None
        )
        .unwrap_err()
        .contains("mismatch"));
        assert!(validate_staging_config("", FAKE_STAGING_KEY, None)
            .unwrap_err()
            .contains("EDUNEXA_SUPABASE_URL"));
        assert!(validate_staging_config(
            "https://xdamlrvffgywbxwhacsv.supabase.co",
            "",
            None
        )
        .unwrap_err()
        .contains("EDUNEXA_SUPABASE_PUBLISHABLE_KEY"));
        assert!(validate_staging_config(
            "https://xdamlrvffgywbxwhacsv.supabase.co",
            FAKE_STAGING_KEY,
            Some("wrongprojectref123456")
        )
        .unwrap_err()
        .contains("EDUNEXA_SUPABASE_PROJECT_REF"));
        assert!(validate_staging_config(
            "https://xdamlrvffgywbxwhacsv.supabase.co",
            PRODUCTION_SUPABASE_PUBLISHABLE_KEY,
            None
        )
        .unwrap_err()
        .contains("production"));
        assert!(validate_staging_config(
            "https://xdamlrvffgywbxwhacsv.supabase.co",
            "sb_secret_test_only_key",
            None
        )
        .unwrap_err()
        .contains("publishable"));
        assert!(validate_staging_config(
            "http://xdamlrvffgywbxwhacsv.supabase.co",
            FAKE_STAGING_KEY,
            None
        )
        .unwrap_err()
        .contains("https://"));
    }

    #[test]
    fn production_override_refuses_staging_values_without_staging_mode() {
        assert!(validate_production_override(
            Some("https://xdamlrvffgywbxwhacsv.supabase.co"),
            Some(FAKE_STAGING_KEY),
            Some(STAGING_SUPABASE_PROJECT_REF)
        )
        .unwrap_err()
        .contains("EDUNEXA_ENV=staging"));
        assert!(validate_production_override(
            Some(PRODUCTION_SUPABASE_URL),
            Some(PRODUCTION_SUPABASE_PUBLISHABLE_KEY),
            Some(PRODUCTION_SUPABASE_PROJECT_REF)
        )
        .is_ok());
    }

    #[cfg(feature = "ssr")]
    #[test]
    fn env_file_parser_accepts_comments_quotes_and_rejects_malformed_lines() {
        let parsed = parse_env_file(
            "# comment\nexport EDUNEXA_ENV=\"staging\"\nEDUNEXA_SUPABASE_URL='https://example'\n",
        )
        .expect("valid env file");
        assert_eq!(parsed.get("EDUNEXA_ENV").map(String::as_str), Some("staging"));
        assert_eq!(
            parsed.get("EDUNEXA_SUPABASE_URL").map(String::as_str),
            Some("https://example")
        );
        let error = parse_env_file("NOT_A_PAIR").unwrap_err();
        assert!(error.contains("line 1"));
        assert!(!error.contains("NOT_A_PAIR"));
    }
}
