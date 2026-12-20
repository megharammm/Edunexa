//! Dark theme tokens shared by every admin screen. Only plain numbers and `rune::Color`s live
//! here, so screens never hard-code a colour, size or spring.

use rune::Color;

#[cfg(test)]
pub use rune::tok::motion;
pub use rune::tok::radius;

/// Rune's type scale plus a screen heading (BODY 13/400, LABEL 12/500, TITLE 13/600).
pub mod type_ {
    #[cfg(test)]
    pub use rune::tok::type_::*;

    use rune::TextStyle;

    /// Screen heading: 20 pt semibold.
    pub const HEADING: TextStyle = TextStyle::new(20.0, 600.0);
}

/// Semantic colours for the dark control room. `cancelled` doubles as the error/destructive red.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Palette {
    /// App canvas behind every pane.
    pub canvas: Color,
    /// Left navigation rail.
    pub sidebar: Color,
    /// Raised card / dialog surface.
    pub panel: Color,
    /// Input and list-row surface.
    pub field: Color,
    /// 1 px borders and separators.
    pub hairline: Color,
    /// Hover wash over a row or button.
    pub hover: Color,
    /// Pressed wash over a row or button.
    pub press: Color,
    /// Primary text.
    pub text: Color,
    /// Secondary text, captions and neutral pills.
    pub muted: Color,
    /// Brand accent (#3291FF) for primary actions, focus rings and links.
    pub accent: Color,
    /// Text on an accent-filled control.
    pub on_accent: Color,
    /// Competition pill: live.
    pub live: Color,
    /// Competition pill: upcoming (same blue as the accent).
    pub upcoming: Color,
    /// Competition pill: completed (neutral).
    pub completed: Color,
    /// Competition pill: cancelled, and error/destructive text.
    pub cancelled: Color,
}

/// The dark palette used everywhere.
pub fn palette() -> Palette {
    Palette {
        canvas: Color::srgb(0x0A0A0B),
        sidebar: Color::srgb(0x0D0D0F),
        panel: Color::srgb(0x141416),
        field: Color::srgb(0x1B1B1E),
        hairline: Color::srgba(0xFFFFFF14),
        hover: Color::srgba(0xFFFFFF0F),
        press: Color::srgba(0xFFFFFF1C),
        text: Color::srgb(0xEDEDEF),
        muted: Color::srgb(0x8A8A93),
        accent: Color::srgb(0x3291FF),
        on_accent: Color::srgb(0xFFFFFF),
        live: Color::srgb(0x3DD68C),
        upcoming: Color::srgb(0x3291FF),
        completed: Color::srgb(0x8A8A93),
        cancelled: Color::srgb(0xF2555F),
    }
}

/// Colour for a `competition_effective_status` value; unknown values read as neutral.
pub fn status_color(status: &str) -> Color {
    let palette = palette();
    match status {
        "live" => palette.live,
        "upcoming" => palette.upcoming,
        "completed" => palette.completed,
        "cancelled" => palette.cancelled,
        _ => palette.muted,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accent_matches_brand_hex() {
        assert_eq!(palette().accent.hex(), "#3291ffff");
        assert_eq!(palette().on_accent.hex(), "#ffffffff");
    }

    #[test]
    fn tokens_are_opaque_and_distinct() {
        let p = palette();
        assert_eq!(p.canvas.a, 1.0);
        assert_eq!(p.panel.a, 1.0);
        assert_eq!(p.text.a, 1.0);
        assert_ne!(p.canvas, p.panel);
        assert_ne!(p.panel, p.field);
        assert_ne!(p.text, p.muted);
        assert_ne!(p.live, p.cancelled);
        assert!(p.hairline.a > 0.0 && p.hairline.a < 1.0);
    }

    #[test]
    fn status_colors_cover_every_pill() {
        let p = palette();
        assert_eq!(status_color("live"), p.live);
        assert_eq!(status_color("upcoming"), p.upcoming);
        assert_eq!(status_color("completed"), p.completed);
        assert_eq!(status_color("cancelled"), p.cancelled);
        assert_eq!(status_color("something else"), p.muted);
    }

    #[test]
    fn type_scale_matches_rune() {
        assert_eq!((type_::BODY.size, type_::BODY.weight), (13.0, 400.0));
        assert_eq!((type_::LABEL.size, type_::LABEL.weight), (12.0, 500.0));
        assert_eq!((type_::TITLE.size, type_::TITLE.weight), (13.0, 600.0));
        assert_eq!((type_::HEADING.size, type_::HEADING.weight), (20.0, 600.0));
    }

    #[test]
    fn radius_and_motion_tokens_are_usable() {
        assert_eq!(radius::MD, 8.0);
        assert_eq!(motion::SETTLE.duration, 0.3);
        assert_eq!(motion::SETTLE.bounce, 0.0);
    }
}
