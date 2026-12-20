//! Courses: catalog actions (price, approve, publish) and the module/lesson content editor.

use std::sync::Arc;

use rune::tok::type_;
use rune::{El, ScrollSpec, TextEdit, Waker, col, row, text};

use crate::api_types::{AdminCourse, ContentRow};
use crate::app::{AppState, Screen};
use crate::supabase::ApiError;
use crate::theme;
use crate::ui::widgets::{self, LoadState, Task};

/// One module with its lessons, from `admin_get_course_content()`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ModuleGroup {
    pub module_id: String,
    pub title: String,
    pub description: String,
    pub sort_order: i64,
    pub lessons: Vec<LessonRow>,
}

/// One lesson inside a module.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LessonRow {
    pub lesson_id: String,
    pub title: String,
    pub content: String,
    pub sort_order: i64,
    pub is_published: bool,
}

/// Groups flat content rows into modules (by module sort order) and lessons (by lesson sort
/// order). A module whose rows only have `lesson_id = None` is kept with no lessons.
pub fn group_content(rows: &[ContentRow]) -> Vec<ModuleGroup> {
    let mut rows = rows.to_vec();
    rows.sort_by_key(|row| {
        (
            row.module_sort_order,
            row.lesson_sort_order.unwrap_or(i64::MAX),
        )
    });
    let mut groups: Vec<ModuleGroup> = Vec::new();
    for row in rows {
        let position = match groups
            .iter()
            .position(|group| group.module_id == row.module_id)
        {
            Some(position) => position,
            None => {
                groups.push(ModuleGroup {
                    module_id: row.module_id.clone(),
                    title: row.module_title.clone(),
                    description: row.module_description.clone(),
                    sort_order: row.module_sort_order,
                    lessons: Vec::new(),
                });
                groups.len() - 1
            }
        };
        if let Some(lesson_id) = row.lesson_id {
            groups[position].lessons.push(LessonRow {
                lesson_id,
                title: row.lesson_title.unwrap_or_default(),
                content: row.lesson_content.unwrap_or_default(),
                sort_order: row.lesson_sort_order.unwrap_or(0),
                is_published: row.lesson_is_published.unwrap_or(false),
            });
        }
    }
    groups
}

/// Case-insensitive title/language search.
pub fn filter_courses(list: &[AdminCourse], query: &str) -> Vec<AdminCourse> {
    let query = query.trim().to_lowercase();
    list.iter()
        .filter(|course| {
            query.is_empty()
                || course.title.to_lowercase().contains(&query)
                || course.programming_language.to_lowercase().contains(&query)
        })
        .cloned()
        .collect()
}

/// What a finished course write was, so the screen only closes what it owns.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CourseWrite {
    Price,
    Approve,
    Publish,
    Module,
    Lesson,
}

/// Editable lesson fields.
pub struct LessonEdit {
    pub lesson_id: String,
    pub title: TextEdit,
    pub content: TextEdit,
    pub sort_order: TextEdit,
    pub is_published: bool,
}

/// Editable module fields.
pub struct ModuleEdit {
    pub module_id: String,
    pub title: TextEdit,
    pub description: TextEdit,
    pub sort_order: TextEdit,
    pub lessons: Vec<LessonEdit>,
}

fn edits_from_groups(groups: &[ModuleGroup]) -> Vec<ModuleEdit> {
    groups
        .iter()
        .map(|group| ModuleEdit {
            module_id: group.module_id.clone(),
            title: TextEdit::new(&group.title),
            description: TextEdit::new(&group.description),
            sort_order: TextEdit::new(group.sort_order.to_string()),
            lessons: group
                .lessons
                .iter()
                .map(|lesson| LessonEdit {
                    lesson_id: lesson.lesson_id.clone(),
                    title: TextEdit::new(&lesson.title),
                    content: TextEdit::new(&lesson.content),
                    sort_order: TextEdit::new(lesson.sort_order.to_string()),
                    is_published: lesson.is_published,
                })
                .collect(),
        })
        .collect()
}

