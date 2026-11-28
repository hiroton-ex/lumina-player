use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_fs::FsExt;
use walkdir::WalkDir;

const MEDIA_EXTENSIONS: &[&str] = &[
    "mp4", "webm", "mkv", "avi", "mov", "mp3", "wav", "flac", "ogg", "aac", "m4a", "jpg", "jpeg",
    "png", "webp", "gif", "svg", "bmp",
];

const OPEN_FILES_EVENT: &str = "lumina-open-files";

#[derive(Debug, Clone, Serialize)]
pub struct MediaFile {
    pub path: String,
    pub name: String,
    pub extension: String,
    pub kind: String,
}

struct OpenFileState {
    pending: Mutex<Vec<String>>,
}

fn classify_kind(ext: &str) -> &'static str {
    match ext {
        "mp4" | "webm" | "mkv" | "avi" | "mov" => "video",
        "mp3" | "wav" | "flac" | "ogg" | "aac" | "m4a" => "audio",
        "jpg" | "jpeg" | "png" | "webp" | "gif" | "svg" | "bmp" => "image",
        _ => "unknown",
    }
}

fn kind_allowed(kind: &str, kinds: Option<&[String]>) -> bool {
    match kinds {
        None => true,
        Some(list) if list.is_empty() => true,
        Some(list) => list.iter().any(|k| k == kind),
    }
}

fn scan_directory(dir: &Path, kinds: Option<&[String]>) -> Vec<MediaFile> {
    let mut files = Vec::new();

    for entry in WalkDir::new(dir)
        .follow_links(true)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        if !entry.file_type().is_file() {
            continue;
        }

        let path = entry.path();
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.to_lowercase())
            .unwrap_or_default();

        if !MEDIA_EXTENSIONS.contains(&ext.as_str()) {
            continue;
        }

        let media_kind = classify_kind(&ext);
        if !kind_allowed(media_kind, kinds) {
            continue;
        }

        let name = path
            .file_stem()
            .and_then(|n| n.to_str())
            .unwrap_or("不明")
            .to_string();

        files.push(MediaFile {
            path: path.to_string_lossy().to_string(),
            name,
            extension: ext,
            kind: media_kind.to_string(),
        });
    }

    files.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    files
}

fn trim_os_arg(raw: &str) -> String {
    let mut t = raw.trim().to_string();
    if t.starts_with('"') && t.ends_with('"') && t.len() >= 2 {
        t = t[1..t.len() - 1].to_string();
    }
    t.trim().to_string()
}

fn paths_from_args<I, S>(args: I) -> Vec<PathBuf>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let mut files = Vec::new();
    for (i, maybe_file) in args.into_iter().enumerate() {
        if i == 0 {
            continue;
        }
        let maybe_file = trim_os_arg(maybe_file.as_ref());
        if maybe_file.is_empty() || maybe_file.starts_with('-') {
            continue;
        }
        if let Ok(url) = url::Url::parse(&maybe_file) {
            if url.scheme() == "file" {
                if let Ok(path) = url.to_file_path() {
                    files.push(path);
                    continue;
                }
            }
        }
        files.push(PathBuf::from(maybe_file));
    }
    files
}

fn path_for_frontend(path: &Path) -> String {
    path.canonicalize()
        .unwrap_or_else(|_| path.to_path_buf())
        .to_string_lossy()
        .into_owned()
}

fn allow_opened_files(app: &AppHandle, files: &[PathBuf]) {
    let asset_protocol_scope = app.asset_protocol_scope();
    let fs_scope = app.fs_scope();
    for file in files {
        let _ = asset_protocol_scope.allow_file(file);
        let _ = fs_scope.allow_file(file);
    }
}

fn focus_main_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }
}

fn queue_open_files(app: &AppHandle, files: &[PathBuf]) -> Vec<String> {
    if files.is_empty() {
        return Vec::new();
    }
    allow_opened_files(app, files);
    let paths: Vec<String> = files.iter().map(|p| path_for_frontend(p)).collect();
    app.state::<OpenFileState>()
        .pending
        .lock()
        .unwrap()
        .extend(paths.clone());
    paths
}

fn dispatch_open_files(app: &AppHandle, files: Vec<PathBuf>) {
    if files.is_empty() {
        return;
    }
    let paths = queue_open_files(app, &files);
    let _ = app.emit_to("main", OPEN_FILES_EVENT, &paths);
    let _ = app.emit(OPEN_FILES_EVENT, &paths);
    focus_main_window(app);
}

#[tauri::command]
fn take_pending_opened_files(state: State<OpenFileState>) -> Vec<String> {
    state.pending.lock().unwrap().clone()
}

#[tauri::command]
fn ack_pending_opened_files(state: State<OpenFileState>) {
    state.pending.lock().unwrap().clear();
}

#[tauri::command]
fn scan_media_folder(
    folder_path: String,
    kinds: Option<Vec<String>>,
) -> Result<Vec<MediaFile>, String> {
    let path = PathBuf::from(&folder_path);
    if !path.is_dir() {
        return Err(format!("フォルダが見つかりません: {folder_path}"));
    }
    Ok(scan_directory(&path, kinds.as_deref()))
}

#[tauri::command]
fn check_gpu_upscale_available() -> bool {
    true
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            let paths = paths_from_args(argv);
            dispatch_open_files(app, paths);
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .manage(OpenFileState {
            pending: Mutex::new(Vec::new()),
        })
        .invoke_handler(tauri::generate_handler![
            scan_media_folder,
            check_gpu_upscale_available,
            take_pending_opened_files,
            ack_pending_opened_files,
        ])
        .setup(|app| {
            #[cfg(any(windows, target_os = "linux"))]
            {
                let paths = paths_from_args(std::env::args());
                if !paths.is_empty() {
                    queue_open_files(&app.handle(), &paths);
                }
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Lumina Player の起動に失敗しました")
        .run(|app, event| {
            #[cfg(any(target_os = "macos", target_os = "ios", target_os = "android"))]
            if let tauri::RunEvent::Opened { urls } = event {
                let files: Vec<PathBuf> = urls
                    .into_iter()
                    .filter_map(|url| url.to_file_path().ok())
                    .collect();
                dispatch_open_files(&app, files);
            }
        });
}