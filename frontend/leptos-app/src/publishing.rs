pub fn normalize_tag(raw: &str) -> Result<String, String> {
    let tag = raw
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase();
    if !(1..=48).contains(&tag.chars().count()) {
        return Err("Use 1–48 characters per tag.".into());
    }
    Ok(tag)
}
#[test]
fn publishing_tags() {
    assert_eq!(normalize_tag(" Rust "), Ok("rust".to_owned()));
    assert!(normalize_tag("  ").is_err());
    assert!(normalize_tag(&"x".repeat(49)).is_err());
}
