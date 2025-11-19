/**
 * MONITORING Service
 * 
 * Este servicio simula el sistema de Monitoreo, Logs y Auditoría de la arquitectura.
 * En producción, esto sería un sistema como ELK Stack, Splunk, CloudWatch, etc.
 * 
 * Funcionalidades:
 * - Recibe logs de todos los servicios (api-gateway, erp-service, etc.)
 * - Almacena eventos de auditoría
 * - Proporciona métricas y alertas
 * 
 * Arquitectura:
 * - Este servicio representa la "Capa de Monitoreo" del diagrama
 * - Se encuentra en la "Subred de Servicios de Soporte"
 * - Centraliza todos los logs y eventos del sistema
 */

import express from 'express';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3004;

// Directorio donde se guardan los logs
const DATA_DIR = path.join(__dirname, '../../data');
const LOGS_FILE = path.join(DATA_DIR, 'monitoring-logs.json');

// Asegurar que el directorio de datos existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Inicializar archivo de logs si no existe
if (!fs.existsSync(LOGS_FILE)) {
  fs.writeFileSync(LOGS_FILE, JSON.stringify([], null, 2));
  console.log(`[MONITORING] ✅ Inicializado archivo de logs`);
}

app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  console.log(`[MONITORING] 📊 ${req.method} ${req.path}`);
  next();
});

/**
 * Endpoint para recibir logs de otros servicios
 * POST /monitor/log
 * 
 * Body esperado:
 * {
 *   service: "api-gateway" | "erp-service" | "db-mock" | etc,
 *   level: "info" | "warn" | "error",
 *   message: "Descripción del evento",
 *   metadata?: { ... }
 * }
 */
app.post('/monitor/log', (req, res) => {
  try {
    const logs = JSON.parse(fs.readFileSync(LOGS_FILE, 'utf-8'));
    const logEntry = {
      id: String(logs.length + 1),
      timestamp: new Date().toISOString(),
      service: req.body.service || 'unknown',
      level: req.body.level || 'info',
      message: req.body.message || '',
      metadata: req.body.metadata || {}
    };
    
    logs.push(logEntry);
    fs.writeFileSync(LOGS_FILE, JSON.stringify(logs, null, 2));
    
    console.log(`[MONITORING] 📝 Log recibido: [${logEntry.level.toUpperCase()}] ${logEntry.service} - ${logEntry.message}`);
    
    res.json({ 
      success: true, 
      message: 'Log registrado exitosamente',
      logId: logEntry.id 
    });
  } catch (error) {
    console.error('[MONITORING] ❌ Error guardando log:', error);
    res.status(500).json({ success: false, error: 'Error guardando log' });
  }
});

/**
 * Endpoint para consultar logs
 * GET /monitor/logs
 * 
 * Query params opcionales:
 * - service: filtrar por servicio
 * - level: filtrar por nivel
 * - limit: límite de resultados
 */
app.get('/monitor/logs', (req, res) => {
  try {
    const logs = JSON.parse(fs.readFileSync(LOGS_FILE, 'utf-8'));
    let filteredLogs = [...logs];
    
    // Filtros opcionales
    if (req.query.service) {
      filteredLogs = filteredLogs.filter((log: any) => log.service === req.query.service);
    }
    if (req.query.level) {
      filteredLogs = filteredLogs.filter((log: any) => log.level === req.query.level);
    }
    
    // Ordenar por timestamp (más recientes primero)
    filteredLogs.sort((a: any, b: any) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    
    // Límite opcional
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
    filteredLogs = filteredLogs.slice(0, limit);
    
    console.log(`[MONITORING] 📊 Consulta de logs - Retornando ${filteredLogs.length} registros`);
    
    res.json({ 
      success: true, 
      count: filteredLogs.length,
      data: filteredLogs 
    });
  } catch (error) {
    console.error('[MONITORING] ❌ Error leyendo logs:', error);
    res.status(500).json({ success: false, error: 'Error leyendo logs' });
  }
});

/**
 * Endpoint para obtener métricas del sistema
 * GET /monitor/metrics
 */
app.get('/monitor/metrics', (req, res) => {
  try {
    const logs = JSON.parse(fs.readFileSync(LOGS_FILE, 'utf-8'));
    
    // Calcular métricas simples
    const metrics = {
      totalLogs: logs.length,
      byService: {} as Record<string, number>,
      byLevel: {} as Record<string, number>,
      last24Hours: logs.filter((log: any) => {
        const logDate = new Date(log.timestamp);
        const now = new Date();
        return (now.getTime() - logDate.getTime()) < 24 * 60 * 60 * 1000;
      }).length
    };
    
    logs.forEach((log: any) => {
      metrics.byService[log.service] = (metrics.byService[log.service] || 0) + 1;
      metrics.byLevel[log.level] = (metrics.byLevel[log.level] || 0) + 1;
    });
    
    console.log(`[MONITORING] 📈 Métricas consultadas`);
    
    res.json({ 
      success: true, 
      metrics,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[MONITORING] ❌ Error calculando métricas:', error);
    res.status(500).json({ success: false, error: 'Error calculando métricas' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'monitoring',
    description: 'Servicio de Monitoreo, Logs y Auditoría',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`\n[MONITORING] 📊 Servicio de Monitoreo iniciado`);
  console.log(`[MONITORING] 📍 Puerto: ${PORT}`);
  console.log(`[MONITORING] 📝 Logs almacenados en: ${LOGS_FILE}`);
  console.log(`[MONITORING] 🔗 Health check: http://localhost:${PORT}/health\n`);
});


