//! Non-secret app settings stored at `%APPDATA%\EduNexaAdmin\config.json`.

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// Folder competition images are written to (served as `/assets/competition-images/...`).
pub const DEFAULT_STATIC_ASSETS_DIR: &str = r"D:\EduNexa\frontend\static\assets\competition-images";
/// Project directory the OpenCode chat lists sessions for.
pub const DEFAULT_OPENCODE_DIR: &str = r"D:\EduNexa";
/// Default window size (design: 1280x800, minimum 1024x680).
pub const DEFAULT_WINDOW_W: f32 = 1280.0;
pub const DEFAULT_WINDOW_H: f32 = 800.0;

fn default_static_assets_dir() -> String {
    DEFAULT_STATIC_ASSETS_DIR.to_string()
}

fn default_opencode_dir() -> String {
    DEFAULT_OPENCODE_DIR.to_string()
}

fn default_window_w() -> f32 {
    DEFAULT_WINDOW_W
}

fn default_window_h() -> f32 {
    DEFAULT_WINDOW_H
}

/// User-editable, non-secret settings. Missing fields fall back to the defaults.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Config {
    /// Where competition images are saved before their URL is passed to the RPC.
    #[serde(default = "default_static_assets_dir")]
    pub static_assets_dir: String,
    /// OpenCode project directory whose sessions the chat panel lists.
    #[serde(default = "default_opencode_dir")]
    pub opencode_dir: String,
    #[serde(default = "default_window_w")]
    pub window_w: f32,
    #[serde(default = "default_window_h")]
    pub window_h: f32,
}

impl Default for Config {
    fn default() -> Self {
        Config {
            static_assets_dir: default_static_assets_dir(),
            opencode_dir: default_opencode_dir(),
            window_w: DEFAULT_WINDOW_W,
            window_h: DEFAULT_WINDOW_H,
        }
    }
}

impl Config {
    /// `%APPDATA%\EduNexaAdmin\config.json`, or `None` when `APPDATA` is not set.
    pub fn path() -> Option<PathBuf> {
        std::env::var_os("APPDATA")
            .map(|dir| PathBuf::from(dir).join("EduNexaAdmin").join("config.json"))
    }

    /// Loads the saved config; a missing or malformed file yields the defaults.
    pub fn load() -> Config {
        Self::path().map(Self::load_from).unwrap_or_default()
    }

    /// Reads a config file; missing/malformed files and missing fields fall back to defaults.
    pub fn load_from(path: impl AsRef<Path>) -> Config {
        fs::read_to_string(path)
            .ok()
            .and_then(|text| serde_json::from_str(&text).ok())
            .unwrap_or_default()
    }

    /// Saves to `%APPDATA%\EduNexaAdmin\config.json`, creating the folder if needed.
    pub fn save(&self) -> Result<(), String> {
        let path = Self::path().ok_or("APPDATA is not set, so the config cannot be saved.")?;
        self.save_to(path)
    }

    /// Writes pretty JSON, creating parent folders.
    pub fn save_to(&self, path: impl AsRef<Path>) -> Result<(), String> {
        let path = path.as_ref();
        if let Some(parent) = path
            .parent()
            .filter(|parent| !parent.as_os_str().is_empty())
        {
            fs::create_dir_all(parent)
                .map_err(|error| format!("Could not create {}: {error}", parent.display()))?;
        }
        let json = serde_json::to_string_pretty(self)
            .map_err(|error| format!("Could not encode the config: {error}"))?;
        fs::write(path, json)
            .map_err(|error| format!("Could not write {}: {error}", path.display()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn config_roundtrip_in_temp_dir() {
        let defaults = Config::default();
        assert!(defaults.static_assets_dir.contains("competition-images"));
        assert_eq!(defaults.opencode_dir, "D:\\EduNexa");
        assert_eq!((defaults.window_w, defaults.window_h), (1280.0, 800.0));

        let dir = tempfile::tempdir().expect("temp dir");
        let path = dir.path().join("nested").join("config.json");
        let custom = Config {
            static_assets_dir: "C:\\images".into(),
            opencode_dir: "C:\\work".into(),
            window_w: 1024.0,
            window_h: 680.0,
        };
        custom.save_to(&path).expect("save");
        assert_eq!(Config::load_from(&path), custom);
        assert_eq!(Config::load_from(dir.path().join("missing.json")), defaults);
    }
}
