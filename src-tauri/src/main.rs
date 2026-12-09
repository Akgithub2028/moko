// Moko runs without a console window: Moko is the whole UI.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // `moko --voice-brief …` runs the morning's voice brief and exits.
    if let Some(code) = moko_lib::cli() {
        std::process::exit(code);
    }
    moko_lib::run()
}
