#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::process::Command as StdCommand;
use tauri::{command, generate_context, generate_handler, Builder, State};

#[derive(Clone, Serialize, Deserialize)]
struct GameSession {
    server_ip: String,
    server_name: String,
    session_id: String,
    game_title: String,
}

#[derive(Default)]
struct AppState {
    current_session: std::sync::Mutex<Option<GameSession>>,
}

#[command]
fn launch_moonlight(state: State<'_, AppState>, ip: String) -> Result<String, String> {
    let session = GameSession {
        server_ip: ip.clone(),
        server_name: ip.clone(),
        session_id: format!("{}-{}", ip, std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map_err(|e| e.to_string())?
            .as_secs()),
        game_title: String::from("Cloud Game"),
    };
    *state.current_session.lock().map_err(|e| e.to_string())? = Some(session.clone());

    let output = StdCommand::new("moonlight")
        .args(&["stream", &ip])
        .output()
        .map_err(|e| format!("No se pudo ejecutar Moonlight: {}", e))?;

    if output.status.success() {
        Ok(format!("Moonlight lanzado hacia {}", ip))
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        Err(format!("Moonlight terminó con error: {}", stderr))
    }
}

#[command]
fn get_current_session(state: State<'_, AppState>) -> Result<String, String> {
    let session = state.current_session.lock().map_err(|e| e.to_string())?;
    match &*session {
        Some(s) => serde_json::to_string(s).map_err(|e: serde_json::Error| e.to_string()),
        None => Ok(String::new()),
    }
}

#[command]
fn stop_session() -> Result<String, String> {
    let _ = StdCommand::new("taskkill")
        .args(&["/F", "/IM", "moonlight.exe"])
        .output();
    Ok(String::from("Sesión detenida"))
}

fn main() {
    Builder::default()
        .manage(AppState::default())
        .invoke_handler(generate_handler![
            launch_moonlight,
            get_current_session,
            stop_session
        ])
        .run(generate_context!())
        .expect("error while running tauri application");
}
