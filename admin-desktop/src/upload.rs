//! Competition image validation and saving into the website's static folder.

use std::path::Path;

/// Largest image we accept (2 MB), matching the web admin upload.
pub const MAX_IMAGE_BYTES: usize = 2_000_000;

/// Checks a picked image by file extension and size.
///
/// Returns `(extension, mime)` where extension is the one used in the saved file name
/// (`png`, `jpg` or `webp`).
pub fn validate_image(path: &Path, bytes: &[u8]) -> Result<(String, &'static str), String> {
    if bytes.len() > MAX_IMAGE_BYTES {
        return Err(format!(
            "That image is {:.1} MB; the limit is 2 MB.",
            bytes.len() as f64 / 1_000_000.0
        ));
    }
    if bytes.is_empty() {
        return Err("That image file is empty.".to_string());
    }
    let extension = path
        .extension()
        .and_then(|extension| extension.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    let (extension, mime) = match extension.as_str() {
        "png" => ("png", "image/png"),
        "jpg" | "jpeg" => ("jpg", "image/jpeg"),
        "webp" => ("webp", "image/webp"),
        _ => return Err("Choose a PNG, JPEG or WebP image.".to_string()),
    };
    Ok((extension.to_string(), mime))
}

/// Writes `bytes` as `comp-<16 hex>.<ext>` in `dir` and returns the URL the site serves it at.
///
/// The caller deletes the file again if the RPC that stores the URL fails.
pub fn save_competition_image(dir: &Path, bytes: &[u8], extension: &str) -> Result<String, String> {
    use rand::Rng as _;
    std::fs::create_dir_all(dir)
        .map_err(|error| format!("Could not create {}: {error}", dir.display()))?;
    let mut rng = rand::thread_rng();
    let hex: String = (0..16)
        .map(|_| format!("{:x}", rng.gen_range(0..16u8)))
        .collect();
    let name = format!("comp-{hex}.{extension}");
    let path = dir.join(&name);
    std::fs::write(&path, bytes)
        .map_err(|error| format!("Could not write {}: {error}", path.display()))?;
    Ok(format!("/assets/competition-images/{name}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validate_image_rejects_bad_type_and_oversize() {
        let png = Path::new("photo.png");
        assert_eq!(
            validate_image(png, &[0u8; 10]).unwrap(),
            ("png".to_string(), "image/png")
        );
        assert_eq!(
            validate_image(Path::new("photo.JPEG"), b"abc").unwrap().0,
            "jpg"
        );
        assert_eq!(
            validate_image(Path::new("photo.webp"), b"abc").unwrap().1,
            "image/webp"
        );
        assert!(validate_image(Path::new("anim.gif"), b"abc").is_err());
        assert!(validate_image(png, &vec![0u8; MAX_IMAGE_BYTES + 1]).is_err());
        assert!(validate_image(png, b"").is_err());
    }

    #[test]
    fn save_competition_image_writes_expected_url() {
        let dir = tempfile::tempdir().unwrap();
        let target = dir.path().join("competition-images");
        let url = save_competition_image(&target, b"png bytes", "png").unwrap();
        assert!(url.starts_with("/assets/competition-images/comp-"), "{url}");
        assert!(url.ends_with(".png"), "{url}");
        let name = url.rsplit('/').next().unwrap();
        assert_eq!(std::fs::read(target.join(name)).unwrap(), b"png bytes");
        // Two saves never collide.
        let second = save_competition_image(&target, b"more", "png").unwrap();
        assert_ne!(url, second);
    }
}
