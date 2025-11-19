/**
 * DB-MOCK Service
 * 
 * Este servicio simula la Base de Datos Oracle de la arquitectura.
 * En producción, esta sería una instancia Oracle real con todas las tablas
 * de los módulos ERP (Marketing, Compras, Logística, Producción, Ventas, RRHH, Contabilidad).
 * 
 * Para esta demo, usamos archivos JSON en memoria para simular las operaciones CRUD.
 * 
 * Arquitectura:
 * - Este servicio representa la "Capa de Datos" del diagrama
 * - Se encuentra en la "Subred de Base de Datos" (aislada de internet)
 * - Solo accesible desde servicios internos (erp-service)
 */

import express from 'express';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3003;

// Directorio donde se guardan los archivos JSON (simulan las tablas Oracle)
const DATA_DIR = path.join(__dirname, '../../data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const INVENTORY_FILE = path.join(DATA_DIR, 'inventory.json');
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');

// Asegurar que el directorio de datos existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Inicializar archivos JSON si no existen
const initializeFile = (filePath: string, defaultData: any[]) => {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
    console.log(`[DB-MOCK] ✅ Inicializado archivo: ${path.basename(filePath)}`);
  }
};

// Datos iniciales de ejemplo
initializeFile(ORDERS_FILE, [
  { id: '1', customerId: '1', productId: '101', quantity: 5, status: 'pending', createdAt: new Date().toISOString() }
]);
initializeFile(INVENTORY_FILE, [
  { id: '101', name: 'Vestido Elegante', stock: 50, price: 299.99 },
  { id: '102', name: 'Blusa Casual', stock: 30, price: 89.99 },
  { id: '103', name: 'Pantalón Formal', stock: 25, price: 199.99 }
]);
initializeFile(CUSTOMERS_FILE, [
  { id: '1', name: 'María González', email: 'maria@example.com', tier: 'premium' }
]);

app.use(express.json());

// Middleware de logging para la demo
app.use((req, res, next) => {
  console.log(`[DB-MOCK] 📊 ${req.method} ${req.path} - Simulando consulta a Oracle DB`);
  next();
});

/**
 * API SDK para operaciones de base de datos
 * Estas funciones simulan las operaciones CRUD que haría Oracle
 */

// ========== ORDERS (Pedidos) ==========
// Simula la tabla ORDERS de Oracle

app.get('/db/orders', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf-8'));
    console.log(`[DB-MOCK] ✅ SELECT * FROM orders - Retornando ${data.length} registros`);
    res.json({ success: true, data, source: 'oracle-mock' });
  } catch (error) {
    console.error('[DB-MOCK] ❌ Error leyendo orders:', error);
    res.status(500).json({ success: false, error: 'Error de base de datos' });
  }
});

app.post('/db/orders', (req, res) => {
  try {
    const orders = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf-8'));
    const newOrder = {
      id: String(orders.length + 1),
      ...req.body,
      createdAt: new Date().toISOString()
    };
    orders.push(newOrder);
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
    console.log(`[DB-MOCK] ✅ INSERT INTO orders - Nuevo pedido ID: ${newOrder.id}`);
    res.json({ success: true, data: newOrder, source: 'oracle-mock' });
  } catch (error) {
    console.error('[DB-MOCK] ❌ Error insertando order:', error);
    res.status(500).json({ success: false, error: 'Error de base de datos' });
  }
});

// ========== INVENTORY (Inventario) ==========
// Simula la tabla INVENTORY de Oracle

app.get('/db/inventory', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(INVENTORY_FILE, 'utf-8'));
    console.log(`[DB-MOCK] ✅ SELECT * FROM inventory - Retornando ${data.length} productos`);
    res.json({ success: true, data, source: 'oracle-mock' });
  } catch (error) {
    console.error('[DB-MOCK] ❌ Error leyendo inventory:', error);
    res.status(500).json({ success: false, error: 'Error de base de datos' });
  }
});

app.get('/db/inventory/:id', (req, res) => {
  try {
    const inventory = JSON.parse(fs.readFileSync(INVENTORY_FILE, 'utf-8'));
    const product = inventory.find((p: any) => p.id === req.params.id);
    if (product) {
      console.log(`[DB-MOCK] ✅ SELECT * FROM inventory WHERE id=${req.params.id}`);
      res.json({ success: true, data: product, source: 'oracle-mock' });
    } else {
      res.status(404).json({ success: false, error: 'Producto no encontrado' });
    }
  } catch (error) {
    console.error('[DB-MOCK] ❌ Error leyendo producto:', error);
    res.status(500).json({ success: false, error: 'Error de base de datos' });
  }
});

// ========== CUSTOMERS (Clientes) ==========
// Simula la tabla CUSTOMERS de Oracle

app.get('/db/customers', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(CUSTOMERS_FILE, 'utf-8'));
    console.log(`[DB-MOCK] ✅ SELECT * FROM customers - Retornando ${data.length} clientes`);
    res.json({ success: true, data, source: 'oracle-mock' });
  } catch (error) {
    console.error('[DB-MOCK] ❌ Error leyendo customers:', error);
    res.status(500).json({ success: false, error: 'Error de base de datos' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'db-mock',
    description: 'Mock de Base de Datos Oracle',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`\n[DB-MOCK] 🗄️  Servicio de Base de Datos Mock (Oracle) iniciado`);
  console.log(`[DB-MOCK] 📍 Puerto: ${PORT}`);
  console.log(`[DB-MOCK] 📂 Datos almacenados en: ${DATA_DIR}`);
  console.log(`[DB-MOCK] 🔗 Health check: http://localhost:${PORT}/health\n`);
});


