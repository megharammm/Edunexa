//! Reusable animated visuals for the V2 learning experience.
//!
//! Every animation is CSS-driven from reactive Leptos state: replaying flips
//! the animation class between two identical keyframe sets so the browser
//! restarts it without timers. `prefers-reduced-motion` is handled in
//! `learn-v2.css`.

use super::super::*;

/// The animation class for a visual. Nothing plays until the learner clicks:
/// `run == 0` means untouched, then the two identical keyframe sets alternate
/// so a replay restarts the CSS animation without timers.
fn play_class_for(run: RwSignal<u32>) -> impl Fn() -> &'static str {
    move || match run.get() {
        0 => "",
        n if n % 2 == 1 => "lv-play-a",
        _ => "lv-play-b",
    }
}

/// Ambiguous versus precise instructions, drawn by a turtle.
#[component]
pub fn InstructionTurtle(on_done: Callback<()>) -> impl IntoView {
    let mode = RwSignal::new(0u8); // 0 idle, 1 vague, 2 precise
    let run = RwSignal::new(0u32);
    let tried_vague = RwSignal::new(false);
    let tried_precise = RwSignal::new(false);
    let play_class = play_class_for(run);
    let choose = move |choice: u8| {
        mode.set(choice);
        run.update(|value| *value += 1);
        if choice == 1 {
            tried_vague.set(true);
        } else {
            tried_precise.set(true);
        }
        if tried_vague.get_untracked() && tried_precise.get_untracked() {
            on_done.run(());
        }
    };
    let caption = move || match mode.get() {
        1 => "The turtle only understands simple moves. \"Draw a square\" left it guessing...",
        2 => "Four exact moves, repeated in order, and the square appears.",
        _ => "Pick an instruction and watch the turtle follow it literally.",
    };
    view! {
        <div class="lv-visual lv-turtle">
            <div class=move || format!("lv-turtle-canvas {}", play_class())>
                <svg viewBox="0 0 320 220" role="img" aria-label="A turtle drawing on a grid">
                    <defs>
                        <pattern id="lv-turtle-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                            <circle cx="1" cy="1" r="1" fill="#3b3552"></circle>
                        </pattern>
                    </defs>
                    <rect width="320" height="220" fill="url(#lv-turtle-grid)"></rect>
                    {move || {
                        (mode.get() == 1).then(|| {
                            view! {
                                <g class="lv-vague-drawing">
                                    <path
                                        class="lv-wobble"
                                        pathLength="100"
                                        d="M 90 150 C 130 60, 180 200, 230 90 C 260 30, 150 20, 100 90"
                                    ></path>
                                    <text x="252" y="52" class="lv-question-mark">"?"</text>
                                </g>
                            }
                        })
                    }}
                    {move || {
                        (mode.get() == 2).then(|| {
                            view! {
                                <g class="lv-square">
                                    <path class="lv-seg" style="--i: 0" pathLength="100" d="M 90 60 H 210"></path>
                                    <path class="lv-seg" style="--i: 1" pathLength="100" d="M 210 60 V 180"></path>
                                    <path class="lv-seg" style="--i: 2" pathLength="100" d="M 210 180 H 90"></path>
                                    <path class="lv-seg" style="--i: 3" pathLength="100" d="M 90 180 V 60"></path>
                                </g>
                            }
                        })
                    }}
                    <g class="lv-turtle-marker" aria-hidden="true">
                        <ellipse cx="90" cy="60" rx="8" ry="5.5" fill="#34d399" opacity="0.9"></ellipse>
                        <circle cx="81" cy="58" r="2.6" fill="#34d399"></circle>
                        <circle cx="99" cy="60" r="1.6" fill="#34d399" opacity="0.7"></circle>
                    </g>
                </svg>
            </div>
            <div class="lv-turtle-choices">
                <button
                    type="button"
                    class=move || if mode.get() == 1 { "lv-instruction lv-instruction-active" } else { "lv-instruction" }
                    on:click=move |_| choose(1)
                >
                    <span class="lv-instruction-tag">"Vague"</span>
                    <span class="lv-instruction-text">"Draw a square."</span>
                </button>
                <button
                    type="button"
                    class=move || if mode.get() == 2 { "lv-instruction lv-instruction-active" } else { "lv-instruction" }
                    on:click=move |_| choose(2)
                >
                    <span class="lv-instruction-tag">"Precise"</span>
                    <span class="lv-instruction-text">"Repeat 4 times: move forward, turn right 90°."</span>
                </button>
            </div>
            <p class="lv-caption" role="status">{caption}</p>
        </div>
    }
}

