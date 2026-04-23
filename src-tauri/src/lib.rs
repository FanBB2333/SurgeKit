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
            load_rule_set
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
