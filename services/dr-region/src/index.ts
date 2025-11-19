/**
 * DR-REGION Service
 * 
 * Este servicio simula la Región Secundaria / Sitio de Respaldo (Disaster Recovery).
 * En producción, esto sería:
 * - Una región secundaria en otra ubicación geográfica
 * - Réplicas en tiempo real o casi tiempo real de la base de datos
 * - Sistema de failover automático
 * - Sincronización bidireccional
 * 
 * Arquitectura:
 * - Este servicio representa la "Región Secundaria" del diagrama
 * - Se encuentra en una ubicación geográfica diferente
 * - Mantiene una réplica de los datos críticos
 * - Permite continuidad del negocio en caso de desastre
 */

import express from 'express';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3006;

// URL del servicio principal (db-mock en la región primaria)
const PRIMARY_DB_URL = process.env.PRIMARY_DB_URL || 'http://localhost:3003';

// Directorio donde se almacenan las réplicas
const DATA_DIR = path.join(__dirname, '../../data');
const REPLICAS_DIR = path.join(DATA_DIR, 'replicas');
const DR_STATUS_FILE = path.join(DATA_DIR, 'dr-status.json');

// Asegurar que el directorio de réplicas existe
if (!fs.existsSync(REPLICAS_DIR)) {
  fs.mkdirSync(REPLICAS_DIR, { recursive: true });
}

// Inicializar archivo de estado de DR
if (!fs.existsSync(DR_STATUS_FILE)) {
  fs.writeFileSync(DR_STATUS_FILE, JSON.stringify({
    lastReplication: null,
    replicationStatus: 'idle',
    totalReplications: 0,
    region: 'secondary',
    primaryRegion: 'us-east-1',
    secondaryRegion: 'us-west-2'
  }, null, 2));
}

app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  console.log(`[DR-REGION] 📊 ${req.method} ${req.path}`);
  next();
});

/**
 * Función auxiliar para leer el estado de DR
 */
function getDRStatus() {
  return JSON.parse(fs.readFileSync(DR_STATUS_FILE, 'utf-8'));
}

/**
 * Función auxiliar para actualizar el estado de DR
 */
function updateDRStatus(updates: any) {
  const status = getDRStatus();
  const newStatus = { ...status, ...updates };
  fs.writeFileSync(DR_STATUS_FILE, JSON.stringify(newStatus, null, 2));
  return newStatus;
}

/**
 * POST /dr/replicate
 * Replica los datos desde la región primaria a la secundaria
 * 
 * En producción, esto sería:
 * - Una réplica en tiempo real mediante Oracle Data Guard
 * - Sincronización automática cada X minutos
 * - Validación de integridad de datos
 */
app.post('/dr/replicate', async (req, res) => {
  try {
    console.log(`[DR-REGION] 🔄 Iniciando réplica desde región primaria...`);
    
    const status = getDRStatus();
    updateDRStatus({ replicationStatus: 'in-progress' });
    
    // Obtener todos los datos de la región primaria
    console.log(`[DR-REGION] 📥 Descargando datos de región primaria (${PRIMARY_DB_URL})...`);
    const [ordersRes, inventoryRes, customersRes] = await Promise.all([
      axios.get(`${PRIMARY_DB_URL}/db/orders`),
      axios.get(`${PRIMARY_DB_URL}/db/inventory`),
      axios.get(`${PRIMARY_DB_URL}/db/customers`)
    ]);
    
    const replicaData = {
      timestamp: new Date().toISOString(),
      source: 'primary-region',
      target: 'secondary-region',
      data: {
        orders: ordersRes.data.data,
        inventory: inventoryRes.data.data,
        customers: customersRes.data.data
      }
    };
    
    // Guardar réplica en la región secundaria
    const replicaFileName = `replica-${Date.now()}.json`;
    const replicaFilePath = path.join(REPLICAS_DIR, replicaFileName);
    fs.writeFileSync(replicaFilePath, JSON.stringify(replicaData, null, 2));
    
    console.log(`[DR-REGION] ✅ Réplica guardada: ${replicaFileName}`);
    console.log(`[DR-REGION] 📊 Datos replicados:`);
    console.log(`[DR-REGION]    - Pedidos: ${replicaData.data.orders.length}`);
    console.log(`[DR-REGION]    - Productos: ${replicaData.data.inventory.length}`);
    console.log(`[DR-REGION]    - Clientes: ${replicaData.data.customers.length}`);
    
    // Actualizar estado
    updateDRStatus({
      lastReplication: replicaData.timestamp,
      replicationStatus: 'completed',
      totalReplications: status.totalReplications + 1
    });
    
    console.log(`[DR-REGION] ✅ Réplica completada exitosamente`);
    
    res.json({ 
      success: true, 
      message: 'Réplica realizada exitosamente',
      replica: {
        timestamp: replicaData.timestamp,
        fileName: replicaFileName,
        dataCount: {
          orders: replicaData.data.orders.length,
          inventory: replicaData.data.inventory.length,
          customers: replicaData.data.customers.length
        }
      }
    });
  } catch (error: any) {
    console.error('[DR-REGION] ❌ Error realizando réplica:', error.message);
    updateDRStatus({ replicationStatus: 'failed' });
    res.status(500).json({ 
      success: false, 
      error: 'Error realizando réplica' 
    });
  }
});

