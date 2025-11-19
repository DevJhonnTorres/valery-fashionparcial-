/**
 * BACKUP-SERVICE
 * 
 * Este servicio simula el sistema de Backups de la arquitectura.
 * En producción, esto sería un sistema de backup automatizado que:
 * - Realiza backups locales (en disco)
 * - Replica backups a la nube (AWS S3, Azure Blob, etc.)
 * - Programa backups incrementales y completos
 * - Gestiona retención de backups
 * 
 * Arquitectura:
 * - Este servicio representa la "Capa de Backups" del diagrama
 * - Se encuentra en la "Subred de Servicios de Soporte"
 * - Accede a db-mock para realizar backups de los datos
 * - Simula backup local y backup en nube
 */

import express from 'express';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3005;

// URLs de servicios internos
const DB_MOCK_URL = process.env.DB_MOCK_URL || 'http://localhost:3003';

// Directorio de backups
const DATA_DIR = path.join(__dirname, '../../data');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const BACKUP_STATUS_FILE = path.join(DATA_DIR, 'backup-status.json');

// Asegurar que el directorio de backups existe
if (!fs.existsSync(BACKUPS_DIR)) {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
}

// Inicializar archivo de estado de backups
if (!fs.existsSync(BACKUP_STATUS_FILE)) {
  fs.writeFileSync(BACKUP_STATUS_FILE, JSON.stringify({
    lastFullBackup: null,
    lastIncrementalBackup: null,
    totalBackups: 0,
    backups: []
  }, null, 2));
}

app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  console.log(`[BACKUP-SERVICE] 📊 ${req.method} ${req.path}`);
  next();
});

/**
 * Función auxiliar para leer el estado de backups
 */
function getBackupStatus() {
  return JSON.parse(fs.readFileSync(BACKUP_STATUS_FILE, 'utf-8'));
}

/**
 * Función auxiliar para actualizar el estado de backups
 */
function updateBackupStatus(updates: any) {
  const status = getBackupStatus();
  const newStatus = { ...status, ...updates };
  fs.writeFileSync(BACKUP_STATUS_FILE, JSON.stringify(newStatus, null, 2));
  return newStatus;
}

/**
 * POST /backup/full
 * Simula un backup completo de todos los datos
 * 
 * En producción, esto:
 * - Exportaría todas las tablas de Oracle
 * - Comprimiría los datos
 * - Guardaría en disco local
 * - Subiría a la nube (S3, Azure, etc.)
 */
app.post('/backup/full', async (req, res) => {
  try {
    console.log(`[BACKUP-SERVICE] 💾 Iniciando backup completo...`);
    
    // Obtener todos los datos de db-mock
    console.log(`[BACKUP-SERVICE] 📥 Descargando datos de db-mock...`);
    const [ordersRes, inventoryRes, customersRes] = await Promise.all([
      axios.get(`${DB_MOCK_URL}/db/orders`),
      axios.get(`${DB_MOCK_URL}/db/inventory`),
      axios.get(`${DB_MOCK_URL}/db/customers`)
    ]);
    
    const backupData = {
      timestamp: new Date().toISOString(),
      type: 'full',
      data: {
        orders: ordersRes.data.data,
        inventory: inventoryRes.data.data,
        customers: customersRes.data.data
      }
    };
    
    // Simular backup local (guardar en archivo)
    const backupFileName = `backup-full-${Date.now()}.json`;
    const backupFilePath = path.join(BACKUPS_DIR, backupFileName);
    fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2));
    console.log(`[BACKUP-SERVICE] ✅ Backup local guardado: ${backupFileName}`);
    
    // Simular backup en nube (solo log, no subimos realmente)
    console.log(`[BACKUP-SERVICE] ☁️  Simulando upload a nube (S3/Azure)...`);
    console.log(`[BACKUP-SERVICE] ☁️  [MOCK] Backup subido a: s3://valery-fashion-backups/${backupFileName}`);
    
    // Actualizar estado
    const status = getBackupStatus();
    const newBackup = {
      id: String(status.totalBackups + 1),
      fileName: backupFileName,
      type: 'full',
      timestamp: backupData.timestamp,
      size: JSON.stringify(backupData).length,
      location: {
        local: backupFilePath,
        cloud: `s3://valery-fashion-backups/${backupFileName}`
      }
    };
    
    updateBackupStatus({
      lastFullBackup: backupData.timestamp,
      totalBackups: status.totalBackups + 1,
      backups: [...status.backups, newBackup]
    });
    
    console.log(`[BACKUP-SERVICE] ✅ Backup completo finalizado exitosamente`);
    
    res.json({ 
      success: true, 
      message: 'Backup completo realizado exitosamente',
      backup: newBackup
    });
  } catch (error: any) {
    console.error('[BACKUP-SERVICE] ❌ Error realizando backup:', error.message);
    res.status(500).json({ 
      success: false, 
      error: 'Error realizando backup completo' 
    });
  }
});

