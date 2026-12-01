# CloudNow — Cliente Windows (Etapa 5.1)

Cliente nativo de escritorio para la plataforma de cloud gaming. Construido con **Tauri v2 + React + TypeScript**. Se conecta al matchmaker en Vercel y lanza **Moonlight** hacia los hosts de TensorDock.

## Estructura

```
client-windows/
├── package.json              # Dependencias Node (Tauri, React, Tailwind)
├── vite.config.ts            # Build Vite
├── tauri.conf.json           # Configuración Tauri (CSP, ventanas, bundle)
├── tsconfig.json             # TypeScript estricto
├── tsconfig.node.json
├── postcss.config.js
├── tailwind.config.js
├── index.html
├── src/
│   ├── main.tsx              # Punto de entrada React
│   ├── App.tsx               # UI: catálogo, matchmaker, modal de sesión
│   └── lib/api.ts            # Llamadas a /api/games y /api/matchmaker (Vercel)
└── src-tauri/
    ├── Cargo.toml            # Dependencias Rust
    └── src/
        └── main.rs           # Comandos Tauri: launch_moonlight, get_current_session, stop_session
```

## Requisitos previos (Windows)

1. **Node.js 18+** y **npm**
2. **Rust** (via [rustup](https://rustup.rs/))
3. **C++ Build Tools** (Visual Studio Build Tools con "Desktop development with C++")
4. **Moonlight** instalado en el Windows cliente ([moonlight-stream.org](https://moonlight-stream.org/)) y agregado al `PATH`
5. Cuenta en TensorDock con al menos una VM desplegada (o usar datos simulados)

## Instalación y desarrollo

Desde la carpeta `client-windows`:

```powershell
# Instalar dependencias de Node
npm install

# Ejecutar en modo desarrollo (Vite + Tauri)
npm run tauri dev
```

Esto abrirá una ventana de escritorio conectada a `http://localhost:5173` con el backend de Tauri escuchando comandos Rust.

## Build para producción

```powershell
npm run build
```

Genera el instalador `.msi` o `.exe` en `src-tauri/target/release/` (o `target/release/bundle` según configuración de Tauri).

## Cómo funciona el flujo

1. Al abrir la app, consume `GET https://...vercel.app/api/games` y muestra el catálogo de juegos (200+ títulos).
2. Al hacer clic en una tarjeta, llama a `POST /api/matchmaker` con `userId`, `gameId` y `preferredRegion`.
3. El matchmaker responde con la IP del host de TensorDock disponible.
4. La app invoca el comando Tauri `launch_moonlight` con esa IP, que intenta ejecutar `moonlight stream <IP>` en Windows.
5. Se muestra un modal con la IP, el nodo y un botón para desconectar.

## Notas de la Fase 5.1

- El motor de streaming real (`moonlight-common-c` embebido vía FFI) se integrará en una sub-etapa posterior. Por ahora el cliente lanza el binario de Moonlight si está instalado; si no, muestra la IP para conectar manualmente.
- El watchdog de 3 segundos y la terminación automática de sesión ya están implementados en el host (`host-setup/watchdog.ps1`) y en el endpoint `/api/admin/sessions/watchdog-kill`.
- El precio por hora se gestiona desde el panel admin en `/games` y se almacena en `game-prices.json`; el matchmaker lo usa para calcular el cobro por minuto.

## Variables de entorno

Si necesitas cambiar la URL del backend, edita `client-windows/src/lib/api.ts`:

```ts
const API_BASE = "https://tu-proyecto.vercel.app";
```

## Próximos pasos (Etapa 5.2)

- Empaquetado y auto-actualización con Tauri Updater.
- Firma del instalador EXE.
- Integración de `moonlight-common-c` vía FFI para eliminar la dependencia de Moonlight instalado por el usuario.
