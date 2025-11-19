# 🏢 Valery Fashion - Demo de Arquitectura de TI

Este proyecto es una **maqueta educativa** que demuestra la arquitectura de TI de una empresa llamada Valery Fashion. Todo está **mockeado** (sin conexiones reales a nube) para facilitar la explicación y demostración en vivo.

## 📋 Tabla de Contenidos

- [Objetivo](#objetivo)
- [Arquitectura](#arquitectura)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Instalación](#instalación)
- [Ejecución](#ejecución)
- [Flujo de Demo](#flujo-de-demo)
- [Servicios](#servicios)
- [Cómo Usar en una Presentación](#cómo-usar-en-una-presentación)

## 🎯 Objetivo

Este proyecto **NO es un sistema de producción**, sino una **maqueta limpia** que evidencia la estructura de la arquitectura:

```
Usuario → Portal Web (DMZ) → API Gateway → Servicios Internos (ERP) → Capa de Datos (Mock de Oracle)
```

Incluye servicios de soporte: monitoreo, backups, y región secundaria de contingencia.

## 📐 Arquitectura

### Diagrama ASCII del Flujo

```
┌─────────────┐
│   Internet  │
│  (Usuario)  │
└──────┬──────┘
       │
       ↓
┌─────────────────────────────────┐
│         DMZ                     │
│  ┌──────────────────────────┐   │
│  │   Portal Web (Frontend)  │   │
│  │      Puerto: 3000         │   │
│  └───────────┬──────────────┘   │
│              │                   │
│  ┌───────────▼──────────────┐   │
│  │    API Gateway           │   │
│  │    Puerto: 3001          │   │
│  └───────────┬──────────────┘   │
└──────────────┼──────────────────┘
               │
               ↓
┌──────────────────────────────────────────────┐
│      Subred de Servidores de Aplicación      │
│  ┌────────────────────────────────────────┐  │
│  │         ERP Service                    │  │
│  │         Puerto: 3002                   │  │
│  │  Módulos: Marketing, Compras,          │  │
│  │          Logística, Producción,        │  │
│  │          Ventas, RRHH, Contabilidad   │  │
│  └──────────────┬─────────────────────────┘  │
└─────────────────┼────────────────────────────┘
                  │
                  ↓
┌──────────────────────────────────────────────┐
│         Subred de Base de Datos              │
│  ┌────────────────────────────────────────┐  │
│  │         DB Mock (Oracle)               │  │
│  │         Puerto: 3003                   │  │
│  │  Simula: Tablas Oracle (orders,        │  │
│  │          inventory, customers)         │  │
│  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────┘

┌──────────────────────────────────────────────┐
│    Subred de Servicios de Soporte            │
│  ┌──────────────┐  ┌──────────────┐         │
│  │  Monitoring  │  │   Backup     │         │
│  │  Puerto:3004 │  │   Puerto:3005│         │
│  └──────────────┘  └──────────────┘         │
│                                               │
│  ┌────────────────────────────────────────┐  │
│  │      DR Region (Región Secundaria)     │  │
│  │      Puerto: 3006                      │  │
│  │      Región: us-west-2                 │  │
│  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────┘
```

### Flujo de Datos

1. **Usuario** accede al **Portal Web** (DMZ)
2. **Portal Web** hace peticiones a **API Gateway**
3. **API Gateway** enruta a **ERP Service**
4. **ERP Service** consulta/actualiza **DB Mock** (Oracle)
5. **ERP Service** y **API Gateway** envían logs a **Monitoring**
6. **Backup Service** puede realizar backups de **DB Mock**
7. **DR Region** replica datos desde la región primaria

## 📁 Estructura del Proyecto

```
valery-fashion-architecture-demo/
├── apps/
│   ├── portal-web/          # Frontend React (DMZ)
│   │   ├── src/
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   └── api-gateway/          # API Gateway / Balanceador (DMZ)
│       ├── src/
│       └── package.json
│
├── services/
│   ├── erp-service/          # Servicio ERP (Subred de Aplicación)
│   │   ├── src/
│   │   └── package.json
│   │
│   ├── db-mock/              # Mock de Oracle DB (Subred de BD)
│   │   ├── src/
│   │   └── package.json
│   │
│   ├── monitoring/           # Monitoreo/Logs (Subred de Soporte)
│   │   ├── src/
│   │   └── package.json
│   │
│   ├── backup-service/       # Backups (Subred de Soporte)
│   │   ├── src/
│   │   └── package.json
│   │
│   └── dr-region/            # Región Secundaria (Subred de Soporte)
│       ├── src/
│       └── package.json
│
├── data/                     # Datos mock (generados en runtime)
│   ├── orders.json
│   ├── inventory.json
│   ├── customers.json
│   ├── monitoring-logs.json
│   ├── backup-status.json
│   ├── dr-status.json
│   ├── backups/
│   └── replicas/
│
├── package.json              # Configuración del monorepo
├── pnpm-workspace.yaml       # Configuración de workspaces
├── tsconfig.json             # TypeScript base
└── README.md                 # Este archivo
```

## 🚀 Instalación

### Prerrequisitos

- **Node.js** >= 18.0.0
- **pnpm** >= 8.0.0 (o npm con workspaces)

### Pasos

1. **Clonar o descargar el proyecto**

2. **Instalar dependencias** (desde la raíz del proyecto):
   ```bash
   pnpm install
   ```
   
   Esto instalará todas las dependencias de todos los servicios y apps del monorepo.

## ▶️ Ejecución

### Opción 1: Ejecutar todos los servicios a la vez

```bash
pnpm dev
```

Esto iniciará todos los servicios en paralelo. Verás logs de cada servicio en la consola.

### Opción 2: Ejecutar servicios individualmente

En terminales separadas:

```bash
# Terminal 1: Base de datos mock
pnpm dev:db

# Terminal 2: Monitoreo
pnpm dev:monitoring

# Terminal 3: ERP Service
pnpm dev:erp

# Terminal 4: Backup Service
pnpm dev:backup

# Terminal 5: DR Region
pnpm dev:dr

# Terminal 6: API Gateway
pnpm dev:gateway

# Terminal 7: Portal Web
pnpm dev:portal
```

### Puertos Utilizados

| Servicio | Puerto | URL |
|----------|--------|-----|
| Portal Web | 3000 | http://localhost:3000 |
| API Gateway | 3001 | http://localhost:3001 |
| ERP Service | 3002 | http://localhost:3002 |
| DB Mock | 3003 | http://localhost:3003 |
| Monitoring | 3004 | http://localhost:3004 |
| Backup Service | 3005 | http://localhost:3005 |
| DR Region | 3006 | http://localhost:3006 |

## 🎮 Flujo de Demo

### Escenario 1: Crear un Pedido

1. **Usuario** abre el Portal Web (http://localhost:3000)
2. Hace clic en **"➕ Crear Pedido de Prueba"**
3. **Portal Web** → `POST /api/orders` → **API Gateway**
4. **API Gateway** → `POST /internal/erp/orders` → **ERP Service**
5. **ERP Service** → `POST /db/orders` → **DB Mock** (guarda el pedido)
6. **ERP Service** → `POST /monitor/log` → **Monitoring** (registra el evento)
7. **API Gateway** → `POST /monitor/log` → **Monitoring** (registra el evento)
8. El pedido se muestra en el Portal Web

**Logs en consola:**
```
[API-GATEWAY] 📊 POST /api/orders - Cliente: ::1
[API-GATEWAY] 🔀 Enrutando a erp-service (http://localhost:3002/internal/erp/orders)
[ERP-SERVICE] 🛒 Módulo VENTAS - Creando nuevo pedido
[ERP-SERVICE] 📦 Consultando inventario en db-mock...
[DB-MOCK] 📊 GET /db/inventory/101 - Simulando consulta a Oracle DB
[ERP-SERVICE] 💾 Guardando pedido en db-mock (Oracle)...
[DB-MOCK] ✅ INSERT INTO orders - Nuevo pedido ID: 2
[ERP-SERVICE] ✅ Pedido creado: ID 2
[MONITORING] 📝 Log recibido: [INFO] erp-service - Pedido creado exitosamente
```

### Escenario 2: Consultar Inventario

1. **Usuario** hace clic en **"📦 Consultar Inventario"**
2. **Portal Web** → `GET /api/inventory` → **API Gateway**
3. **API Gateway** → `GET /internal/erp/inventory` → **ERP Service**
4. **ERP Service** → `GET /db/inventory` → **DB Mock**
5. Los datos se muestran en el Portal Web

### Escenario 3: Realizar Backup

1. **Usuario** hace clic en **"💾 Iniciar Backup Completo"**
2. **Portal Web** → `POST /api/backup/full` → **API Gateway**
3. **API Gateway** → `POST /backup/full` → **Backup Service**
4. **Backup Service** descarga datos de **DB Mock**
5. **Backup Service** guarda backup local y simula upload a nube
6. Se muestra confirmación en el Portal Web

### Escenario 4: Réplica a Región Secundaria

1. **Usuario** hace clic en **"🌍 Réplica a Región Secundaria"**
2. **Portal Web** → `POST /api/dr/replicate` → **API Gateway**
3. **API Gateway** → `POST /dr/replicate` → **DR Region**
4. **DR Region** descarga datos de **DB Mock** (región primaria)
5. **DR Region** guarda réplica local
6. Se muestra confirmación en el Portal Web

## 🔧 Servicios

### Portal Web (`apps/portal-web`)

- **Descripción**: Frontend React accesible desde internet
- **Tecnología**: React + Vite + TypeScript
- **Ubicación Arquitectónica**: DMZ (Zona Desmilitarizada)
- **Funcionalidad**: Interfaz de usuario para interactuar con el sistema

### API Gateway (`apps/api-gateway`)

- **Descripción**: Punto de entrada y balanceador de carga
- **Tecnología**: Express + TypeScript
- **Ubicación Arquitectónica**: DMZ
- **Funcionalidad**: 
  - Enruta peticiones a servicios internos
  - Envía logs a monitoring
  - Representa el único punto de entrada desde internet

### ERP Service (`services/erp-service`)

- **Descripción**: Servicio ERP con módulos de negocio
- **Tecnología**: Express + TypeScript
- **Ubicación Arquitectónica**: Subred de Servidores de Aplicación
- **Módulos Simulados**:
  - **Marketing**: Gestión de clientes
  - **Compras**: Gestión de compras
  - **Logística**: Gestión de inventario
  - **Producción**: Gestión de manufactura
  - **Ventas**: Gestión de pedidos
  - **RRHH**: Gestión de recursos humanos
  - **Contabilidad**: Generación de reportes

### DB Mock (`services/db-mock`)

- **Descripción**: Mock de Base de Datos Oracle
- **Tecnología**: Express + TypeScript + Archivos JSON
- **Ubicación Arquitectónica**: Subred de Base de Datos
- **Funcionalidad**: 
  - Simula operaciones CRUD de Oracle
  - Almacena datos en archivos JSON (orders.json, inventory.json, customers.json)
  - Representa la capa de persistencia

### Monitoring (`services/monitoring`)

- **Descripción**: Sistema de monitoreo, logs y auditoría
- **Tecnología**: Express + TypeScript
- **Ubicación Arquitectónica**: Subred de Servicios de Soporte
- **Funcionalidad**:
  - Recibe logs de todos los servicios
  - Almacena eventos de auditoría
  - Proporciona métricas del sistema

### Backup Service (`services/backup-service`)

- **Descripción**: Sistema de backups (local + nube)
- **Tecnología**: Express + TypeScript
- **Ubicación Arquitectónica**: Subred de Servicios de Soporte
- **Funcionalidad**:
  - Realiza backups completos e incrementales
  - Simula backup local (archivos)
  - Simula backup en nube (S3/Azure)

### DR Region (`services/dr-region`)

- **Descripción**: Región Secundaria / Sitio de Respaldo
- **Tecnología**: Express + TypeScript
- **Ubicación Arquitectónica**: Región Secundaria (us-west-2)
- **Funcionalidad**:
  - Replica datos desde la región primaria
  - Mantiene réplica para continuidad del negocio
  - Verifica estado de sincronización

## 🎤 Cómo Usar en una Presentación

### Preparación

1. **Abrir múltiples terminales** (o usar `pnpm dev` para todo)
2. **Asegurarse de que todos los servicios estén corriendo**
3. **Abrir el Portal Web** en el navegador (http://localhost:3000)
4. **Tener visible la consola** donde se muestran los logs

### Narrativa Sugerida

#### 1. Introducción (2 min)

> "Hoy les mostraré la arquitectura de TI de Valery Fashion. Este es un sistema demo completamente mockeado que simula una arquitectura empresarial real."

**Mostrar:**
- Diagrama de arquitectura en el Portal Web
- Explicar las capas: DMZ, Subred de Aplicación, Subred de BD, Servicios de Soporte

#### 2. Flujo Principal: Crear Pedido (5 min)

> "Vamos a seguir el flujo completo de creación de un pedido. Observen cómo la petición viaja por cada capa de la arquitectura."

**Acciones:**
1. Hacer clic en "➕ Crear Pedido de Prueba"
2. **Señalar los logs en consola** mientras ocurre:
   - Portal Web → API Gateway
   - API Gateway → ERP Service
   - ERP Service → DB Mock (Oracle)
   - ERP Service → Monitoring
   - API Gateway → Monitoring

**Explicar:**
- "El API Gateway es el único punto de entrada desde internet"
- "El ERP Service contiene la lógica de negocio"
- "DB Mock simula Oracle, donde se persisten los datos"
- "Monitoring registra todos los eventos para auditoría"

#### 3. Consultar Datos (2 min)

> "Ahora consultemos los datos que acabamos de crear."

**Acciones:**
- Hacer clic en "📋 Ver Pedidos"
- Mostrar cómo el flujo es similar pero en sentido inverso

#### 4. Servicios de Soporte: Backup (3 min)

> "Los servicios de soporte son críticos. Veamos cómo funciona el sistema de backups."

**Acciones:**
1. Hacer clic en "💾 Iniciar Backup Completo"
2. **Señalar los logs:**
   - Backup Service descarga datos de DB Mock
   - Guarda backup local
   - Simula upload a nube

**Explicar:**
- "Backups locales para recuperación rápida"
- "Backups en nube para protección contra desastres"

#### 5. Disaster Recovery (3 min)

> "Para garantizar continuidad del negocio, tenemos una región secundaria."

**Acciones:**
1. Hacer clic en "🌍 Réplica a Región Secundaria"
2. **Señalar los logs:**
   - DR Region descarga datos de la región primaria
   - Guarda réplica local

**Explicar:**
- "Región secundaria en otra ubicación geográfica"
- "Permite failover en caso de desastre"
- "Sincronización periódica o en tiempo real"

#### 6. Monitoreo y Auditoría (2 min)

> "Todo el sistema está siendo monitoreado. Veamos los logs."

**Acciones:**
- Mostrar que todos los servicios envían logs a Monitoring
- Explicar que esto permite auditoría y troubleshooting

#### 7. Cierre (2 min)

> "Esta arquitectura demuestra:
> - Separación de capas (DMZ, Aplicación, BD, Soporte)
> - Servicios especializados (ERP, Monitoring, Backup, DR)
> - Seguridad (solo API Gateway accesible desde internet)
> - Resiliencia (backups y región secundaria)"

### Tips para la Presentación

1. **Usa la consola como guía**: Los logs muestran claramente el flujo
2. **Explica cada capa**: No solo qué hace, sino por qué está separada
3. **Menciona tecnologías reales**: "En producción, esto sería AWS API Gateway, Oracle DB, etc."
4. **Destaca la seguridad**: DMZ, subredes aisladas, único punto de entrada
5. **Enfatiza la resiliencia**: Backups, DR, monitoring

## 📝 Notas Importantes

- ⚠️ **Este es un proyecto DEMO**: Todo está mockeado, no hay conexiones reales
- 🔒 **Sin secretos ni APIs reales**: Todo funciona localmente
- 📊 **Los datos se guardan en archivos JSON**: Se crean automáticamente en `data/`
- 🎯 **Propósito educativo**: Demostrar arquitectura, no producción

## 🛠️ Desarrollo

### Estructura de Código

- **TypeScript** en todos los servicios
- **Código muy comentado** para explicar arquitectura
- **Nombres descriptivos** de funciones y archivos
- **Endpoints simples** pero claros

### Agregar Nuevos Endpoints

1. Agregar endpoint en el servicio correspondiente
2. Agregar ruta en API Gateway si es público
3. Agregar botón/acción en Portal Web si es necesario
4. Actualizar este README

## 📄 Licencia

Este proyecto es una demo educativa. Úsalo libremente para presentaciones y aprendizaje.

---

**Creado para demostrar arquitectura de TI de Valery Fashion** 🏢👗