/**
 * POST /backup/incremental
 * Simula un backup incremental (solo cambios desde el último backup)
 */
app.post('/backup/incremental', async (req, res) => {
  try {
    console.log(`[BACKUP-SERVICE] 💾 Iniciando backup incremental...`);
    
    const status = getBackupStatus();
    if (!status.lastFullBackup) {
      return res.status(400).json({ 
        success: false, 
        error: 'Debe realizar un backup completo primero' 
      });
    }
    
    // Obtener solo datos nuevos/modificados (simplificado: obtenemos todo)
    const [ordersRes, inventoryRes, customersRes] = await Promise.all([
      axios.get(`${DB_MOCK_URL}/db/orders`),
      axios.get(`${DB_MOCK_URL}/db/inventory`),
      axios.get(`${DB_MOCK_URL}/db/customers`)
    ]);
    
    const backupData = {
      timestamp: new Date().toISOString(),
      type: 'incremental',
      sinceLastBackup: status.lastFullBackup,
      data: {
        orders: ordersRes.data.data,
        inventory: inventoryRes.data.data,
        customers: customersRes.data.data
      }
    };
    
    const backupFileName = `backup-incremental-${Date.now()}.json`;
    const backupFilePath = path.join(BACKUPS_DIR, backupFileName);
    fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2));
    
    console.log(`[BACKUP-SERVICE] ✅ Backup incremental guardado: ${backupFileName}`);
    console.log(`[BACKUP-SERVICE] ☁️  [MOCK] Backup incremental subido a nube`);
    
    const newBackup = {
      id: String(status.totalBackups + 1),
      fileName: backupFileName,
      type: 'incremental',
      timestamp: backupData.timestamp,
      size: JSON.stringify(backupData).length
    };
    
    updateBackupStatus({
      lastIncrementalBackup: backupData.timestamp,
      totalBackups: status.totalBackups + 1,
      backups: [...status.backups, newBackup]
    });
    
    res.json({ 
      success: true, 
      message: 'Backup incremental realizado exitosamente',
      backup: newBackup
    });
  } catch (error: any) {
    console.error('[BACKUP-SERVICE] ❌ Error realizando backup incremental:', error.message);
    res.status(500).json({ 
      success: false, 
      error: 'Error realizando backup incremental' 
    });
  }
});

/**
 * GET /backup/status
 * Devuelve el estado de los backups
 */
app.get('/backup/status', (req, res) => {
  try {
    const status = getBackupStatus();
    
    res.json({ 
      success: true, 
      status: {
        lastFullBackup: status.lastFullBackup,
        lastIncrementalBackup: status.lastIncrementalBackup,
        totalBackups: status.totalBackups,
        recentBackups: status.backups.slice(-5) // Últimos 5 backups
      }
    });
  } catch (error: any) {
    console.error('[BACKUP-SERVICE] ❌ Error consultando estado:', error.message);
    res.status(500).json({ success: false, error: 'Error consultando estado' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'backup-service',
    description: 'Servicio de Backups (Local + Nube)',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`\n[BACKUP-SERVICE] 💾 Servicio de Backups iniciado`);
  console.log(`[BACKUP-SERVICE] 📍 Puerto: ${PORT}`);
  console.log(`[BACKUP-SERVICE] 📂 Backups almacenados en: ${BACKUPS_DIR}`);
  console.log(`[BACKUP-SERVICE] 🔗 Health check: http://localhost:${PORT}/health\n`);
});


