// Copyright 2026 NgocTanCSE (Lê Ngọc Tân)
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

//! `/` — port page.tsx: hero + jobs mới (GET /jobs/public) + link.
//! Featured jobs (isFeatured) — nếu không có thì lấy 3 jobs đầu (port y hệt React).

use dioxus::prelude::*;

use crate::api;
use crate::components::icon::Icon;
use crate::components::layout::PublicLayout;
use crate::router::Route;
use crate::types::JobDto;

#[component]
pub fn Home() -> Element {
    let jobs = use_signal(|| None::<Vec<JobDto>>);
    let loading = use_signal(|| true);
    let load_error = use_signal(|| None::<String>);

    use_future(move || {
        let mut jobs = jobs;
        let mut loading = loading;
        let mut load_error = load_error;
        async move {
            match api::get_json::<Vec<JobDto>>("/jobs/public").await {
                Ok(list) => jobs.set(Some(list)),
                Err(e) => load_error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let jobs_list = jobs.read().clone();
    let featured: Vec<JobDto> = jobs_list
        .as_ref()
        .map(|list| {
            list.iter()
                .filter(|j| j.is_featured == Some(true))
                .cloned()
                .take(3)
                .collect()
        })
        .unwrap_or_default();
    let display_jobs: Vec<JobDto> = if !featured.is_empty() {
        featured
    } else {
        jobs_list
            .as_ref()
            .map(|list| list.iter().take(3).cloned().collect())
            .unwrap_or_default()
    };
    let badge_text = if jobs_list.as_ref().map(|l| !l.is_empty()).unwrap_or(false) {
        format!("Đang mở {} vị trí mới", jobs_list.as_ref().unwrap().len())
    } else {
        "Cơ hội nghề nghiệp đang chờ bạn".to_string()
    };

    rsx! {
        PublicLayout {
            // ---- Hero ----
            section { class: "hero",
                div { class: "hero-glow" }
                div { class: "hero-inner",
                    div { class: "hero-badge",
                        Icon { name: "sparkles", class: "icon hero-badge-icon" }
                        "{badge_text}"
                    }
                    h1 { class: "hero-title",
                        "Kết nối tài năng với cơ hội"
                        br {}
                        span { "thông qua nền tảng tuyển dụng thông minh" }
                    }
                    p { class: "hero-sub",
                        "Nền tảng ATS Premium tích hợp AI giúp tự động hoá quy trình lọc hồ sơ, chấm điểm ứng viên và tối ưu quy trình tuyển dụng."
                    }
                    Link { to: Route::Jobs {},
                        div { class: "hero-cta",
                            span { "Xem vị trí tuyển dụng" }
                            Icon { name: "arrow-right", class: "icon icon-xs hero-cta-arrow" }
                        }
                    }

                    // ---- Jobs mới ----
                    div { class: "jobs-section",
                        div { class: "section-head",
                            h2 { "Vị trí nổi bật" }
                            Link { to: Route::Jobs {}, class: "section-head-link",
                                "Xem tất cả"
                                Icon { name: "arrow-right", class: "icon icon-xs section-head-link-arrow" }
                            }
                        }
                        if loading() {
                            div { class: "jobs-grid",
                                { (0..3).map(|_| rsx! {
                                    div { class: "job-card",
                                        span { class: "job-card-icon", style: "background:var(--accent-soft);color:var(--accent-hi);", Icon { name: "building" } }
                                        div { class: "job-card-mock" }
                                        SkeletonPlaceholder {}
                                    }
                                }) }
                            }
                        } else if let Some(msg) = load_error.read().clone() {
                            div { class: "empty-state",
                                p { class: "empty-state-title", "Không tải được danh sách việc làm" }
                                p { class: "empty-state-sub", "{msg}" }
                                Link { to: Route::Jobs {}, "Thử lại" }
                            }
                        } else {
                            div { class: "jobs-grid",
                                { display_jobs.iter().enumerate().map(|(i, job)| {
                                    let id = job.id.clone();
                                    let title = job.title.clone();
                                    let dept = department(job);
                                    let bg = icon_bg(i);
                                    let icon = match i % 3 { 0 => "building", 1 => "layers", _ => "briefcase" };
                                    rsx! {
                                        Link { to: Route::JobDetail { id }, class: "job-card",
                                            if job.is_featured == Some(true) {
                                                div { class: "job-card-flag",
                                                    Icon { name: "star", class: "icon icon-xs" }
                                                    "NỔI BẬT"
                                                }
                                            }
                                            span { class: "job-card-icon", style: "background:{bg};", Icon { name: icon } }
                                            h3 { class: "job-card-title", "{title}" }
                                            div { class: "job-card-dept", "{dept}" }
                                            p { class: "job-card-desc",
                                                "Gia nhập đội ngũ {title} tại ATS Premium để cùng chúng tôi kiến tạo các giải pháp đột phá."
                                            }
                                            div { class: "job-card-cta",
                                                "Ứng tuyển ngay"
                                                Icon { name: "arrow-right", class: "icon icon-xs job-card-cta-arrow" }
                                            }
                                        }
                                    }
                                }) }
                            }
                        }
                    }
                }
            }
        }
    }
}

#[component]
fn SkeletonPlaceholder() -> Element {
    rsx! {
        div { class: "space-y",
            div { class: "skeleton", style: "width:70%;height:14px;border-radius:7px;" }
            div { class: "skeleton", style: "width:90%;height:12px;border-radius:6px;" }
            div { class: "skeleton", style: "width:40%;height:12px;border-radius:6px;" }
        }
    }
}

fn icon_bg(i: usize) -> &'static str {
    match i % 3 {
        0 => "var(--accent-soft)",
        1 => "var(--surface-2)",
        _ => "rgba(255,180,0,.16)",
    }
}

fn department(job: &JobDto) -> String {
    job.department
        .clone()
        .unwrap_or_else(|| "Không xác định".to_string())
}
