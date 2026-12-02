# CloudNow — Cliente Windows (Etapa 5.1)

Cliente nativo de escritorio para la plataforma de cloud gaming.
**100% autocontenido:** no requiere que el usuario instale Moonlight ni ningún otro programa externo. El motor de streaming viaja embebido dentro de la aplicación.

## Estructura

```
client-windows/
├── package.json              # Dependencias Node (Tauri, React, Tailwind)
├── vite.config.ts            # Build Vite
├── tsconfig.json             # TypeScript estricto
├── tsconfig.node.json
├── postcss.config.js
├── tailwind.config.js
├── index.html
├── scripts/
│   └── download-moonlight.ps1  # Descarga y embebe Moonlight dentro de la app
├── src/
│   ├── main.tsx              # Punto de entrada React
│   ├── App.tsx               # UI: catálogo, matchmaker, modal de sesión
│   └── lib/api.ts            # Llamadas a /api/games y /api/matchmaker (Vercel)
└── src-tauri/
    ├── Cargo.toml            # Dependencias Rust
    ├── Cargo.lock
    ├── build.rs              # Script de build Tauri
    ├── tauri.conf.json       # Configuración Tauri (CSP, ventanas, bundle)
    ├── resources/
    │   └── moonlight/
    │       └── bin/
    │           ├── .gitkeep          # Aquí va moonlight.exe embebido
    │           └── moonlight.exe     # Descargado automáticamente (ver abajo)
    └── src/
        └── main.rs           # Comandos Tauri: launch_moonlight, get_current_session, stop_session
```

## Requisitos previos (solo para desarrollo/compilar)

1. **Node.js 18+** y **npm**
2. **Rust** (via [rustup](https://rustup.rs/))
3. **C++ Build Tools** (Visual Studio Build Tools con "Desktop development with C++")

> **El usuario final NO necesita instalar nada de esto.** Solo ejecuta el .exe generado.

## Cómo tener Moonlight embebido (sin instalar nada en el PC del usuario)

### Opción A: Descarga automática (recomendado)

Desde PowerShell en la carpeta `client-windows`:

```powershell
.\scripts\download-moonlight.ps1
```

Esto descarga Moonlight desde GitHub y lo coloca en `src-tauri/resources/moonlight/bin/moonlight.exe`.

### Opción B: Copia manual

Coloca `moonlight.exe` en:
```
client-windows/src-tauri/resources/moonlight/bin/moonlight.exe
```

## Instalación y desarrollo

Desde la carpeta `client-windows`:

```powershell
# 1. Instalar dependencias de Node
npm install

# 2. Descargar e embebir Moonlight (una sola vez)
.\scripts\download-moonlight.ps1

# 3. Ejecutar en modo desarrollo
npm run tauri dev
```

## Build para producción (genera el .exe)

```powershell
npm run tauri build
```

Genera el instalador `.msi` y el ejecutable `.exe` en:
```
client-windows/src-tauri/target/release/bundle/
client-windows/src-tauri/target/release/cloudnow-client.exe
```

El `.exe` es portable: lo puedes copiar a cualquier Windows y funciona sin instalar Moonlight por separado.

## Cómo funciona el flujo

1. Al abrir la app, consume `GET https://...vercel.app/api/games` y muestra el catálogo de juegos.
2. Al hacer clic en una tarjeta, llama a `POST /api/matchmaker` con `userId`, `gameId` y `preferredRegion`.
3. El matchmaker responde con la IP del host de TensorDock disponible.
4. La app invoca el comando Tauri `launch_moonlight` con esa IP, que ejecuta el `moonlight.exe` **embebido** en `resources/moonlight/bin/`.
5. Se muestra un modal con la IP, el nodo y un botón para desconectar.

## Notas de la Fase 5.1

- El motor de streaming es **moonlight-qt** (protocolo NVIDIA GameStream / NVSTREAM) embebido como ejecutable dentro de la app.
- El watchdog de 3 segundos y la terminación automática de sesión ya están implementados en el host (`host-setup/watchdog.ps1`) y en el endpoint `/api/admin/sessions/watchdog-kill`.
- El precio por hora se gestiona desde el panel admin en `/games` y se almacena en `game-prices.json`; el matchmaker lo usa para calcular el cobro por minuto.
- **Objetivo futuro (Etapa 5.2+):** Compilar `moonlight-common-c` directamente como biblioteca Rust vía FFI, eliminando incluso el ejecutable `moonlight.exe` embebido para ser 100% biblioteca nativa.

## Variables de entorno

Si necesitas cambiar la URL del backend, edita `client-windows/src/lib/api.ts`:

```ts
const API_BASE = "https://tu-proyecto.vercel.app";
```

## Próximos pasos (Etapa 5.2)

- Arreglar el ícono `.ico` para que el instalador `.msi` se genere correctamente
- Agregar auto-actualización con Tauri Updater
- Firmar el instalador EXE para distribución
