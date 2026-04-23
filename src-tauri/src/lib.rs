mod parser;
mod rule_tester;

use std::collections::HashMap;
use std::fs;

use parser::{RuleItem, SurgeConfig};
use rule_tester::MatchResult;

#[tauri::command]
fn parse_conf(text: String) -> SurgeConfig {
    parser::parse(&text)
}

#[tauri::command]
fn serialize_conf(config: SurgeConfig) -> String {
    parser::serialize(&config)
}

#[tauri::command]
fn read_conf(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| format!("read failed: {}", e))
}

#[tauri::command]
fn write_conf(path: String, content: String) -> Result<(), String> {
    fs::write(&path, content).map_err(|e| format!("write failed: {}", e))
}

#[tauri::command]
fn test_rules(
    rules: Vec<RuleItem>,
    input: String,
    rule_sets: Option<HashMap<String, Vec<RuleItem>>>,
) -> MatchResult {
    let sets = rule_sets.unwrap_or_default();
    rule_tester::test_with_sets(&rules, &input, &sets)
}

#[tauri::command]
fn load_rule_set(path: String) -> Result<Vec<RuleItem>, String> {
    let text = fs::read_to_string(&path).map_err(|e| format!("read failed: {}", e))?;
    Ok(parser::parse_rule_set(&text))
}

#[derive(serde::Serialize)]
struct ProfileEntry {
    path: String,
    name: String,
}

fn default_profiles_dir() -> Option<std::path::PathBuf> {
    #[cfg(target_os = "macos")]
    {
        let home = std::env::var_os("HOME")?;
        Some(
            std::path::PathBuf::from(home)
                .join("Library/Application Support/Surge/Profiles"),
        )
    }
    #[cfg(not(target_os = "macos"))]
    {
        None
    }
}

#[tauri::command]
fn surge_profiles_dir(custom: Option<String>) -> Option<String> {
    if let Some(c) = custom.filter(|s| !s.is_empty()) {
        return Some(c);
    }
    default_profiles_dir().map(|p| p.to_string_lossy().to_string())
}

#[tauri::command]
fn list_surge_profiles(custom: Option<String>) -> Result<Vec<ProfileEntry>, String> {
    let dir = if let Some(c) = custom.filter(|s| !s.is_empty()) {
        std::path::PathBuf::from(c)
    } else {
        match default_profiles_dir() {
            Some(p) => p,
            None => return Ok(vec![]),
        }
    };
    if !dir.exists() {
        return Ok(vec![]);
    }
    let mut out = vec![];
    let read = fs::read_dir(&dir).map_err(|e| format!("read dir failed: {}", e))?;
    for entry in read.flatten() {
        let p = entry.path();
        if !p.is_file() {
            continue;
        }
        let ext = p.extension().and_then(|s| s.to_str()).unwrap_or("");
        if ext != "conf" && ext != "txt" {
            continue;
        }
        let name = p
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_string();
        out.push(ProfileEntry {
            path: p.to_string_lossy().to_string(),
            name,
        });
    }
    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(out)
}

#[tauri::command]
fn open_in_ide(path: String, ide: String) -> Result<(), String> {
    use std::process::Command;

    let p = std::path::Path::new(&path);
    if !p.exists() {
        return Err(format!("File does not exist: {}", path));
    }

    let key = ide.to_lowercase();

    #[cfg(target_os = "macos")]
    {
        // Map editor key -> macOS app bundle name
        let app_name: Option<&str> = match key.as_str() {
            "vscode" | "code" | "visual-studio-code" => Some("Visual Studio Code"),
            "cursor" => Some("Cursor"),
            "sublime" | "subl" | "sublime-text" => Some("Sublime Text"),
            "zed" => Some("Zed"),
            "webstorm" => Some("WebStorm"),
            "idea" | "intellij" => Some("IntelliJ IDEA"),
            "pycharm" => Some("PyCharm"),
            "nova" => Some("Nova"),
            "xcode" => Some("Xcode"),
            "textmate" | "mate" => Some("TextMate"),
            "bbedit" => Some("BBEdit"),
            "default" => None,
            _ => None,
        };
        let mut cmd = Command::new("open");
        if let Some(app) = app_name {
            cmd.arg("-a").arg(app);
        }
        cmd.arg(&path);
        let out = cmd.output().map_err(|e| format!("spawn failed: {}", e))?;
        if !out.status.success() {
            let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
            return Err(if stderr.is_empty() {
                format!("open failed (exit {})", out.status)
            } else {
                stderr
            });
        }
        return Ok(());
    }

    #[cfg(not(target_os = "macos"))]
    {
        // Map editor key -> CLI binary likely on PATH
        let bin: &str = match key.as_str() {
            "vscode" | "code" | "visual-studio-code" => "code",
            "cursor" => "cursor",
            "sublime" | "subl" | "sublime-text" => "subl",
            "zed" => "zed",
            "webstorm" => "webstorm",
            "idea" | "intellij" => "idea",
            "pycharm" => "pycharm",
            "default" => {
                #[cfg(target_os = "windows")]
                {
                    return Command::new("cmd")
                        .args(["/C", "start", "", &path])
                        .status()
                        .map(|_| ())
                        .map_err(|e| format!("start failed: {}", e));
                }
                #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
                {
                    "xdg-open"
                }
            }
            other => other,
        };
        Command::new(bin)
            .arg(&path)
            .spawn()
            .map(|_| ())
            .map_err(|e| format!("spawn {} failed: {}", bin, e))
    }
}

#[tauri::command]
fn create_empty_conf(path: String, content: String) -> Result<(), String> {
    let p = std::path::Path::new(&path);
    if p.exists() {
        return Err(format!("File already exists: {}", path));
    }
    if let Some(parent) = p.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("mkdir failed: {}", e))?;
    }
    fs::write(p, content).map_err(|e| format!("write failed: {}", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            parse_conf,
            serialize_conf,
            read_conf,
            write_conf,
            test_rules,
            load_rule_set,
            surge_profiles_dir,
            list_surge_profiles,
            create_empty_conf,
            open_in_ide
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
