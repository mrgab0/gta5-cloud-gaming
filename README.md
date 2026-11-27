# Cloud Gaming Host en TensorDock (GTA V + Sunshine + Moonlight)

Infraestructura automatizada para desplegar y configurar servidores de Cloud Gaming en la nube barata de TensorDock (~$0.25–$0.40/hora).

---

## Estructura del Proyecto

```
gta5/
├── host-setup/
│   ├── setup-host.ps1         # Script de automatización en la VM Windows
│   └── config/
│       ├── sunshine.conf      # Preset NVENC optimizado para latencia ultrabaja
│       └── apps.json          # Mapeo de apps (Desktop, Steam Big Picture, GTA V)
├── orchestrator/
│   ├── tensordock_api.py      # Cliente Python oficial para la API de TensorDock
│   ├── deploy.py              # CLI para encender, listar, apagar y destruir VMs
│   └── config.example.json    # Plantilla de credenciales y parámetros de VM
└── README.md
```

---

## Flujo de Trabajo (Paso a Paso)

### 1. Configurar Credenciales de TensorDock
Copia el archivo de configuración en tu PC local:
```powershell
Copy-Item orchestrator\config.example.json orchestrator\config.json
```
Edita `orchestrator\config.json` con tu `api_key` y `api_token` de tu cuenta de [TensorDock](https://marketplace.tensordock.com).

---

### 2. Desplegar una VM de Gaming con un solo comando
Ejecuta desde la terminal local:
```powershell
python orchestrator\deploy.py launch --name gta5-cloud --gpu rtx3060 --storage 150
```
- Esto solicitará una VM con **Windows Server 2022**, 1x **NVIDIA RTX 3060**, 16 GB RAM y 150 GB SSD.

---

### 3. Obtener la IP y Conectar por RDP
Para consultar las máquinas activas y su IP:
```powershell
python orchestrator\deploy.py list
```
Conéctate por **Escritorio Remoto de Windows (mstsc)** a la IP pública proporcionada.

---

### 4. Ejecutar el Bootstrap en la VM
Dentro de la máquina virtual de TensorDock:
1. Abre **PowerShell como Administrador**.
2. Copia la carpeta `host-setup` o clona este repositorio.
3. Ejecuta el script de aprovisionamiento:
```powershell
.\host-setup\setup-host.ps1
```
El script automáticamente:
- Activa el plan de energía de **Máximo Rendimiento**.
- Abre los puertos requeridos en el Firewall de Windows (TCP `47984, 47989, 47990, 48010`; UDP `47998-48002, 48010`).
- Descarga e instala **ViGEmBus** (emulación de mandos Xbox para clientes).
- Descarga e instala **Sunshine** configurado con el encoder NVENC optimizado.

---

### 5. Instalar GTA V y Vincular Moonlight
1. Dentro de la VM, abre Steam / Rockstar Launcher e instala GTA V en el SSD de 150 GB.
2. Abre la interfaz web de Sunshine en la VM (`https://localhost:47990`).
3. En tu PC cliente (o el de tus usuarios en LATAM):
   - Abre **Moonlight Game Streaming**.
   - Agrega la IP pública de la VM.
   - Introduce el código PIN de 4 dígitos en el panel web de Sunshine.
4. **¡Listo!** El stream correrá a 60 FPS con decodificación directa por hardware.

---

### 6. Ahorro de Costos (Apagar cuando no se use)
Para no pagar costos de GPU mientras no estés jugando, apaga la instancia desde tu terminal local:
```powershell
python orchestrator\deploy.py stop --id <SERVER_ID>
```
El disco de 150 GB con GTA V queda guardado (costo mínimo de ~$5–$7/mes) y el cobro por hora de GPU ($0.30/h) se detiene de inmediato. Para volver a jugar:
```powershell
python orchestrator\deploy.py start --id <SERVER_ID>
```
