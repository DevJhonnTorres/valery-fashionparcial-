# 📡 Ejemplos de Uso de la API

Este documento contiene ejemplos de cómo usar los endpoints directamente (sin el portal web).

## 🔗 Endpoints del API Gateway

Base URL: `http://localhost:3001/api`

### Crear un Pedido

```bash
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "1",
    "productId": "101",
    "quantity": 3
  }'
```

### Listar Pedidos

```bash
curl http://localhost:3001/api/orders
```

### Consultar Inventario

```bash
curl http://localhost:3001/api/inventory
```

### Generar Reporte

```bash
curl http://localhost:3001/api/reports
```

### Iniciar Backup Completo

```bash
curl -X POST http://localhost:3001/api/backup/full
```

### Consultar Estado de Backups

```bash
curl http://localhost:3001/api/backup/status
```

### Réplica a Región Secundaria

```bash
curl -X POST http://localhost:3001/api/dr/replicate
```

### Verificar Estado de DR

```bash
curl http://localhost:3001/api/dr/check
```

## 🔗 Endpoints Internos (para referencia)

### ERP Service

Base URL: `http://localhost:3002/internal/erp`

```bash
# Crear pedido
curl -X POST http://localhost:3002/internal/erp/orders \
  -H "Content-Type: application/json" \
  -d '{"customerId": "1", "productId": "101", "quantity": 2}'

# Listar pedidos
curl http://localhost:3002/internal/erp/orders

# Consultar inventario
curl http://localhost:3002/internal/erp/inventory

# Consultar clientes
curl http://localhost:3002/internal/erp/customers

# Generar reporte
curl http://localhost:3002/internal/erp/reports
```

### DB Mock

Base URL: `http://localhost:3003/db`

```bash
# Listar pedidos
curl http://localhost:3003/db/orders

# Crear pedido
curl -X POST http://localhost:3003/db/orders \
  -H "Content-Type: application/json" \
  -d '{"customerId": "1", "productId": "101", "quantity": 2, "status": "pending"}'

# Consultar inventario
curl http://localhost:3003/db/inventory

# Consultar producto específico
curl http://localhost:3003/db/inventory/101

# Listar clientes
curl http://localhost:3003/db/customers
```

### Monitoring

Base URL: `http://localhost:3004/monitor`

```bash
# Enviar log
curl -X POST http://localhost:3004/monitor/log \
  -H "Content-Type: application/json" \
  -d '{
    "service": "test-service",
    "level": "info",
    "message": "Mensaje de prueba",
    "metadata": {"key": "value"}
  }'

# Consultar logs
curl http://localhost:3004/monitor/logs

# Consultar logs filtrados
curl "http://localhost:3004/monitor/logs?service=erp-service&level=info&limit=10"

# Consultar métricas
curl http://localhost:3004/monitor/metrics
```

### Backup Service

Base URL: `http://localhost:3005/backup`

```bash
# Backup completo
curl -X POST http://localhost:3005/backup/full

# Backup incremental
curl -X POST http://localhost:3005/backup/incremental

# Estado de backups
curl http://localhost:3005/backup/status
```

### DR Region

Base URL: `http://localhost:3006/dr`

```bash
# Iniciar réplica
curl -X POST http://localhost:3006/dr/replicate

# Verificar estado
curl http://localhost:3006/dr/check
```

## 🏥 Health Checks

Todos los servicios tienen un endpoint `/health`:

```bash
curl http://localhost:3001/health  # API Gateway
curl http://localhost:3002/health  # ERP Service
curl http://localhost:3003/health  # DB Mock
curl http://localhost:3004/health  # Monitoring
curl http://localhost:3005/health  # Backup Service
curl http://localhost:3006/health  # DR Region
```

## 📝 Notas

- Todos los endpoints devuelven JSON
- Los errores siguen el formato: `{"success": false, "error": "mensaje"}`
- Los logs se muestran en la consola donde corre cada servicio
- Los datos se persisten en archivos JSON en `data/`


