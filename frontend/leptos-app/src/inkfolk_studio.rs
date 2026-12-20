//! Inkfolk Studio avatar renderer: deterministic, static inline SVG.
//! Ported from Inkfolk (https://github.com/mdanassaif/Inkfolk):
//! lib/studio.ts, lib/illustrations.ts, lib/generate.ts and lib/hash.ts.
//! MIT License. Copyright (c) Inkfolk contributors.

const BLACK_INK: &str = "#181622";
const STUDIO_INK: &str = "#18162c";
const STUDIO_MILK: &str = "#fff8e9";

const STUDIO_PAPER: [&str; 8] = [
    "#ffca39",
    "#b4a6ff",
    "#ff8e79",
    "#84d8ff",
    "#aee27a",
    "#ffacd9",
    "#5edecc",
    "#ffc58f",
];
const PIGMENTS: [&str; 8] = [
    "#e75e34",
    "#ffb491",
    "#ac5441",
    "#7c3b36",
    "#f27db3",
    "#9395ff",
    "#ff7662",
    "#f7973d",
];
// A coordinated jacket, lining and detail ink, independent of the background.
const FABRICS: [[&str; 3]; 8] = [
    ["#384fe5", "#ffb9e6", STUDIO_MILK],
    ["#f0442f", "#ffde52", STUDIO_MILK],
    ["#075951", "#93f6cb", STUDIO_MILK],
    ["#fe8fc8", "#8e1446", STUDIO_INK],
    ["#292346", "#af9eff", STUDIO_MILK],
    ["#ffda43", "#ea4734", STUDIO_INK],
    ["#8444d9", "#ffae3d", STUDIO_MILK],
    [STUDIO_MILK, "#3f4fda", STUDIO_INK],
];
const MANES: [&str; 8] = [
    STUDIO_INK,
    STUDIO_INK,
    "#172457",
    "#381640",
    "#341933",
    "#263c8d",
    "#ad242c",
    STUDIO_INK,
];

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum StudioTrait {
    Feminine,
    Masculine,
}

impl StudioTrait {
    fn as_str(self) -> &'static str {
        match self {
            Self::Feminine => "feminine",
            Self::Masculine => "masculine",
        }
    }
}

/// One offered Studio avatar. The seed is the preset name: Inkfolk's own
/// gallery names its tiles by using the name as the seed, so these render
/// exactly like the named tiles there.
pub struct AvatarPreset {
    pub id: &'static str,
    pub label: &'static str,
    pub seed: &'static str,
    pub feminine: bool,
}

pub const AVATAR_PRESETS: [AvatarPreset; 6] = [
    AvatarPreset { id: "june", label: "June", seed: "June", feminine: true },
    AvatarPreset { id: "axel", label: "Axel", seed: "Axel", feminine: true },
    AvatarPreset { id: "kora", label: "Kora", seed: "Kora", feminine: true },
    AvatarPreset { id: "skyler", label: "Skyler", seed: "Skyler", feminine: false },
    AvatarPreset { id: "anas", label: "Anas", seed: "Anas", feminine: false },
    AvatarPreset { id: "mae", label: "Mae", seed: "Mae", feminine: false },
];

/// True only for the six offered preset ids.
pub fn is_valid_preset_id(id: &str) -> bool {
    AVATAR_PRESETS.iter().any(|preset| preset.id == id)
}

/// Render the Studio avatar for one of the offered presets.
/// Returns None so callers can fall back to initials when it is unset.
pub fn studio_svg_for_preset(id: &str) -> Option<String> {
    let preset = AVATAR_PRESETS.iter().find(|preset| preset.id == id)?;
    let trait_ = if preset.feminine {
        StudioTrait::Feminine
    } else {
        StudioTrait::Masculine
    };
    studio_svg(preset.seed, trait_)
}