/// Courses data and worker slots.
pub struct CoursesState {
    pub search: TextEdit,
    pub list: LoadState<Vec<AdminCourse>>,
    pub list_task: Task<Result<Vec<AdminCourse>, ApiError>>,
    pub write_task: Task<Result<(CourseWrite, String), String>>,
    /// Course whose price field is open.
    pub price_for: Option<String>,
    pub price_edit: TextEdit,
    /// Course whose content dialog is open.
    pub content_for: Option<String>,
    pub content: LoadState<Vec<ContentRow>>,
    pub content_task: Task<Result<Vec<ContentRow>, ApiError>>,
    /// Editable copy of the loaded content.
    pub module_edits: Vec<ModuleEdit>,
    /// Last write/validation error (shown in the page and dialog).
    pub error: Option<String>,
}

impl Default for CoursesState {
    fn default() -> Self {
        CoursesState {
            search: TextEdit::new(""),
            list: LoadState::Idle,
            list_task: Task::default(),
            write_task: Task::default(),
            price_for: None,
            price_edit: TextEdit::new(""),
            content_for: None,
            content: LoadState::Idle,
            content_task: Task::default(),
            module_edits: Vec::new(),
            error: None,
        }
    }
}

impl CoursesState {
    pub fn set_waker(&self, waker: &Waker) {
        self.list_task.set_waker(waker);
        self.content_task.set_waker(waker);
        self.write_task.set_waker(waker);
    }

    pub fn visible(&self) -> Vec<AdminCourse> {
        filter_courses(
            self.list.ready().map(Vec::as_slice).unwrap_or(&[]),
            &self.search.text,
        )
    }

    pub fn course(&self, id: &str) -> Option<AdminCourse> {
        self.list
            .ready()
            .and_then(|list| list.iter().find(|course| course.id == id))
            .cloned()
    }

    pub(crate) fn rebuild_edits(&mut self) {
        if let LoadState::Ready(rows) = &self.content {
            self.module_edits = edits_from_groups(&group_content(rows));
        }
    }
}

impl AppState {
    pub fn open_courses(&mut self) {
        self.screen = Screen::Courses;
        self.reload_courses();
    }

    pub fn reload_courses(&mut self) {
        self.courses.list = LoadState::Loading;
        let supabase = Arc::clone(&self.supabase);
        self.courses
            .list_task
            .submit(move || supabase.list_courses());
    }

    /// Opens the inline price editor for one course.
    pub fn open_price_editor(&mut self, id: &str) {
        let price = self
            .courses
            .course(id)
            .and_then(|course| course.price_inr)
            .map(|price| price.to_string())
            .unwrap_or_default();
        self.courses.price_for = Some(id.to_string());
        self.courses.price_edit = TextEdit::new(price);
    }

    pub fn close_price_editor(&mut self) {
        self.courses.price_for = None;
    }

    /// Saves the edited price (needs approval afterwards).
    pub fn save_price(&mut self) {
        let Some(id) = self.courses.price_for.clone() else {
            return;
        };
        let price = match self.courses.price_edit.text.trim().parse::<i64>() {
            Ok(price) if price >= 0 => price,
            _ => {
                self.courses.error = Some("Price must be a whole number of rupees.".into());
                return;
            }
        };
        let supabase = Arc::clone(&self.supabase);
        self.courses.error = None;
        self.courses.write_task.submit(move || {
            supabase
                .set_course_price(&id, price)
                .map(|_| {
                    (
                        CourseWrite::Price,
                        "Price saved. Approve it to publish.".to_string(),
                    )
                })
                .map_err(|error| error.user_message())
        });
    }

    pub fn approve_price(&mut self, id: &str) {
        let supabase = Arc::clone(&self.supabase);
        let id = id.to_string();
        self.courses.write_task.submit(move || {
            supabase
                .approve_course_price(&id)
                .map(|_| (CourseWrite::Approve, "Price approved.".to_string()))
                .map_err(|error| error.user_message())
        });
    }

    pub fn toggle_course_published(&mut self, id: &str, published: bool) {
        let supabase = Arc::clone(&self.supabase);
        let id = id.to_string();
        self.courses.write_task.submit(move || {
            supabase
                .set_course_published(&id, published)
                .map(|_| {
                    let message = if published {
                        "Course published.".to_string()
                    } else {
                        "Course unpublished.".to_string()
                    };
                    (CourseWrite::Publish, message)
                })
                .map_err(|error| error.user_message())
        });
    }

