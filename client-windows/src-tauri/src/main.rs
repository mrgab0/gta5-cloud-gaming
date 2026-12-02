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
    moonlight_proc: std::sync::Mutex<Option<std::process::Child>>,
}

#[command]
fn launch_moonlight(state: State<'_, AppState>, ip: String) -> Result<String, String> {
    // Guardar sesión en estado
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

    // Buscar moonlight.exe embebido en los recursos de la app
    let exe_path = std::env::current_exe()
        .map_err(|e| e.to_string())?
        .parent()
        .ok_or("No se pudo obtener el directorio de la app")?
        .join("resources")
        .join("moonlight")
        .join("bin")
        .join("moonlight.exe");

    if !exe_path.exists() {
        return Err(format!(
            "Motor de streaming no encontrado en: {}\n\nEjecutá el script de setup para descargar Moonlight embebido.",
            exe_path.display()
        ));
    }

    // Lanzar moonlight.exe embebido
    let child = StdCommand::new(&exe_path)
        .args(&["stream", &ip])
        .spawn()
        .map_err(|e| format!("No se pudo lanzar el motor de streaming: {}", e))?;

    *state.moonlight_proc.lock().map_err(|e| e.to_string())? = Some(child);

    Ok(format!("Stream iniciado hacia {}", ip))
}

#[command]
fn get_current_session(state: State<'_, AppState>) -> Result<String, String> {
    let session = state.current_session.lock().map_err(|e| e.to_string())?;
    match &*session {
        Some(s) => serde_json::to_string(s).map_err(|e| e.to_string()),
        None => Ok(String::new()),
    }
}

#[command]
fn stop_session(state: State<'_, AppState>) -> Result<String, String> {
    // Matar el proceso de moonlight si está corriendo
    if let Ok(mut guard) = state.moonlight_proc.lock() {
        if let Some(mut child) = guard.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }

    // También intentar taskkill por si acaso
    let _ = StdCommand::new("taskkill")
        .args(&["/F", "/IM", "moonlight.exe"])
        .output();

    // Limpiar sesión
    *state.current_session.lock().map_err(|e| e.to_string())? = None;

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
