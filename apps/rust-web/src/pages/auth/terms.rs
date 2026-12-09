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
pub fn Terms() -> Element {
    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Điều khoản Sử dụng" }
                div { class: "card", style: "max-width:none;margin-top:18px;",
                    p { "Khi sử dụng hệ thống, bạn đồng ý cung cấp thông tin chính xác và không lạm dụng dịch vụ." }
                    p { "Tài khoản ứng viên chỉ được dùng cho mục đích ứng tuyển; hành vi gian lận bài test sẽ bị huỷ kết quả." }
                    p { "Hệ thống có thể tạm ngừng để bảo trì, nâng cấp." }
                }
            }
        }
    }
}