/// Input, processing, output pipeline with a travelling value.
#[component]
pub fn ValueFlow(
    left: i64,
    right: i64,
    operation: &'static str,
    on_done: Callback<()>,
) -> impl IntoView {
    let result = left + right;
    let run = RwSignal::new(0u32);
    let play_class = play_class_for(run);
    let play = move |_| {
        run.update(|value| *value += 1);
        on_done.run(());
    };
    view! {
        <div class="lv-visual lv-flow">
            <div class=move || format!("lv-flow-track {}", play_class())>
                <div class="lv-flow-zone lv-flow-in">
                    <span class="lv-flow-zone-label">"INPUT"</span>
                    <div class="lv-flow-values">
                        <span class="lv-val">{left.to_string()}</span>
                        <span class="lv-val">{right.to_string()}</span>
                    </div>
                </div>
                <span class="lv-flow-arrow" aria-hidden="true">"→"</span>
                <div class="lv-flow-zone lv-flow-proc">
                    <span class="lv-flow-zone-label">"PROCESSING"</span>
                    <span class="lv-flow-op">{operation}</span>
                </div>
                <span class="lv-flow-arrow" aria-hidden="true">"→"</span>
                <div class="lv-flow-zone lv-flow-out">
                    <span class="lv-flow-zone-label">"OUTPUT"</span>
                    <span class="lv-val lv-val-result">{result.to_string()}</span>
                </div>
                <span class="lv-traveler" aria-hidden="true"></span>
            </div>
            <div class="lv-visual-actions">
                <button type="button" class="lv-btn lv-btn-small" on:click=play>
                    {move || if run.get() == 0 { "Play the animation" } else { "Replay" }}
                </button>
            </div>
            <p class="lv-caption">
                {format!("{left} and {right} go in, the machine adds them, and {result} comes out.")}
            </p>
        </div>
    }
}

/// An ordered algorithm translating into program instructions.
#[component]
pub fn AlgorithmProgram(on_done: Callback<()>) -> impl IntoView {
    const STEPS: [(&str, &str); 5] = [
        ("Fill the kettle with water", "kettle.fill(water)"),
        ("Boil the water", "kettle.boil()"),
        ("Put a tea bag in the cup", "cup.add(tea_bag)"),
        ("Pour the water into the cup", "cup.pour(kettle)"),
        ("Wait three minutes", "wait(minutes=3)"),
    ];
    let run = RwSignal::new(0u32);
    let play_class = play_class_for(run);
    let play = move |_| {
        run.update(|value| *value += 1);
        on_done.run(());
    };
    view! {
        <div class="lv-visual lv-algo">
            <div class=move || format!("lv-algo-list {}", play_class())>
                {STEPS
                    .iter()
                    .enumerate()
                    .map(|(index, (step, code))| {
                        view! {
                            <div class="lv-algo-row" style=format!("--i: {index}")>
                                <span class="lv-algo-num">{(index + 1).to_string()}</span>
                                <span class="lv-algo-text">{*step}</span>
                                <code class="lv-algo-code">{*code}</code>
                            </div>
                        }
                    })
                    .collect_view()}
            </div>
            <div class="lv-visual-actions">
                <button type="button" class="lv-btn lv-btn-small" on:click=play>
                    {move || if run.get() == 0 { "Translate to a program" } else { "Replay" }}
                </button>
            </div>
            <p class="lv-caption">
                "Same plan, two forms: readable steps for people, exact instructions for the computer."
            </p>
        </div>
    }
}

