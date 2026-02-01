#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use wax_core::reader::WaxReader;

#[derive(serde::Serialize)]
struct AppFileEntry {
    path: String,
    mime_type: String,
    size: u64,
}

#[tauri::command]
fn list_archive_files(archive_path: &str) -> Result<Vec<AppFileEntry>, String> {
    let reader = WaxReader::open(archive_path).map_err(|e| e.to_string())?;
    
    let entries = reader.list_files().map_err(|e| e.to_string())?;

    let app_entries = entries.into_iter().map(|e| AppFileEntry {
        path: e.path,
        mime_type: e.mime_type,
        size: e.size,
    }).collect();

    Ok(app_entries)
}

#[tauri::command]
fn read_archive_file(archive_path: &str, file_path: &str) -> Result<Vec<u8>, String> {
    let mut reader = WaxReader::open(archive_path).map_err(|e| e.to_string())?;
    let data = reader.get_file_data(file_path).map_err(|e| e.to_string())?;
    Ok(data)
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![list_archive_files, read_archive_file])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}