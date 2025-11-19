/**
 * API-GATEWAY
 * 
 * Este servicio simula el API Gateway / Balanceador de carga de la arquitectura.
 * En producción, esto sería:
 * - Un API Gateway (AWS API Gateway, Kong, NGINX, etc.)
 * - Balanceador de carga (Load Balancer)
 * - Punto de entrada desde la DMZ (Zona Desmilitarizada)
 * - Autenticación y autorización
 * - Rate limiting
 * - Routing a servicios internos
 * 
 * Arquitectura:
 * - Este servicio representa el "API Gateway" del diagrama
 * - Se encuentra en la "DMZ" (Zona Desmilitarizada)
 * - Es el único punto de entrada accesible desde internet
 * - Enruta peticiones a servicios internos (erp-service, etc.)
 * - Envía logs a monitoring para auditoría
 */

import express from 'express';
import cors from 'cors';
import axios from 'axios';

const app = express();
const PORT = 3001;

// URLs de servicios internos
const ERP_SERVICE_URL = process.env.ERP_SERVICE_URL || 'http://localhost:3002';
const MONITORING_URL = process.env.MONITORING_URL || 'http://localhost:3004';
const BACKUP_SERVICE_URL = process.env.BACKUP_SERVICE_URL || 'http://localhost:3005';
const DR_REGION_URL = process.env.DR_REGION_URL || 'http://localhost:3006';

app.use(cors());
app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  console.log(`[API-GATEWAY] 📊 ${req.method} ${req.path} - Cliente: ${req.ip}`);
  next();
});

/**
 * Función auxiliar para enviar logs al servicio de monitoreo
 */
async function sendLog(level: string, message: string, metadata?: any) {
  try {
    await axios.post(`${MONITORING_URL}/monitor/log`, {
      service: 'api-gateway',
      level,
      message,
      metadata
    });
  } catch (error) {
    // No fallar si monitoring no está disponible
    console.warn(`[API-GATEWAY] ⚠️  No se pudo enviar log a monitoring`);
  }
}

/**
 * Función auxiliar para hacer proxy a un servicio interno
 */
