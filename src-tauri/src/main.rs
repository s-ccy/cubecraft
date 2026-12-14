#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(target_os = "linux")]
mod camera;

fn main() {
    let builder = tauri::Builder::default();

    #[cfg(target_os = "linux")]
    let builder = builder.setup(|app| {
        use tauri::Manager;

        let window = app.get_webview_window("main").ok_or("missing main window")?;
        window.with_webview(|webview| camera::install(&webview.inner()))?;
        Ok(())
    });

    #[cfg(target_os = "macos")]
    let builder = builder.on_permission_request(|webview, kind| {
        use tauri::webview::{PermissionKind, PermissionResponse};

        if webview.label() == "main" && kind == PermissionKind::Camera {
            PermissionResponse::Default
        } else {
            PermissionResponse::Deny
        }
    });

    builder
        .run(tauri::generate_context!())
        .expect("error while running CubeCraft");
}
