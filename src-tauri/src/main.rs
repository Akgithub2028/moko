// Moko runs without a console window: Moko is the whole UI.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    moko_lib::run()
}
