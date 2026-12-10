// Notification-area icon: Open, Weekly recap, Settings, Pause, Quit.

use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Emitter, Manager, Wry};
#[cfg(target_os = "windows")]
use tauri::Theme;

use crate::i18n::{n_, t};
use crate::island::WINDOW_LABEL;

/// The menu's items, id and English label, in order. The labels are shown in
/// the interface language (i18n.rs) and follow it when it changes.
const ITEMS: [(&str, &str); 5] = [
    ("open", n_("Open Moko")),
    ("recap", n_("Weekly recap")),
    ("settings", n_("Settings…")),
    ("pause", n_("Pause")),
    ("quit", n_("Quit")),
];

/// Kept so a language change relabels the menu without rebuilding the tray.
struct Items(Vec<(&'static str, MenuItem<Wry>)>);

fn moko_icon(dark_background: bool) -> Option<Image<'static>> {
    let png: &[u8] = if dark_background {
        include_bytes!("../../moko-assets/brand/tray-light-32.png")
    } else {
        include_bytes!("../../moko-assets/brand/tray-dark-32.png")
    };
    let rgba = image::load_from_memory_with_format(png, image::ImageFormat::Png).ok()?.into_rgba8();
    let (width, height) = rgba.dimensions();
    Some(Image::new_owned(rgba.into_raw(), width, height))
}

#[cfg(target_os = "linux")]
fn dark_panel(settings: &gtk::Settings) -> bool {
    use gtk::prelude::ObjectExt;
    settings.property::<bool>("gtk-application-prefer-dark-theme")
        || settings.property::<Option<String>>("gtk-theme-name")
            .is_some_and(|name| name.to_ascii_lowercase().contains("dark"))
}

pub fn build(app: &AppHandle) -> tauri::Result<()> {
    let mut items = Vec::new();
    for (id, label) in ITEMS {
        items.push((label, MenuItem::with_id(app, id, t(label), true, None::<&str>)?));
    }
    let [open, recap, settings, pause, quit] = [0, 1, 2, 3, 4].map(|i| &items[i].1);
    let sep1 = PredefinedMenuItem::separator(app)?;
    let sep2 = PredefinedMenuItem::separator(app)?;

    let menu = Menu::with_items(app, &[open, recap, &sep1, settings, pause, &sep2, quit])?;
    app.manage(Items(items));

    let mut builder = TrayIconBuilder::with_id("moko")
        .tooltip("Moko")
        .menu(&menu)
        .on_menu_event(|app: &AppHandle, event| match event.id.as_ref() {
            "quit" => app.exit(0),
            "settings" => crate::show_settings_window(app),
            // The Moko window: dictation, notes and every setting.
            "open" => crate::show_hub(app, None),
            id => {
                let _ = app.emit_to(WINDOW_LABEL, "tray", id.to_string());
            }
        });

    #[cfg(target_os = "windows")]
    let window = app.get_webview_window(WINDOW_LABEL);
    #[cfg(target_os = "windows")]
    let dark = crate::controls::taskbar_dark()
        .unwrap_or_else(|| window.as_ref().and_then(|window| window.theme().ok()) != Some(Theme::Light));
    #[cfg(target_os = "linux")]
    let gtk_settings = gtk::Settings::default();
    #[cfg(target_os = "linux")]
    let dark = gtk_settings.as_ref().is_none_or(dark_panel);

    if let Some(icon) = moko_icon(dark).or_else(|| app.default_window_icon().cloned()) {
        builder = builder.icon(icon);
    }

    let tray = builder.build(app)?;
    #[cfg(target_os = "windows")]
    if let Some(window) = window {
        window.on_window_event(move |event| {
            if let tauri::WindowEvent::ThemeChanged(theme) = event {
                let dark = crate::controls::taskbar_dark().unwrap_or(theme == &Theme::Dark);
                let _ = tray.set_icon(moko_icon(dark));
            }
        });
    }
    #[cfg(target_os = "linux")]
    if let Some(settings) = gtk_settings {
        use gtk::prelude::ObjectExt;
        for property in ["gtk-theme-name", "gtk-application-prefer-dark-theme"] {
            let tray = tray.clone();
            settings.connect_notify_local(Some(property), move |settings, _| {
                let _ = tray.set_icon(moko_icon(dark_panel(settings)));
            });
        }
    }
    Ok(())
}

/// Relabels the menu in the current language.
pub fn retitle(app: &AppHandle) {
    let Some(items) = app.try_state::<Items>() else { return };
    for (label, item) in &items.0 {
        let _ = item.set_text(t(label));
    }
}