    /// Opens the content dialog and loads its modules/lessons.
    pub fn open_content(&mut self, id: &str) {
        self.courses.content_for = Some(id.to_string());
        self.courses.error = None;
        self.reload_content();
    }

    pub fn close_content(&mut self) {
        self.courses.content_for = None;
        self.courses.content = LoadState::Idle;
        self.courses.module_edits.clear();
        self.courses.error = None;
    }

    pub fn reload_content(&mut self) {
        let Some(id) = self.courses.content_for.clone() else {
            return;
        };
        self.courses.content = LoadState::Loading;
        let supabase = Arc::clone(&self.supabase);
        self.courses
            .content_task
            .submit(move || supabase.get_course_content(&id));
    }

    /// Saves one module's edited title/description/order.
    pub fn save_module(&mut self, module_id: &str) {
        let Some(edit) = self
            .courses
            .module_edits
            .iter()
            .find(|edit| edit.module_id == module_id)
        else {
            return;
        };
        let title = edit.title.text.trim().to_string();
        let description = edit.description.text.trim().to_string();
        let sort_order = match edit.sort_order.text.trim().parse::<i64>() {
            Ok(value) => value,
            Err(_) => {
                self.courses.error = Some("Module sort order must be a whole number.".into());
                return;
            }
        };
        if title.is_empty() {
            self.courses.error = Some("Module title is required.".into());
            return;
        }
        let supabase = Arc::clone(&self.supabase);
        let id = module_id.to_string();
        self.courses.error = None;
        self.courses.write_task.submit(move || {
            supabase
                .update_course_module(&id, &title, &description, sort_order)
                .map(|_| (CourseWrite::Module, "Module saved.".to_string()))
                .map_err(|error| error.user_message())
        });
    }

    /// Saves one lesson's edited fields.
    pub fn save_lesson(&mut self, lesson_id: &str) {
        let Some(edit) = self
            .courses
            .module_edits
            .iter()
            .flat_map(|module| module.lessons.iter())
            .find(|edit| edit.lesson_id == lesson_id)
        else {
            return;
        };
        let title = edit.title.text.trim().to_string();
        let content = edit.content.text.clone();
        let sort_order = match edit.sort_order.text.trim().parse::<i64>() {
            Ok(value) => value,
            Err(_) => {
                self.courses.error = Some("Lesson sort order must be a whole number.".into());
                return;
            }
        };
        let is_published = edit.is_published;
        if title.is_empty() {
            self.courses.error = Some("Lesson title is required.".into());
            return;
        }
        let supabase = Arc::clone(&self.supabase);
        let id = lesson_id.to_string();
        self.courses.error = None;
        self.courses.write_task.submit(move || {
            supabase
                .update_course_lesson(&id, &title, &content, sort_order, is_published)
                .map(|_| (CourseWrite::Lesson, "Lesson saved.".to_string()))
                .map_err(|error| error.user_message())
        });
    }

    /// Flips a lesson's published flag in the editor (saved with the lesson).
    pub fn toggle_lesson_published(&mut self, module_index: usize, lesson_index: usize) {
        if let Some(lesson) = self
            .courses
            .module_edits
            .get_mut(module_index)
            .and_then(|module| module.lessons.get_mut(lesson_index))
        {
            lesson.is_published = !lesson.is_published;
        }
    }

    /// Drains course work; true when state changed.
    pub fn poll_courses(&mut self) -> bool {
        let mut changed = false;
        let mut reload_courses = false;
        let mut toast = None;
        if let Some(result) = self.courses.list_task.poll() {
            self.courses.list = LoadState::from_api(result);
            changed = true;
        }
        if let Some(result) = self.courses.content_task.poll() {
            self.courses.content = LoadState::from_api(result);
            self.courses.rebuild_edits();
            changed = true;
        }
        if let Some(result) = self.courses.write_task.poll() {
            match result {
                Ok((kind, message)) => {
                    self.courses.error = None;
                    if kind == CourseWrite::Price {
                        self.courses.price_for = None;
                    }
                    // Never reload the content editor after a write: it would drop unsaved edits.
                    toast = Some(message);
                    reload_courses = true;
                }
                Err(error) => self.courses.error = Some(error),
            }
            changed = true;
        }
        if let Some(message) = toast {
            self.toast = Some(message);
        }
        if reload_courses {
            self.reload_courses();
        }
        changed
    }
}