/// A short Python snippet that "runs": each line highlights in order and the
/// output lines appear afterwards. Replay restarts the whole sequence.
#[component]
pub fn CodeLines(
    lines: &'static [&'static str],
    output: &'static [&'static str],
    on_done: Callback<()>,
) -> impl IntoView {
    let run = RwSignal::new(0u32);
    let play_class = play_class_for(run);
    let play = move |_| {
        run.update(|value| *value += 1);
        on_done.run(());
    };
    let line_delay = |index: usize| format!("--delay: {:.2}s", index as f32 * 0.6);
    let output_delay = |index: usize| {
        format!(
            "--delay: {:.2}s",
            lines.len() as f32 * 0.6 + index as f32 * 0.4
        )
    };
    view! {
        <div class="lv-visual lv-code-visual">
            <div class=move || format!("lv-code-run {}", play_class())>
                <pre class="lv-code">{[lines
                    .iter()
                    .enumerate()
                    .map(|(index, line)| {
                        view! {
                            <span class="lv-code-line" style=line_delay(index)>
                                <span class="lv-code-num">{(index + 1).to_string()}</span>
                                <span class="lv-code-text">{*line}</span>
                            </span>
                        }
                    })
                    .collect_view()]}</pre>
                <div class="lv-code-output">
                    <span class="lv-code-output-label">"Output"</span>
                    {output
                        .iter()
                        .enumerate()
                        .map(|(index, line)| {
                            view! {
                                <span class="lv-code-out-line" style=output_delay(index)>
                                    {*line}
                                </span>
                            }
                        })
                        .collect_view()}
                </div>
            </div>
            <div class="lv-visual-actions">
                <button type="button" class="lv-btn lv-btn-small" on:click=play>
                    {move || if run.get() == 0 { "Run the code" } else { "Replay" }}
                </button>
            </div>
        </div>
    }
}

/// Comparison statements that flip from "?" to True or False one at a time.
#[component]
pub fn CompareValues(
    pairs: &'static [(&'static str, &'static str, &'static str, bool)],
    on_done: Callback<()>,
) -> impl IntoView {
    let run = RwSignal::new(0u32);
    let play_class = play_class_for(run);
    let play = move |_| {
        run.update(|value| *value += 1);
        on_done.run(());
    };
    view! {
        <div class="lv-visual lv-compare">
            <div class=move || format!("lv-compare-list {}", play_class())>
                {pairs
                    .iter()
                    .enumerate()
                    .map(|(index, (left, op, right, result))| {
                        let result_class = if *result { "lv-compare-true" } else { "lv-compare-false" };
                        view! {
                            <div class="lv-compare-row" style=format!("--delay: {:.2}s", index as f32 * 0.7)>
                                <code class="lv-compare-expr">{format!("{left} {op} {right}")}</code>
                                <span class=format!("lv-compare-result {result_class}")>
                                    {if *result { "True" } else { "False" }}
                                </span>
                            </div>
                        }
                    })
                    .collect_view()}
            </div>
            <div class="lv-visual-actions">
                <button type="button" class="lv-btn lv-btn-small" on:click=play>
                    {move || if run.get() == 0 { "Check each comparison" } else { "Replay" }}
                </button>
            </div>
            <p class="lv-caption">
                "Every comparison produces exactly one of two values: True or False."
            </p>
        </div>
    }
}