fn studio_svg(seed: &str, gender: StudioTrait) -> Option<String> {
    if seed.is_empty() || seed.len() > 128 {
        return None;
    }
    let query = format!(
        "seed={}&gender={}",
        query_encode(seed),
        gender.as_str()
    );
    let id = format!("odd{}", base36(hash_seed(&format!("{query}studio"))));
    let roll = Dice::new(seed);
    let bg = STUDIO_PAPER[roll.roll("paper/studio", STUDIO_PAPER.len())];
    let art = studio_art(&roll, gender);
    Some(format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="100%" height="100%" role="img" aria-label="Studio avatar"><defs><clipPath id="{id}"><rect width="160" height="160" rx="80"/></clipPath></defs><g clip-path="url(#{id})" stroke-linecap="round" stroke-linejoin="round"><rect width="160" height="160" fill="{bg}"/><g transform="translate(80 80) rotate(0) scale(1 1) translate(-80 -80)"><g id="{id}head">{art}</g></g></g></svg>"#
    ))
}

fn hash_seed(input: &str) -> u32 {
    let mut hash: u32 = 2_166_136_261;
    for unit in input.encode_utf16() {
        hash ^= unit as u32;
        hash = hash.wrapping_mul(16_777_619);
    }
    hash
}

fn query_encode(input: &str) -> String {
    let mut out = String::new();
    for byte in input.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'*' | b'-' | b'.' | b'_' => {
                out.push(byte as char)
            }
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{byte:02X}")),
        }
    }
    out
}

fn base36(mut value: u32) -> String {
    const DIGITS: &[u8] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    if value == 0 {
        return "0".to_string();
    }
    let mut out = Vec::new();
    while value > 0 {
        out.push(DIGITS[(value % 36) as usize] as char);
        value /= 36;
    }
    out.iter().rev().collect()
}

struct Dice<'a> {
    seed: &'a str,
}

impl<'a> Dice<'a> {
    fn new(seed: &'a str) -> Self {
        Self { seed }
    }

    fn roll(&self, key: &str, max: usize) -> usize {
        let mut n = hash_seed(&format!("{}|{}", self.seed, key));
        n = (n ^ (n >> 16)).wrapping_mul(0x7feb_352d);
        n = (n ^ (n >> 15)).wrapping_mul(0x846c_a68b);
        ((n ^ (n >> 16)) as usize) % max
    }
}

fn num(value: f64) -> String {
    format!("{value}")
}

fn p(d: &str, fill: &str, stroke_width: f64, stroke: &str) -> String {
    format!(
        r#"<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{}"/>"#,
        num(stroke_width)
    )
}

fn p0(d: &str, fill: &str) -> String {
    p(d, fill, 0.0, BLACK_INK)
}

fn line(d: &str, stroke: &str, width: f64) -> String {
    p(d, "none", width, stroke)
}

fn oval(x: f64, y: f64, rx: f64, ry: f64, fill: &str, stroke_width: f64, stroke: &str) -> String {
    format!(
        r#"<ellipse cx="{}" cy="{}" rx="{}" ry="{}" fill="{fill}" stroke="{stroke}" stroke-width="{}"/>"#,
        num(x),
        num(y),
        num(rx),
        num(ry),
        num(stroke_width)
    )
}

fn oval0(x: f64, y: f64, rx: f64, ry: f64, fill: &str) -> String {
    oval(x, y, rx, ry, fill, 0.0, BLACK_INK)
}

fn dot(x: f64, y: f64, r: f64, fill: &str, stroke_width: f64, stroke: &str) -> String {
    oval(x, y, r, r, fill, stroke_width, stroke)
}

fn dot0(x: f64, y: f64, r: f64, fill: &str) -> String {
    oval(x, y, r, r, fill, 0.0, BLACK_INK)
}