fn badge(label: &str, on: bool) -> El {
    let p = theme::palette();
    widgets::pill(label, if on { p.live } else { p.muted })
}

/// The Courses page body.
pub fn view(state: &AppState) -> El {
    let mut body = widgets::scroll_body().child(
        row().w_full().child(
            widgets::text_field(&state.courses.search, "course-search", "Search courses")
                .w(320.0)
                .on_edit(|s: &mut AppState| &mut s.courses.search),
        ),
    );
    if let Some(error) = &state.courses.error {
        body = body.child(widgets::error_line(error.clone()));
    }
    match &state.courses.list {
        LoadState::Idle | LoadState::Loading => {
            body = body.child(widgets::loading_line("Loading courses…"));
        }
        LoadState::BackendPending(message) => {
            body = body.child(widgets::pending_notice(message));
        }
        LoadState::Error(error) => {
            body = body.child(
                row()
                    .w_full()
                    .gap(8.0)
                    .center_y()
                    .child(widgets::error_line(error.clone()))
                    .child(
                        widgets::secondary_button("Retry")
                            .key("courses-retry")
                            .on_press(|s: &mut AppState| s.reload_courses()),
                    ),
            );
        }
        LoadState::Ready(_) => {
            let visible = state.courses.visible();
            if visible.is_empty() {
                body = body.child(widgets::empty_state(
                    "No courses found",
                    "Clear the search.",
                ));
            }
            for course in &visible {
                body = body.child(course_row(state, course));
            }
        }
    }
    widgets::page(
        "Courses",
        "Catalog, prices and content (no create or delete)",
        body,
    )
}

