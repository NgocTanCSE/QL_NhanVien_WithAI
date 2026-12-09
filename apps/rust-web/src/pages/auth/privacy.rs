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

use dioxus::prelude::*;

use crate::components::layout::PublicLayout;

#[component]
pub fn Privacy() -> Element {
    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Chính sách Bảo mật" }
                div { class: "card", style: "max-width:none;margin-top:18px;",
                    p { "Chúng tôi thu thập thông tin ứng viên (họ tên, email, SĐT, CV) chỉ để phục vụ quy trình tuyển dụng." }
                    p { "Dữ liệu được truy cập theo phân quyền: ứng viên chỉ xem dữ liệu của mình; HR/Admin xem theo vai trò." }
                    p { "Liên hệ HR để yêu cầu chỉnh sửa hoặc xoá dữ liệu." }
                }
            }
        }
    }
}