fn g(transform: &str, art: &str) -> String {
    format!(r#"<g transform="{transform}">{art}</g>"#)
}

fn glint(x: f64, y: f64, scale: f64, fill: &str) -> String {
    g(
        &format!("translate({} {}) scale({})", num(x), num(y), num(scale)),
        &p0("M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9", fill),
    )
}

fn blink(content: &str) -> String {
    format!(r#"<g class="of-blink">{content}</g>"#)
}

fn clothes(outfit: &str, skin: &str, fabric: [&str; 3]) -> String {
    let cloth = fabric[0];
    let trim = fabric[1];
    let seam = fabric[2];
    let neck = p0(
        "M63 75L92 85L91 112Q92 120 105 122Q77 141 49 119Q63 117 63 104Z",
        skin,
    ) + &p0("M63 81L92 81L91 111Q72 106 63 93Z", STUDIO_INK);
    let shirt = p0(
        "M-7 172C-1 133 22 123 52 116Q77 111 96 116C132 117 153 139 170 171Z",
        cloth,
    );
    let seams = line("M29 146L35 167M126 143L133 163", seam, 1.4);
    if outfit == "rollneck" {
        return neck
            + &shirt
            + &p0("M47 128L46 111Q70 117 100 109L105 128Z", cloth)
            + &line("M51 116Q75 122 96 115M47 122Q83 135 105 121", seam, 1.4)
            + &seams;
    }
    let collar = p0("M48 118Q77 154 106 118L99 113Q75 135 56 113Z", trim);
    let pattern = match outfit {
        "crew" => {
            collar
                + &seams
                + &g(
                    "translate(52 147) rotate(14)",
                    &(glint(0.0, 0.0, 1.0, trim) + &glint(8.0, -6.0, 0.43, seam)),
                )
        }
        "sailor" => {
            p0(
                "M50 112Q69 126 78 126L65 147L41 120ZM78 126L93 111L109 118L103 144Z",
                trim,
            ) + &line("M77 127L81 166", seam, 1.7)
                + &dot0(85.0, 144.0, 2.1, seam)
                + &dot0(86.0, 156.0, 2.1, seam)
                + &seams
        }
        "jacket" => {
            p0("M46 116L77 132L99 115L104 165H50Z", STUDIO_MILK)
                + &p0(
                    "M54 110L77 163L38 137L47 131L32 124ZM93 111L90 165L115 134L107 129L117 122Z",
                    trim,
                )
                + &seams
        }
        "stripes" => {
            let xs = [25, 12, 4];
            let ys = [132, 144, 156];
            let tail = [101, 127, 147];
            let mut art = String::new();
            for i in 0..3 {
                art.push_str(&line(
                    &format!("M{} {}q53 14 {} 0", xs[i], ys[i], tail[i]),
                    trim,
                    5.0,
                ));
            }
            art.push_str(&collar);
            art.push_str(&seams);
            art
        }
        "bloom" => {
            let gx = [21, 52, 100, 136];
            let gy = [151, 135, 149, 147];
            let mut art = String::new();
            for i in 0..4 {
                let scale = if i % 2 == 1 { "1" } else { "1.35" };
                let mut petals = String::new();
                for j in 0..5 {
                    petals.push_str(&g(
                        &format!("rotate({})", 72 * j),
                        &oval0(0.0, -6.0, 3.4, 5.0, trim),
                    ));
                }
                petals.push_str(&dot0(0.0, 0.0, 3.4, seam));
                art.push_str(&g(
                    &format!("translate({} {}) scale({scale})", gx[i], gy[i]),
                    &petals,
                ));
            }
            art.push_str(&collar);
            art
        }
        _ => String::new(),
    };
    shirt + &neck + &pattern
}

fn hairdo(cut: &str, color: &str, trim: &str) -> (String, String) {
    let back = match cut {
        "waves" => p0("M47 37C10 32 25 76 11 82C-6 93 6 121 22 122C38 149 66 123 76 119L118 118C145 121 156 94 131 74Q119 66 119 47Z", color),
        "puff" => dot0(37.0, 42.0, 27.0, color) + &dot0(26.0, 67.0, 21.0, color) + &dot0(48.0, 20.0, 16.0, color),
        "bun" => dot0(45.0, 29.0, 22.0, color)
            + &p("M33 18Q18 34 32 42M43 15Q26 32 39 42", "none", 1.4, STUDIO_MILK),
        "bob" => p0("M34 59Q27 96 20 105Q63 118 130 103Q118 77 121 48Z", color),
        "mullet" => p0("M42 50Q36 95 23 103L40 97L37 109L50 101L63 109L96 94L122 100L118 85L128 91L116 58Z", color),
        "braids" => {
            let xs = [36.0, 39.0, 39.0, 36.0, 34.0];
            let mut art = String::new();
            for i in 0..2 {
                let mut inner = String::new();
                for j in 0..5 {
                    inner.push_str(&oval0(xs[j], 60.0 + (j as f64) * 13.0, 10.0 - j as f64, 11.0, color));
                }
                inner.push_str(&dot0(34.0, 116.0, 5.0, trim));
                inner.push_str(&oval0(32.0, 126.0, 7.0, 9.0, color));
                let t = if i > 0 { "translate(79 -3)" } else { "translate(0 0)" };
                art.push_str(&g(t, &inner));
            }
            art
        }
        "scarf" => p0("M36 66Q27 98 11 108Q47 109 59 93Q41 120 40 136Q58 135 73 92L116 89L123 99Q124 66 117 41Z", trim),
        _ => String::new(),
    };
    let front = match cut {
        "crop" => p0("M45 74Q29 48 48 31Q52 16 79 17L116 18Q132 32 113 43L63 44L60 70Z", color)
            + &line("M41 51L51 46M42 57L52 52", STUDIO_MILK, 1.4),
        "sweep" => p0("M39 76C29 62 31 22 64 27C75 8 112 26 116 8C143 33 112 54 71 39Q68 54 58 60L58 76Z", color)
            + &line("M62 34Q74 29 90 32T115 26", STUDIO_MILK, 1.3),
        "bob" => p0("M32 87C26 20 61 13 88 23C109 15 131 39 119 70Q105 57 98 37Q83 58 62 61L61 107L28 102Z", color)
            + &line("M34 94Q45 83 41 71M95 30Q83 43 67 46", STUDIO_MILK, 1.4),
        "curls" => {
            let mut art = p0("M43 72Q18 42 47 27Q79 9 112 25L116 41Q87 34 60 46L58 78Z", color);
            let xs = [39.0, 53.0, 67.0, 81.0, 95.0, 109.0];
            let ys = [45.0, 30.0, 27.0, 23.0, 32.0, 29.0];
            let rs = [13.0, 17.0, 18.0, 15.0, 15.0, 13.0];
            for i in 0..6 {
                art.push_str(&dot0(xs[i], ys[i], rs[i], color));
            }
            art.push_str(&line("M35 44q-1-8 8-7M54 24q6-8 12-2M91 31q0-9 8-8", STUDIO_MILK, 1.5));
            art
        }
        "bun" => p0("M41 79Q25 31 66 23C77 15 107 16 116 41Q94 48 69 38L58 77Z", color)
            + &line("M42 42Q61 17 92 26", STUDIO_MILK, 1.4),
        "puff" => p0("M41 76Q30 10 86 20Q116 19 119 49Q81 56 68 38Q66 52 57 68Z", color)
            + &line("M52 31Q40 41 40 55", trim, 5.0),
        "waves" => p0("M40 81C13 51 32 23 55 26C76-3 107 28 117 17Q131 39 108 44Q94 48 80 38Q78 52 60 57L58 79Z", color)
            + &line("M36 48Q38 35 56 34Q63 19 78 24", STUDIO_MILK, 1.2),
        "braids" => p0("M36 76Q25 23 77 20Q118 15 120 55Q96 48 87 31Q77 57 60 58L59 79Z", color)
            + &line("M83 29Q74 45 56 48M92 29Q99 40 112 42", STUDIO_MILK, 1.3),
        "mullet" => p0("M42 73Q19 60 37 54L22 40L46 43L33 24L57 32L56 11L76 26L92 8L95 22L118 12L113 32L133 29L114 46L73 41L60 56L58 80Z", color),
        "scarf" => p0("M36 79Q20 26 76 16Q112 9 123 48Q82 38 64 53L58 75Z", color)
            + &p0("M33 70Q36 11 93 19L110 31Q53 23 44 74Z", trim)
            + &line("M40 59Q51 28 86 25", STUDIO_MILK, 2.0),
        _ => String::new(),
    };
    (back, front)
}

fn studio_art(roll: &Dice, gender: StudioTrait) -> String {
    let skin = PIGMENTS[roll.roll("tone", PIGMENTS.len())];
    let hair_color = MANES[roll.roll("mane", MANES.len())];
    let fabric = FABRICS[roll.roll("cloth", FABRICS.len())];
    let cut = match gender {
        StudioTrait::Feminine => {
            let choices = ["bob", "puff", "bun", "waves", "braids", "scarf"];
            choices[roll.roll("hair", choices.len())]
        }
        StudioTrait::Masculine => {
            let choices = ["sweep", "curls", "crop", "mullet"];
            choices[roll.roll("hair", choices.len())]
        }
    };
    let (back, front) = hairdo(cut, hair_color, fabric[1]);
    let ear = dot0(52.0, 76.0, 11.0, skin)
        + &line("M46 76Q47 68 55 75L52 79", STUDIO_INK, 1.7);
    let jewel = match gender {
        StudioTrait::Feminine => {
            let choices = ["none", "hoop", "star", "stud"];
            choices[roll.roll("jewelry", choices.len())]
        }
        StudioTrait::Masculine => {
            if roll.roll("ear", 4) == 0 {
                "stud"
            } else {
                "none"
            }
        }
    };
    let gems = match jewel {
        "hoop" => oval(51.0, 92.0, 8.0, 10.0, "none", 2.4, "#ffe455"),
        "stud" => dot0(52.0, 84.0, 3.0, STUDIO_MILK),
        "star" => dot0(52.0, 84.0, 2.5, STUDIO_MILK) + &glint(52.0, 94.0, 1.0, "#ffdf30"),
        _ => String::new(),
    };
    let face = p0(
        "M52 72C50 44 66 23 90 27Q116 29 118 55L120 79Q121 108 97 109Q70 108 55 85Z",
        skin,
    );
    let brow = roll.roll("brow", 4) as i32 - 2;
    let eye_art = if roll.roll("eyes", 5) == 0 {
        line("M76 64Q82 70 87 64M106 63Q111 68 115 62", STUDIO_INK, 2.3)
    } else {
        oval(83.0, 66.0, 2.55, 3.6, STUDIO_INK, 0.0, BLACK_INK)
            + &oval(111.0, 64.0, 2.3, 3.4, STUDIO_INK, 0.0, BLACK_INK)
    };
    let eyes = blink(
        &(g(
            &format!("translate(0 {brow})"),
            &line(
                "M73 57Q80 54 86 56M105 55Q110 53 115 55",
                STUDIO_INK,
                3.2,
            ),
        ) + &eye_art),
    );
    let nose = line("M98 63L105 78L98 80", STUDIO_INK, 1.8);
    let mouth = match roll.roll("mouth", 5) {
        0 => line("M86 87Q95 98 105 87", STUDIO_INK, 2.1),
        1 => p0("M82 85Q95 90 109 84Q104 104 87 93Z", STUDIO_MILK),
        2 => line("M89 90L100 89", STUDIO_INK, 2.2),
        3 => p0("M85 86Q96 90 106 85Q105 97 96 98Q88 97 85 86", STUDIO_INK)
            + &p0("M90 94Q94 90 102 94Q96 102 90 94", "#ff6d71"),
        _ => line("M88 90Q101 93 107 84M104 83L109 85", STUDIO_INK, 2.0),
    };
    let glasses = if roll.roll("frames", 5) < 2 {
        let choices = ["none", "round", "cat", "shades"];
        choices[roll.roll("glasses", choices.len())]
    } else {
        "none"
    };
    let specs = match glasses {
        "round" => dot(82.0, 66.0, 14.0, "#ffffff16", 2.1, STUDIO_INK)
            + &dot(112.0, 64.0, 12.0, "#ffffff16", 2.1, STUDIO_INK)
            + &line("M96 64L100 63M68 65L54 69", STUDIO_INK, 2.0),
        "cat" => p0(
            "M64 59L94 62Q95 79 79 77Q69 75 64 59ZM102 61L125 55Q124 75 111 75Q101 75 102 61Z",
            STUDIO_INK,
        ) + &line("M93 64L103 63M68 65L53 70", STUDIO_INK, 3.0)
            + &line("M73 64L77 69M110 64L114 69", STUDIO_MILK, 1.3),
        "shades" => p0(
            "M61 59L124 55L123 67Q115 78 103 71L98 65Q92 79 72 74L65 63L52 70L48 68Z",
            STUDIO_INK,
        ) + &line("M72 63L78 69M79 62L85 68M107 61L112 66", STUDIO_MILK, 1.3),
        _ => String::new(),
    };
    let blush = oval0(75.0, 78.0, 8.0, 4.0, "#ff536566")
        + &oval0(115.0, 76.0, 4.0, 3.0, "#ff536566")
        + &if roll.roll("freckles", 3) == 0 {
            dot0(71.0, 77.0, 1.1, STUDIO_INK)
                + &dot0(76.0, 80.0, 1.0, STUDIO_INK)
                + &dot0(80.0, 76.0, 1.1, STUDIO_INK)
        } else {
            String::new()
        };
    let head = |contents: &str| -> String {
        let angle = roll.roll("angle", 19) as i32 - 9;
        g(&format!("rotate({angle} 74 86)"), contents)
    };
    let outfit_idx = roll.roll("outfit", 6);
    let outfit = ["crew", "sailor", "jacket", "stripes", "rollneck", "bloom"][outfit_idx];
    let face_stack = face
        + &front
        + &ear
        + &blush
        + &eyes
        + &nose
        + &mouth
        + &specs
        + &gems;
    let figure = head(&back) + &clothes(outfit, skin, fabric) + &head(&face_stack);
    if roll.roll("direction", 2) != 0 {
        figure
    } else {
        g("translate(160 0) scale(-1 1)", &figure)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn preset_table_has_the_six_offered_choices() {
        let ids: Vec<&str> = AVATAR_PRESETS.iter().map(|p| p.id).collect();
        assert_eq!(
            ids,
            vec!["june", "axel", "kora", "skyler", "anas", "mae"]
        );
        let seeds: Vec<&str> = AVATAR_PRESETS.iter().map(|p| p.seed).collect();
        assert_eq!(seeds, vec!["June", "Axel", "Kora", "Skyler", "Anas", "Mae"]);
        assert!(AVATAR_PRESETS.iter().take(3).all(|p| p.feminine));
        assert!(AVATAR_PRESETS.iter().skip(3).all(|p| !p.feminine));
        for preset in AVATAR_PRESETS.iter() {
            assert!(is_valid_preset_id(preset.id));
            assert_eq!(preset.label, preset.seed);
        }
    }

    #[test]
    fn renders_a_distinct_svg_for_every_preset() {
        let mut seen: Vec<String> = Vec::new();
        for preset in AVATAR_PRESETS.iter() {
            let svg = studio_svg_for_preset(preset.id).expect("preset renders");
            assert_eq!(svg, studio_svg_for_preset(preset.id).expect("preset renders"));
            assert!(svg.starts_with("<svg "));
            assert!(svg.contains(r#"viewBox="0 0 160 160""#));
            assert!(svg.contains(r#"aria-label="Studio avatar""#));
            assert!(svg.contains(r#"stroke-linecap="round""#));
            assert!(!svg.contains("<style>"));
            assert!(!seen.contains(&svg), "preset {} repeats another", preset.id);
            seen.push(svg);
        }
    }

    #[test]
    fn rejects_unknown_preset_ids() {
        assert!(!is_valid_preset_id(""));
        assert!(!is_valid_preset_id("June"));
        assert!(!is_valid_preset_id("unknown"));
        assert_eq!(studio_svg_for_preset("unknown"), None);
        assert_eq!(studio_svg_for_preset(""), None);
    }

    #[test]
    fn hash_seed_matches_inkfolk_fnv1a() {
        assert_eq!(hash_seed(""), 2_166_136_261);
        assert_eq!(hash_seed("test"), 2_949_673_445);
        assert_eq!(base36(2_949_673_445), "1cs5qlh");
    }
}