fn course_row(state: &AppState, course: &AdminCourse) -> El {
    let p = theme::palette();
    let id = course.id.clone();
    let price = course
        .price_inr
        .map(|price| format!("₹{price}"))
        .unwrap_or_else(|| "No price".to_string());
    let mut actions = row().gap(4.0);
    if state.courses.price_for.as_deref() == Some(course.id.as_str()) {
        actions = actions
            .child(
                widgets::text_field(&state.courses.price_edit, "course-price", "Price (₹)")
                    .w(120.0)
                    .on_edit(|s: &mut AppState| &mut s.courses.price_edit),
            )
            .child(
                widgets::primary_button("Save price")
                    .key("course-price-save")
                    .on_press(|s: &mut AppState| s.save_price()),
            )
            .child(
                widgets::ghost_button("Cancel")
                    .key("course-price-cancel")
                    .on_press(|s: &mut AppState| s.close_price_editor()),
            );
    } else {
        let edit_id = id.clone();
        actions = actions
            .child(
                widgets::secondary_button("Price")
                    .key(format!("course-price-{}", course.id))
                    .on_press(move |s: &mut AppState| s.open_price_editor(&edit_id)),
            )
            .child(
                widgets::secondary_button("Approve price")
                    .key(format!("course-approve-{}", course.id))
                    .disabled(course.price_approved || course.price_inr.is_none())
                    .on_press({
                        let approve_id = id.clone();
                        move |s: &mut AppState| s.approve_price(&approve_id)
                    }),
            )
            .child(
                widgets::secondary_button(if course.is_published {
                    "Unpublish"
                } else {
                    "Publish"
                })
                .key(format!("course-publish-{}", course.id))
                .on_press({
                    let publish_id = id.clone();
                    let published = course.is_published;
                    move |s: &mut AppState| s.toggle_course_published(&publish_id, !published)
                }),
            )
            .child(
                widgets::secondary_button("Manage content")
                    .key(format!("course-content-{}", course.id))
                    .on_press(move |s: &mut AppState| s.open_content(&id)),
            );
    }
    col()
        .key(format!("course-{}", course.id))
        .w_full()
        .gap(6.0)
        .padding(12.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(
            row()
                .w_full()
                .gap(10.0)
                .center_y()
                .child(
                    col()
                        .grow(1.0)
                        .min_w(0.0)
                        .gap(2.0)
                        .child(text(course.title.clone()).font(type_::TITLE).color(p.text))
                        .child(widgets::muted(format!(
                            "{} · {} · {} module{} · {} lesson{}",
                            course.programming_language,
                            course.level,
                            course.module_count,
                            if course.module_count == 1 { "" } else { "s" },
                            course.lesson_count,
                            if course.lesson_count == 1 { "" } else { "s" }
                        ))),
                )
                .child(widgets::pill(price, p.accent))
                .child(badge("Approved", course.price_approved))
                .child(badge("Published", course.is_published))
                .child(actions),
        )
}

/// The content editor dialog, when a course's content is open.
pub fn overlay(state: &AppState) -> Option<El> {
    let id = state.courses.content_for.as_ref()?;
    let p = theme::palette();
    let title = state
        .courses
        .course(id)
        .map(|course| course.title)
        .unwrap_or_else(|| "Course content".to_string());
    let mut list = col().w_full().gap(10.0);
    match &state.courses.content {
        LoadState::Idle | LoadState::Loading => {
            list = list.child(widgets::loading_line("Loading content…"));
        }
        LoadState::BackendPending(message) => {
            list = list.child(widgets::pending_notice(message));
        }
        LoadState::Error(error) => {
            list = list.child(widgets::error_line(error.clone()));
        }
        LoadState::Ready(_) => {
            if state.courses.module_edits.is_empty() {
                list = list.child(widgets::empty_state(
                    "No modules",
                    "This course has no content rows.",
                ));
            }
            for (module_index, module) in state.courses.module_edits.iter().enumerate() {
                list = list.child(module_card(module_index, module));
            }
        }
    }
    if let Some(error) = &state.courses.error {
        list = list.child(widgets::error_line(error.clone()));
    }
    let content = col()
        .w(820.0)
        .h(720.0)
        .max_h_frac(0.94)
        .gap(12.0)
        .padding(20.0)
        .radius(theme::radius::LG)
        .fill(p.panel)
        .border(1.0, p.hairline)
        .child(
            row()
                .w_full()
                .center_y()
                .child(
                    col()
                        .grow(1.0)
                        .gap(1.0)
                        .child(text("Course content").font(type_::TITLE).color(p.text))
                        .child(text(title).font(type_::LABEL).color(p.muted)),
                )
                .child(
                    widgets::ghost_button("Close")
                        .key("content-close")
                        .on_press(|s: &mut AppState| s.close_content()),
                ),
        )
        .child(
            col()
                .w_full()
                .grow(1.0)
                .min_h(0.0)
                .scroll(ScrollSpec::default())
                .child(list),
        );
    Some(widgets::dialog(
        |s: &mut AppState| s.close_content(),
        content,
    ))
}

fn module_card(module_index: usize, module: &ModuleEdit) -> El {
    let p = theme::palette();
    let module_id = module.module_id.clone();
    let mut card = col()
        .w_full()
        .gap(8.0)
        .padding(12.0)
        .radius(theme::radius::MD)
        .fill(p.field)
        .border(1.0, p.hairline)
        .child(
            row()
                .w_full()
                .gap(8.0)
                .center_y()
                .child(
                    widgets::text_field(
                        &module.title,
                        &format!("module-title-{module_index}"),
                        "Module title",
                    )
                    .grow(1.0)
                    .on_edit(move |s: &mut AppState| {
                        &mut s.courses.module_edits[module_index].title
                    }),
                )
                .child(
                    widgets::text_field(
                        &module.sort_order,
                        &format!("module-order-{module_index}"),
                        "Order",
                    )
                    .w(80.0)
                    .on_edit(move |s: &mut AppState| {
                        &mut s.courses.module_edits[module_index].sort_order
                    }),
                )
                .child(
                    widgets::primary_button("Save module")
                        .key(format!("module-save-{module_index}"))
                        .on_press(move |s: &mut AppState| s.save_module(&module_id)),
                ),
        )
        .child(
            widgets::text_area(
                &module.description,
                &format!("module-desc-{module_index}"),
                "Module description",
                54.0,
            )
            .on_edit(move |s: &mut AppState| &mut s.courses.module_edits[module_index].description),
        );
    for (lesson_index, lesson) in module.lessons.iter().enumerate() {
        let lesson_id = lesson.lesson_id.clone();
        let published = lesson.is_published;
        card = card.child(
            col()
                .w_full()
                .gap(6.0)
                .padding(10.0)
                .radius(theme::radius::SM)
                .fill(p.panel)
                .child(
                    row()
                        .w_full()
                        .gap(8.0)
                        .center_y()
                        .child(
                            widgets::text_field(
                                &lesson.title,
                                &format!("lesson-title-{module_index}-{lesson_index}"),
                                "Lesson title",
                            )
                            .grow(1.0)
                            .on_edit(move |s: &mut AppState| {
                                &mut s.courses.module_edits[module_index].lessons[lesson_index]
                                    .title
                            }),
                        )
                        .child(
                            widgets::text_field(
                                &lesson.sort_order,
                                &format!("lesson-order-{module_index}-{lesson_index}"),
                                "Order",
                            )
                            .w(80.0)
                            .on_edit(move |s: &mut AppState| {
                                &mut s.courses.module_edits[module_index].lessons[lesson_index]
                                    .sort_order
                            }),
                        )
                        .child(
                            widgets::ghost_button(if published {
                                "Published ✓"
                            } else {
                                "Draft"
                            })
                            .key(format!("lesson-published-{module_index}-{lesson_index}"))
                            .on_press(move |s: &mut AppState| {
                                s.toggle_lesson_published(module_index, lesson_index)
                            }),
                        )
                        .child(
                            widgets::primary_button("Save lesson")
                                .key(format!("lesson-save-{module_index}-{lesson_index}"))
                                .on_press(move |s: &mut AppState| s.save_lesson(&lesson_id)),
                        ),
                )
                .child(
                    widgets::text_area(
                        &lesson.content,
                        &format!("lesson-content-{module_index}-{lesson_index}"),
                        "Lesson content",
                        90.0,
                    )
                    .on_edit(move |s: &mut AppState| {
                        &mut s.courses.module_edits[module_index].lessons[lesson_index].content
                    }),
                ),
        );
    }
    card
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn filters_match_case_insensitively() {
        let list = vec![
            AdminCourse {
                id: "1".into(),
                title: "Python Basics".into(),
                programming_language: "Python".into(),
                ..AdminCourse::default()
            },
            AdminCourse {
                id: "2".into(),
                title: "Rust Web".into(),
                programming_language: "Rust".into(),
                ..AdminCourse::default()
            },
        ];
        assert_eq!(filter_courses(&list, "PYTHON").len(), 1);
        assert_eq!(filter_courses(&list, "rust").len(), 1);
        assert_eq!(filter_courses(&list, "  web ").len(), 1);
        assert_eq!(filter_courses(&list, "").len(), 2);
        assert!(filter_courses(&list, "zzz").is_empty());
    }

    #[test]
    fn group_content_orders_modules_and_lessons_and_keeps_empty_modules() {
        let row = |module: &str,
                   module_order: i64,
                   lesson: Option<&str>,
                   lesson_order: Option<i64>| ContentRow {
            module_id: module.into(),
            module_title: format!("Module {module}"),
            module_description: String::new(),
            module_sort_order: module_order,
            lesson_id: lesson.map(str::to_string),
            lesson_title: lesson.map(|l| format!("Lesson {l}")),
            lesson_content: lesson.map(|_| "body".to_string()),
            lesson_sort_order: lesson_order,
            lesson_is_published: lesson.map(|_| true),
        };
        let rows = vec![
            row("b", 2, Some("b2"), Some(2)),
            row("a", 1, Some("a2"), Some(2)),
            row("b", 2, None, None),
            row("a", 1, Some("a1"), Some(1)),
            row("c", 3, None, None),
        ];
        let groups = group_content(&rows);
        let ids: Vec<&str> = groups
            .iter()
            .map(|group| group.module_id.as_str())
            .collect();
        assert_eq!(ids, vec!["a", "b", "c"]);
        let lessons: Vec<&str> = groups[0]
            .lessons
            .iter()
            .map(|lesson| lesson.lesson_id.as_str())
            .collect();
        assert_eq!(lessons, vec!["a1", "a2"]);
        assert!(groups[2].lessons.is_empty());
    }
}
