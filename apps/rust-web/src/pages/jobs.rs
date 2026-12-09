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

//! `/jobs` — port jobs/page.tsx: danh sách việc làm public (GET /jobs/public),
//! search theo title/department, badge department, số ứng tuyển, urgent <7ngày, salary.

use dioxus::prelude::*;

use crate::api;
use crate::components::icon::Icon;
use crate::components::layout::PublicLayout;
use crate::components::ui::{Badge, BadgeKind, Input};
use crate::router::Route;
use crate::types::{format_date, format_salary, is_urgent, JobDto};

#[component]
pub fn Jobs() -> Element {
    let jobs = use_signal(|| None::<Vec<JobDto>>);
    let loading = use_signal(|| true);
    let load_error = use_signal(|| None::<String>);
    let mut search = use_signal(|| String::new());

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

    let filtered: Vec<JobDto> = jobs
        .read()
        .clone()
        .map(|list| {
            let q = search.read().to_lowercase();
            list.into_iter()
                .filter(|j| {
                    j.title.to_lowercase().contains(&q)
                        || j.department
                            .as_deref()
                            .unwrap_or("")
                            .to_lowercase()
                            .contains(&q)
                })
                .collect()
        })
        .unwrap_or_default();

    rsx! {
        PublicLayout {
            div { class: "container page-jobs",
                div { class: "jobs-header",
                    h1 { class: "page-title", "Cơ Hời Nghề Nghiệp" }
                    p { class: "page-subtitle",
                        "Tham gia cùng chúng tôi để tạo ra những sản phẩm thay đổi cuộc sống hàng triệu người sử dụng."
                    }
                    div { class: "search-box",
                        Icon { name: "search", class: "icon search-icon" }
                        Input {
                            r#type: "search",
                            placeholder: "Tìm kiếm vị trí, phòng ban...",
                            value: search(),
                            onchange: move |e: FormEvent| search.set(e.value()),
                        }
                    }
                }

                if loading() {
                    div { class: "empty-state loading",
                        div { class: "spinner" }
                        p { class: "loading-label", "Đang tải dữ liệu..." }
                    }
                } else if let Some(msg) = load_error.read().clone() {
                    div { class: "empty-state",
                        p { class: "empty-state-title", "Không tải được danh sách việc làm" }
                        p { class: "empty-state-sub", "{msg}" }
                        Link { to: Route::Jobs {}, "Thử lại" }
                    }
                } else {
                    div { class: "jobs-grid",
                        { filtered.iter().map(|job| {
                            let id = job.id.clone();
                            let title = job.title.clone();
                            let dept = job.department.clone().unwrap_or_else(|| "Không xác định".to_string());
                            let salary = format_salary(job.salary_min, job.salary_max);
                            let urgent = is_urgent(job.deadline.clone());
                            let deadline_fmt = format_date(job.deadline.clone());
                            let count = job.applications_count();
                            rsx! {
                                Link { to: Route::JobDetail { id }, class: "job-card",
                                    div { class: "job-card-top",
                                        Badge { kind: BadgeKind::Info, text: dept.clone() }
                                        div { class: "job-card-meta",
                                            Icon { name: "users", class: "icon icon-xs" }
                                            "{count} ứng tuyển"
                                        }
                                        if urgent {
                                            div { class: "job-card-urgent",
                                                span { class: "job-card-urgent-dot" }
                                                "GẤP"
                                            }
                                        }
                                    }
                                    h3 { class: "job-card-title", "{title}" }
                                    div { class: "job-card-rows",
                                        div { class: "job-card-row",
                                            Icon { name: "briefcase", class: "icon icon-xs job-card-row-icon" }
                                            span { class: "job-card-row-label", "Mức lương" }
                                            span { class: "job-card-row-value", "{salary}" }
                                        }
                                        div { class: "job-card-row",
                                            Icon { name: "map-pin", class: "icon icon-xs job-card-row-icon" }
                                            span { class: "job-card-row-label", "Phòng ban" }
                                            span { class: "job-card-row-value", "{dept}" }
                                        }
                                        div { class: "job-card-row",
                                            Icon { name: "clock", class: "icon icon-xs job-card-row-icon" }
                                            span { class: "job-card-row-label", "Hạn nộp" }
                                            span { class: "job-card-row-value", "{deadline_fmt}" }
                                        }
                                    }
                                    div { class: "job-card-cta",
                                        "Chi Tiết Vai Trò"
                                        Icon { name: "arrow-right", class: "icon icon-xs job-card-cta-arrow" }
                                    }
                                }
                            }
                        }) }
                    }
                    if filtered.is_empty() {
                        div { class: "empty-state",
                            Icon { name: "search", class: "icon icon-lg empty-state-icon" }
                            h3 { class: "empty-state-title", "Không tìm thấy vị trí phù hợp" }
                            p { class: "empty-state-sub", "Thử tìm kiếm với từ khóa khác hoặc quay lại sau nhé." }
                            button { class: "link-btn", onclick: move |_| search.set(String::new()), "Xóa bộ lọc" }
                        }
                    }
                }
            }
        }
    }
}
