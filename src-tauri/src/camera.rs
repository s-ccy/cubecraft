use std::{cell::Cell, rc::Rc};

use gtk::prelude::*;
use webkit2gtk::{
    glib::translate::ToGlibPtr, PermissionRequestExt, UserMediaPermissionRequest,
    UserMediaPermissionRequestExt, WebView, WebViewExt,
};

fn is_bundled_origin(uri: &str) -> bool {
    let Ok(url) = tauri::Url::parse(uri) else {
        return false;
    };
    url.scheme() == "tauri"
        && url.host_str() == Some("localhost")
        && url.port().is_none()
        && url.username().is_empty()
        && url.password().is_none()
}

pub fn install(webview: &WebView) {
    webview.connect_permission_request(|webview, request| {
        let Some(media) = request.downcast_ref::<UserMediaPermissionRequest>() else {
            request.deny();
            return true;
        };
        // The safe bindings expose audio/video flags but not WebKit's display flag.
        // SAFETY: media is a live WebKitUserMediaPermissionRequest on the GTK thread.
        let display = unsafe {
            webkit2gtk::ffi::webkit_user_media_permission_is_for_display_device(
                media.to_glib_none().0,
            ) != 0
        };
        let Some(uri) = webview.uri() else {
            request.deny();
            return true;
        };
        if !is_bundled_origin(uri.as_str())
            || !media.is_for_video_device()
            || media.is_for_audio_device()
            || display
        {
            request.deny();
            return true;
        }
        let Some(parent) = webview
            .toplevel()
            .and_then(|widget| widget.downcast::<gtk::Window>().ok())
        else {
            request.deny();
            return true;
        };

        let dialog = gtk::MessageDialog::new(
            Some(&parent),
            gtk::DialogFlags::MODAL | gtk::DialogFlags::DESTROY_WITH_PARENT,
            gtk::MessageType::Question,
            gtk::ButtonsType::None,
            "Allow CubeCraft to use your camera to scan a cube?",
        );
        dialog.add_button("Deny", gtk::ResponseType::No);
        dialog.add_button("Allow", gtk::ResponseType::Yes);
        dialog.set_default_response(gtk::ResponseType::No);

        let pending = Rc::new(Cell::new(true));
        let request_for_response = request.clone();
        let pending_for_response = Rc::clone(&pending);
        let weak_webview = webview.downgrade();
        dialog.connect_response(move |dialog, response| {
            if pending_for_response.replace(false) {
                let same_page = weak_webview
                    .upgrade()
                    .and_then(|view| view.uri())
                    .is_some_and(|current| current == uri && is_bundled_origin(current.as_str()));
                if response == gtk::ResponseType::Yes && same_page {
                    request_for_response.allow();
                } else {
                    request_for_response.deny();
                }
            }
            // SAFETY: no widget state is accessed after destruction.
            unsafe { dialog.destroy() };
        });

        let request_for_destroy = request.clone();
        dialog.connect_destroy(move |_| {
            if pending.replace(false) {
                request_for_destroy.deny();
            }
        });
        dialog.show_all();
        true
    });
}

#[cfg(test)]
mod tests {
    use super::is_bundled_origin;

    #[test]
    fn allows_only_bundled_local_origin() {
        assert!(is_bundled_origin("tauri://localhost/index.html"));
        for uri in [
            "http://localhost:1420/",
            "https://tauri.localhost/",
            "tauri://localhost.evil/",
            "tauri://localhost:1234/",
            "tauri://user@localhost/",
            "not a url",
        ] {
            assert!(!is_bundled_origin(uri), "{uri}");
        }
    }
}
