//! `Hr` — dashboard HR (port dashboard/hr/page.tsx).
//! GET /reports/dashboard (stats + statusDist) + GET /applications?status=NEW,
//! 4 métics, shortcut HRIS, danh sách hồ sơ mới chờ duyệt (PUT status, xuất CSV).

use dioxus::prelude::*;
use serde::Deserialize;

use super::helpers::{download_csv, iso_datetime};
use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::Table;
use crate::pages::dashboard::ApplicationSummary;
use crate::pages::dashboard::{is_hr_admin, DashboardShell};
use crate::router::Route;

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct HrStats {
    total_jobs: Option<i64>,
    total_applications: Option<i64>,
    pending_interviews: Option<i64>,
    total_users: Option<i64>,
    status_dist: Option<Vec<serde_json::Value>>,
}

fn stat_i64(v: &serde_json::Value, key: &str) -> i64 {
    v.get(key).and_then(|x| x.as_i64()).unwrap_or(0)
}

#[component]
pub fn Hr() -> Element {
    let mut stats = use_signal(|| None::<HrStats>);
    let mut apps = use_signal(|| None::<Vec<ApplicationSummary>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    use_future(move || {
        let mut stats = stats;
        let mut apps = apps;
        let mut error = error;
        let mut loading = loading;
        async move {
            loading.set(true);
            match api::get_json::<HrStats>("/reports/dashboard").await {
                Ok(s) => stats.set(Some(s)),
                Err(e) => error.set(Some(e.message)),
            }
            match api::get_json::<Vec<ApplicationSummary>>("/applications?status=NEW").await {
                Ok(list) => apps.set(Some(list)),
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let update_status = move |id: String, status: String| {
        let mut apps = apps;
        spawn(async move {
            match api::put_json::<serde_json::Value>(
                &format!("/applications/{id}/status"),
                &serde_json::json!({ "status": status }),
            )
            .await
            {
                Ok(_) => {
                    toast_ok("Cập nhật trạng thái thành công");
                    if let Ok(list) =
                        api::get_json::<Vec<ApplicationSummary>>("/applications?status=NEW").await
                    {
                        apps.set(Some(list));
                    }
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let export_csv = move |_| {
        let apps = apps.read().clone().unwrap_or_default();
        if apps.is_empty() {
            toast_err("Không có dữ liệu để xuất CSV");
            return;
        }
        let rows = apps
            .iter()
            .map(|a| {
                vec![
                    a.candidate
                        .as_ref()
                        .and_then(|c| c.full_name.clone())
                        .unwrap_or_default(),
                    a.candidate
                        .as_ref()
                        .and_then(|c| c.email.clone())
                        .unwrap_or_default(),
                    a.job
                        .as_ref()
                        .and_then(|j| j.title.clone())
                        .unwrap_or_default(),
                    format!("{}", a.ai_matching_score.unwrap_or(0.0)),
                ]
            })
            .collect::<Vec<_>>();
        download_csv(
            "recent_applications.csv",
            &["Tên Ứng viên", "Email", "Vị trí", "AI Match %"],
            &rows,
        );
        toast_ok("Đã tải file CSV");
    };

    let stats_val = stats.read().clone();
    let apps_val = apps.read().clone().unwrap_or_default();
    let loading_val = loading();
    let error_val = error.read().clone();
    // Hồ sơ mới = entry statusDist tên NEW.
    let new_count = stats_val
        .as_ref()
        .and_then(|s| s.status_dist.as_ref())
        .map(|dist| {
            dist.iter()
                .find(|v| v.get("name").and_then(|n| n.as_str()) == Some("NEW"))
                .and_then(|v| v.get("value").and_then(|x| x.as_i64()))
                .unwrap_or(0)
        })
        .unwrap_or(0);
    let allowed = is_hr_admin();

    let rows: Vec<(String, String, String, String, f64, String)> = apps_val
        .iter()
        .map(|app| {
            (
                app.id.clone(),
                app.candidate
                    .as_ref()
                    .and_then(|c| c.full_name.clone())
                    .unwrap_or_default(),
                app.candidate
                    .as_ref()
                    .and_then(|c| c.email.clone())
                    .unwrap_or_default(),
                app.job
                    .as_ref()
                    .and_then(|j| j.title.clone())
                    .unwrap_or_default(),
                app.ai_matching_score.unwrap_or(0.0),
                if app.ai_matching_score.unwrap_or(0.0) > 80.0 {
                    "badge badge-success".to_string()
                } else {
                    "badge badge-info".to_string()
                },
            )
        })
        .collect();
    let apps_empty = rows.is_empty();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Workspace Nhân Sự" }
            p { class: "page-subtitle", "Tổng quan tuyển dụng và quản trị nhân sự." }
            if !allowed {
                div { class: "error", style: "margin-top:14px;",
                    "Quyền không đủ — cần vai trò HR hoặc ADMIN để xem trang này." }
            }
            if loading_val { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }

            // ---------- Metrics ----------
            div { style: "display:grid; grid-template-columns:repeat(4, 1fr); gap:16px; margin-top:18px;",
                {
                    let metrics = [
                        ("TIN TUYỂN DỤNG", stats_val.as_ref().and_then(|s| s.total_jobs).unwrap_or(0), "Active", true),
                        ("HỒ SƠ MỚI", new_count, "+24 today", true),
                        ("PHỎNG VẤN SẮP TẾ", stats_val.as_ref().and_then(|s| s.pending_interviews).unwrap_or(0), "In 7 days", true),
                        ("TỔNG NHÂN VIÊN", stats_val.as_ref().and_then(|s| s.total_users).unwrap_or(0), "System", true),
                    ];
                    rsx! {
                        for (label, value, trend, _up) in metrics {
                            div { class: "card",
                                p { class: "hint", style: "font-size:10px; font-weight:800; text-transform:uppercase; letter-spacing:.12em; opacity:.55;", "{label}" }
                                div { style: "display:flex; justify-content:space-between; align-items:flex-end;",
                                    h3 { style: "font-size:28px; font-weight:900; margin:0;", "{value}" }
                                    span { class: "badge badge-info", "{trend}" }
                                }
                            }
                        }
                    }
                }
            }

            // ---------- HRIS shortcuts ----------
            div { style: "display:grid; grid-template-columns:repeat(3, 1fr); gap:16px; margin-top:18px;",
                Link { to: Route::Users {}, style: "text-decoration:none; color:inherit;",
                    div { class: "card", style: "text-align:center; padding:24px 16px;",
                        h4 { style: "font-size:11px; font-weight:900; letter-spacing:.15em; text-transform:uppercase; margin:12px 0 4px;", "Quản lý nhân sự" }
                        p { class: "hint", "Danh sách nhân viên, hồ sơ & lương" }
                    }
                }
                Link { to: Route::HrLeaves {}, style: "text-decoration:none; color:inherit;",
                    div { class: "card", style: "text-align:center; padding:24px 16px;",
                        h4 { style: "font-size:11px; font-weight:900; letter-spacing:.15em; text-transform:uppercase; margin:12px 0 4px;", "Duyệt nghỉ phép" }
                        p { class: "hint", "Xem và phê duyệt đơn từ nhân viên" }
                    }
                }
                Link { to: Route::HrPayslips {}, style: "text-decoration:none; color:inherit;",
                    div { class: "card", style: "text-align:center; padding:24px 16px;",
                        h4 { style: "font-size:11px; font-weight:900; letter-spacing:.15em; text-transform:uppercase; margin:12px 0 4px;", "Quản lý lương" }
                        p { class: "hint", "Chốt lương và theo dõi chi phí" }
                    }
                }
            }

            // ---------- Recent applications ----------
            div { class: "card", style: "margin-top:18px; max-width:none;",
                div { style: "display:flex; justify-content:space-between; align-items:center;",
                    div { style: "font-weight:800;", "Hồ sơ mới chờ duyệt" }
                    div { style: "display:flex; gap:8px;",
                        button { class: "btn btn-ghost", r#type: "button", onclick: export_csv, "Xuất CSV" }
                        Link { to: Route::DashboardJobs {}, style: "font-size:13px; font-weight:700; color:var(--accent);", "Xem tất cả" }
                    }
                }
                Table {
                    thead {
                        tr {
                            th { "Ứng viên" }
                            th { "Vị trí" }
                            th { "AI Match" }
                            th { style: "text-align:right;", "Thao tác" }
                        }
                    }
                    tbody {
                        if apps_empty {
                            tr { td { colspan: "4", class: "hint", style: "text-align:center; padding:40px;", "Chưa có hồ sơ mới nào cần duyệt" } }
                        }
                        for (app_id, name, email, title, score, badge_class) in rows {
                            {
                            let accept_id = app_id.clone();
                            let reject_id = app_id.clone();
                            rsx! {
                            tr { key: "{app_id}",
                                td {
                                    div { style: "display:flex; align-items:center; gap:10px;",
                                        div { style: "width:28px; height:28px; border-radius:50%; background:var(--surface-2); display:flex; align-items:center; justify-content:center; font-weight:800; color:var(--muted);", "{name.chars().next().unwrap_or('?')}" }
                                        div {
                                            div { style: "font-weight:700;", "{name}" }
                                            div { class: "hint", "{email}" }
                                        }
                                    }
                                }
                                td {
                                    div { style: "font-weight:700;", "{title}" }
                                    div { class: "hint", "Ứng tuyển từ {email}" }
                                }
                                td { style: "text-align:center;", span { class: badge_class, "{score}%" } }
                                td { style: "text-align:right;",
                                    div { style: "display:flex; justify-content:flex-end; gap:6px;",
                                        button { class: "btn btn-ghost", r#type: "button", onclick: move |_| update_status(accept_id.clone(), "REVIEWING".to_string()), "Duyệt" }
                                        button { class: "btn btn-danger", r#type: "button", onclick: move |_| update_status(reject_id.clone(), "REJECTED".to_string()), "Từ chối" }
                                    }
                                }
                            }
                            } }
                        }
                    }
                }
            }
        }
    }
}
