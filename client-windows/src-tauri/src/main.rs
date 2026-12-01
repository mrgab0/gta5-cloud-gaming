#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Command, State, Manager};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use std::process::Command as StdCommand;

#[derive(Clone, Serialize, Deserialize)]
struct GameSession {
    server_ip: String,
    server_name: String,
    session_id: String,
    game_title: String,
}

#[derive(Default)]
struct AppState {
    current_session: Mutex<Option<GameSession>>,
}

// Comando: conectar al host de streaming usando Moonlight si está instalado
#[tauri::command]
fn launch_moonlight(state: State<'_, AppState>, ip: String) -> Result<String, String> {
    // Guardar sesión en estado
    let session = GameSession {
        server_ip: ip.clone(),
        server_name: ip.clone(),
        session_id: format!("{}-{}", ip, std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs()),
        game_title: String::from("Cloud Game"),
    };
    *state.current_session.lock().unwrap() = Some(session.clone());

    // Intentar lanzar Moonlight (cliente instalado en Windows)
    // Si no está instalado, se muestra un error amigable para instalarlo
    let output = StdCommand::new("moonlight")
        .args(&["stream", &ip])
        .output();

    match output {
        Ok(_) => Ok(format!("Moonlight lanzado hacia {}", ip)),
        Err(e) => Err(format!("Moonlight no está instalado o no se encontró en PATH: {}", e)),
    }
}

#[tauri::command]
fn get_current_session(state: State<'_, AppState>) -> Option<GameSession> {
    state.current_session.lock().unwrap().clone()
}

#[tauri::command]
fn stop_session() -> Result<String, String> {
    // Enviar señal de cierre al proceso de moonlight si es posible
    // Por ahora devolvemos éxito; en siguiente etapa se integra con watchdog
    Ok(String::from("Sesión detenida"))
}

fn main() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            launch_moonlight,
            get_current_session,
            stop_session
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
