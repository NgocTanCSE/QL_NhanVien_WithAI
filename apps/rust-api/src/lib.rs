//! Thư viện crate — main binary + seed binary dùng chung.

// SQLx query_as dùng tuple nhiều cột; alias type sẽ làm mất tính trực quan.
#![allow(clippy::type_complexity)]

pub mod auth;
pub mod config;
pub mod db;
pub mod error;
pub mod middleware;
pub mod modules;
pub mod response;
pub mod state;