async function proxyToService(
  serviceName: string,
  serviceUrl: string,
  path: string,
  method: string = 'GET',
  body?: any
) {
  try {
    console.log(`[API-GATEWAY] 🔀 Enrutando a ${serviceName} (${serviceUrl}${path})`);
    
    const config: any = {
      method,
      url: `${serviceUrl}${path}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      config.data = body;
    }
    
    const response = await axios(config);
    return response.data;
  } catch (error: any) {
    console.error(`[API-GATEWAY] ❌ Error comunicándose con ${serviceName}:`, error.message);
    throw error;
  }
}

/**
 * ========== ENDPOINTS PÚBLICOS (desde DMZ) ==========
 * Estos endpoints son accesibles desde internet a través del portal-web
 */

/**
 * POST /api/orders
 * Crea un nuevo pedido
 * Reenvía a erp-service
 */
app.post('/api/orders', async (req, res) => {
  try {
    await sendLog('info', 'Solicitud de creación de pedido recibida', { 
      path: '/api/orders',
      method: 'POST'
    });
    
    console.log(`[API-GATEWAY] 📥 POST /api/orders - Reenviando a erp-service...`);
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, '/internal/erp/orders', 'POST', req.body);
    
    await sendLog('info', 'Pedido creado exitosamente', { orderId: result.data?.id });
    
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error creando pedido: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * GET /api/orders
 * Lista todos los pedidos
 * Reenvía a erp-service
 */
app.get('/api/orders', async (req, res) => {
  try {
    await sendLog('info', 'Consulta de pedidos recibida', { path: '/api/orders' });
    
    console.log(`[API-GATEWAY] 📥 GET /api/orders - Reenviando a erp-service...`);
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, '/internal/erp/orders', 'GET');
    
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error consultando pedidos: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * GET /api/inventory
 * Consulta el inventario
 * Reenvía a erp-service
 */
app.get('/api/inventory', async (req, res) => {
  try {
    await sendLog('info', 'Consulta de inventario recibida', { path: '/api/inventory' });
    
    console.log(`[API-GATEWAY] 📥 GET /api/inventory - Reenviando a erp-service...`);
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, '/internal/erp/inventory', 'GET');
    
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error consultando inventario: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * GET /api/customers
 * Lista todos los clientes
 * Reenvía a erp-service
 */
app.get('/api/customers', async (req, res) => {
  try {
    await sendLog('info', 'Consulta de clientes recibida', { path: '/api/customers' });
    
    console.log(`[API-GATEWAY] 📥 GET /api/customers - Reenviando a erp-service...`);
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, '/internal/erp/customers', 'GET');
    
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error consultando clientes: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * GET /api/orders/:id
 * Obtiene un pedido específico
 * Reenvía a erp-service
 */
app.get('/api/orders/:id', async (req, res) => {
  try {
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, `/internal/erp/orders/${req.params.id}`, 'GET');
    res.json(result);
  } catch (error: any) {
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * PUT /api/orders/:id
 * Actualiza un pedido
 * Reenvía a erp-service
 */
app.put('/api/orders/:id', async (req, res) => {
  try {
    await sendLog('info', 'Actualización de pedido recibida', { path: `/api/orders/${req.params.id}`, method: 'PUT' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, `/internal/erp/orders/${req.params.id}`, 'PUT', req.body);
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error actualizando pedido: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * DELETE /api/orders/:id
 * Elimina un pedido
 * Reenvía a erp-service
 */
app.delete('/api/orders/:id', async (req, res) => {
  try {
    await sendLog('info', 'Eliminación de pedido recibida', { path: `/api/orders/${req.params.id}`, method: 'DELETE' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, `/internal/erp/orders/${req.params.id}`, 'DELETE');
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error eliminando pedido: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * POST /api/inventory
 * Crea un nuevo producto
 * Reenvía a erp-service
 */
app.post('/api/inventory', async (req, res) => {
  try {
    await sendLog('info', 'Creación de producto recibida', { path: '/api/inventory', method: 'POST' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, '/internal/erp/inventory', 'POST', req.body);
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error creando producto: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * PUT /api/inventory/:id
 * Actualiza un producto
 * Reenvía a erp-service
 */
app.put('/api/inventory/:id', async (req, res) => {
  try {
    await sendLog('info', 'Actualización de producto recibida', { path: `/api/inventory/${req.params.id}`, method: 'PUT' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, `/internal/erp/inventory/${req.params.id}`, 'PUT', req.body);
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error actualizando producto: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * DELETE /api/inventory/:id
 * Elimina un producto
 * Reenvía a erp-service
 */
app.delete('/api/inventory/:id', async (req, res) => {
  try {
    await sendLog('info', 'Eliminación de producto recibida', { path: `/api/inventory/${req.params.id}`, method: 'DELETE' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, `/internal/erp/inventory/${req.params.id}`, 'DELETE');
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error eliminando producto: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * POST /api/customers
 * Crea un nuevo cliente
 * Reenvía a erp-service
 */
app.post('/api/customers', async (req, res) => {
  try {
    await sendLog('info', 'Creación de cliente recibida', { path: '/api/customers', method: 'POST' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, '/internal/erp/customers', 'POST', req.body);
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error creando cliente: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * PUT /api/customers/:id
 * Actualiza un cliente
 * Reenvía a erp-service
 */
app.put('/api/customers/:id', async (req, res) => {
  try {
    await sendLog('info', 'Actualización de cliente recibida', { path: `/api/customers/${req.params.id}`, method: 'PUT' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, `/internal/erp/customers/${req.params.id}`, 'PUT', req.body);
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error actualizando cliente: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * DELETE /api/customers/:id
 * Elimina un cliente
 * Reenvía a erp-service
 */
app.delete('/api/customers/:id', async (req, res) => {
  try {
    await sendLog('info', 'Eliminación de cliente recibida', { path: `/api/customers/${req.params.id}`, method: 'DELETE' });
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, `/internal/erp/customers/${req.params.id}`, 'DELETE');
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error eliminando cliente: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * GET /api/reports
 * Genera un reporte consolidado
 * Reenvía a erp-service
 */
app.get('/api/reports', async (req, res) => {
  try {
    await sendLog('info', 'Solicitud de reporte recibida', { path: '/api/reports' });
    
    console.log(`[API-GATEWAY] 📥 GET /api/reports - Reenviando a erp-service...`);
    const result = await proxyToService('erp-service', ERP_SERVICE_URL, '/internal/erp/reports', 'GET');
    
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error generando reporte: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * POST /api/backup/full
 * Inicia un backup completo
 * Reenvía a backup-service
 */
app.post('/api/backup/full', async (req, res) => {
  try {
    await sendLog('info', 'Solicitud de backup completo recibida', { path: '/api/backup/full' });
    
    console.log(`[API-GATEWAY] 📥 POST /api/backup/full - Reenviando a backup-service...`);
    const result = await proxyToService('backup-service', BACKUP_SERVICE_URL, '/backup/full', 'POST');
    
    await sendLog('info', 'Backup completo iniciado', { backupId: result.backup?.id });
    
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error iniciando backup: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * GET /api/backup/status
 * Consulta el estado de los backups
 * Reenvía a backup-service
 */
app.get('/api/backup/status', async (req, res) => {
  try {
    console.log(`[API-GATEWAY] 📥 GET /api/backup/status - Reenviando a backup-service...`);
    const result = await proxyToService('backup-service', BACKUP_SERVICE_URL, '/backup/status', 'GET');
    
    res.json(result);
  } catch (error: any) {
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * POST /api/dr/replicate
 * Inicia una réplica a la región secundaria
 * Reenvía a dr-region
 */
app.post('/api/dr/replicate', async (req, res) => {
  try {
    await sendLog('info', 'Solicitud de réplica DR recibida', { path: '/api/dr/replicate' });
    
    console.log(`[API-GATEWAY] 📥 POST /api/dr/replicate - Reenviando a dr-region...`);
    const result = await proxyToService('dr-region', DR_REGION_URL, '/dr/replicate', 'POST');
    
    await sendLog('info', 'Réplica DR iniciada', { timestamp: result.replica?.timestamp });
    
    res.json(result);
  } catch (error: any) {
    await sendLog('error', `Error iniciando réplica DR: ${error.message}`);
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

/**
 * GET /api/dr/check
 * Verifica el estado de la región secundaria
 * Reenvía a dr-region
 */
app.get('/api/dr/check', async (req, res) => {
  try {
    console.log(`[API-GATEWAY] 📥 GET /api/dr/check - Reenviando a dr-region...`);
    const result = await proxyToService('dr-region', DR_REGION_URL, '/dr/check', 'GET');
    
    res.json(result);
  } catch (error: any) {
    res.status(error.response?.status || 500).json({ 
      success: false, 
      error: 'Error procesando solicitud' 
    });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'api-gateway',
    description: 'API Gateway / Balanceador de carga',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`\n[API-GATEWAY] 🚪 API Gateway iniciado`);
  console.log(`[API-GATEWAY] 📍 Puerto: ${PORT}`);
  console.log(`[API-GATEWAY] 🌐 Accesible desde DMZ (Internet)`);
  console.log(`[API-GATEWAY] 🔗 Conectado a erp-service: ${ERP_SERVICE_URL}`);
  console.log(`[API-GATEWAY] 🔗 Conectado a monitoring: ${MONITORING_URL}`);
  console.log(`[API-GATEWAY] 🔗 Health check: http://localhost:${PORT}/health\n`);
});