/**
 * GET /dr/check
 * Verifica el estado de la réplica y la sincronización
 */
app.get('/dr/check', async (req, res) => {
  try {
    const status = getDRStatus();
    
    // Intentar obtener datos de la región primaria para comparar
    let primaryData = null;
    let syncStatus = 'unknown';
    
    try {
      const [ordersRes, inventoryRes, customersRes] = await Promise.all([
        axios.get(`${PRIMARY_DB_URL}/db/orders`),
        axios.get(`${PRIMARY_DB_URL}/db/inventory`),
        axios.get(`${PRIMARY_DB_URL}/db/customers`)
      ]);
      
      primaryData = {
        orders: ordersRes.data.data.length,
        inventory: inventoryRes.data.data.length,
        customers: customersRes.data.data.length
      };
      
      // Obtener última réplica local
      const replicaFiles = fs.readdirSync(REPLICAS_DIR).filter(f => f.endsWith('.json'));
      if (replicaFiles.length > 0) {
        const lastReplicaFile = replicaFiles.sort().reverse()[0];
        const lastReplica = JSON.parse(
          fs.readFileSync(path.join(REPLICAS_DIR, lastReplicaFile), 'utf-8')
        );
        
        const replicaData = {
          orders: lastReplica.data.orders.length,
          inventory: lastReplica.data.inventory.length,
          customers: lastReplica.data.customers.length
        };
        
        // Comparar (simplificado)
        if (JSON.stringify(primaryData) === JSON.stringify(replicaData)) {
          syncStatus = 'synchronized';
        } else {
          syncStatus = 'out-of-sync';
        }
      } else {
        syncStatus = 'no-replica';
      }
    } catch (error) {
      syncStatus = 'primary-unreachable';
    }
    
    res.json({ 
      success: true, 
      status: {
        ...status,
        syncStatus,
        primaryData,
        lastCheck: new Date().toISOString()
      }
    });
  } catch (error: any) {
    console.error('[DR-REGION] ❌ Error verificando estado:', error.message);
    res.status(500).json({ success: false, error: 'Error verificando estado' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'dr-region',
    description: 'Región Secundaria / Sitio de Respaldo',
    region: 'us-west-2',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`\n[DR-REGION] 🌍 Región Secundaria iniciada`);
  console.log(`[DR-REGION] 📍 Puerto: ${PORT}`);
  console.log(`[DR-REGION] 🌎 Región: us-west-2 (Secundaria)`);
  console.log(`[DR-REGION] 🔗 Conectado a región primaria: ${PRIMARY_DB_URL}`);
  console.log(`[DR-REGION] 📂 Réplicas almacenadas en: ${REPLICAS_DIR}`);
  console.log(`[DR-REGION] 🔗 Health check: http://localhost:${PORT}/health\n`);
});