/// A value walking an if / elif / else chain. The score can be changed to
/// watch a different branch light up - and to see why order matters.
#[component]
pub fn BranchPath(
    start: i64,
    branches: &'static [(i64, &'static str)],
    fallback: &'static str,
    on_done: Callback<()>,
) -> impl IntoView {
    let score = RwSignal::new(start);
    let touched = RwSignal::new(false);
    let nudge = move |delta: i64| {
        score.update(|value| *value = (*value + delta).clamp(0, 100));
        if !touched.get_untracked() {
            touched.set(true);
            on_done.run(());
        }
    };
    let active = move |threshold: i64, index: usize| {
        let value = score.get();
        let taken = branches
            .iter()
            .position(|(limit, _)| value >= *limit)
            == Some(index);
        if taken { "lv-branch-active" } else { "" }
    };
    let fallback_active = move || {
        let value = score.get();
        if branches.iter().any(|(limit, _)| value >= *limit) {
            ""
        } else {
            "lv-branch-active"
        }
    };
    view! {
        <div class="lv-visual lv-branch">
            <div class="lv-branch-score">
                <span class="lv-branch-score-label">"score"</span>
                <span class="lv-branch-score-value">{move || score.get().to_string()}</span>
                <button type="button" class="lv-btn lv-btn-small" on:click=move |_| nudge(-10)>"− 10"</button>
                <button type="button" class="lv-btn lv-btn-small" on:click=move |_| nudge(10)>"+ 10"</button>
            </div>
            <div class="lv-branch-list">
                {branches
                    .iter()
                    .enumerate()
                    .map(|(index, (limit, label))| {
                        view! {
                            <div class=move || format!("lv-branch-row {}", active(*limit, index))>
                                <code class="lv-branch-cond">{format!("score >= {limit}")}</code>
                                <span class="lv-branch-label">{*label}</span>
                            </div>
                        }
                    })
                    .collect_view()}
                <div class=move || format!("lv-branch-row lv-branch-else {}", fallback_active())>
                    <code class="lv-branch-cond">"else"</code>
                    <span class="lv-branch-label">{fallback}</span>
                </div>
            </div>
            <p class="lv-caption">
                "Only the first matching branch runs - that is why the chain is written from the most specific rule down."
            </p>
        </div>
    }
}

/// A for loop over range(): each pass lights up and the running total grows.
#[component]
pub fn LoopTrack(on_done: Callback<()>) -> impl IntoView {
    const ITEMS: [(i64, i64); 5] = [(1, 1), (2, 3), (3, 6), (4, 10), (5, 15)];
    let run = RwSignal::new(0u32);
    let play_class = play_class_for(run);
    let play = move |_| {
        run.update(|value| *value += 1);
        on_done.run(());
    };
    view! {
        <div class="lv-visual lv-loop">
            <pre class="lv-code lv-loop-code">
                <span class="lv-code-line"><span class="lv-code-num">"1"</span><span class="lv-code-text">"total = 0"</span></span>
                <span class="lv-code-line"><span class="lv-code-num">"2"</span><span class="lv-code-text">"for number in range(1, 6):"</span></span>
                <span class="lv-code-line"><span class="lv-code-num">"3"</span><span class="lv-code-text">"    total += number"</span></span>
                <span class="lv-code-line"><span class="lv-code-num">"4"</span><span class="lv-code-text">"print(total)"</span></span>
            </pre>
            <div class=move || format!("lv-loop-track {}", play_class())>
                {ITEMS
                    .iter()
                    .enumerate()
                    .map(|(index, (number, total))| {
                        view! {
                            <div class="lv-loop-pass" style=format!("--delay: {:.2}s", index as f32 * 0.7)>
                                <span class="lv-loop-number">{format!("number = {number}")}</span>
                                <span class="lv-loop-arrow">"→"</span>
                                <span class="lv-loop-total">{format!("total = {total}")}</span>
                            </div>
                        }
                    })
                    .collect_view()}
            </div>
            <div class="lv-visual-actions">
                <button type="button" class="lv-btn lv-btn-small" on:click=play>
                    {move || if run.get() == 0 { "Run the loop" } else { "Replay" }}
                </button>
            </div>
            <p class="lv-caption">
                "range(1, 6) stops before 6: five passes, and the accumulator carries the total from one pass to the next."
            </p>
        </div>
    }
}
