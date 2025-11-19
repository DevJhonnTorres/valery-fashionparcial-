/**
 * ERP-SERVICE
 * 
 * Este servicio simula el Servidor ERP de la arquitectura.
 * En producción, este sería un sistema ERP completo (SAP, Oracle ERP, etc.)
 * con múltiples módulos de negocio.
 * 
 * Módulos simulados:
 * - Marketing: Gestión de campañas y promociones
 * - Compras: Gestión de compras y proveedores
 * - Logística: Gestión de almacenes y distribución
 * - Producción: Gestión de manufactura
 * - Ventas: Gestión de pedidos y clientes
 * - RRHH: Gestión de recursos humanos
 * - Contabilidad: Gestión financiera
 * 
 * Arquitectura:
 * - Este servicio representa la "Capa de Aplicación ERP" del diagrama
 * - Se encuentra en la "Subred de Servidores de Aplicación"
 * - Se comunica con db-mock (Oracle) para persistencia
 * - Envía logs a monitoring para auditoría
 */

import express from 'express';
import axios from 'axios';

const app = express();
const PORT = 3002;

// URLs de servicios internos
const DB_MOCK_URL = process.env.DB_MOCK_URL || 'http://localhost:3003';
const MONITORING_URL = process.env.MONITORING_URL || 'http://localhost:3004';

app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  console.log(`[ERP-SERVICE] 📊 ${req.method} ${req.path}`);
  next();
});

/**
 * Función auxiliar para enviar logs al servicio de monitoreo
 */
async function sendLog(level: string, message: string, metadata?: any) {
  try {
    await axios.post(`${MONITORING_URL}/monitor/log`, {
      service: 'erp-service',
      level,
      message,
      metadata
    });
  } catch (error) {
    // No fallar si monitoring no está disponible (solo log en consola)
    console.warn(`[ERP-SERVICE] ⚠️  No se pudo enviar log a monitoring:`, error);
  }
}

/**
 * ========== MÓDULO DE VENTAS ==========
 * Gestiona pedidos de clientes
 */

// POST /internal/erp/orders
// Crea un nuevo pedido (módulo de Ventas)
app.post('/internal/erp/orders', async (req, res) => {
  try {
    console.log(`[ERP-SERVICE] 🛒 Módulo VENTAS - Creando nuevo pedido`);
    
    // Validación básica
    const { customerId, productId, quantity } = req.body;
    if (!customerId || !productId || !quantity) {
      return res.status(400).json({ 
        success: false, 
        error: 'Faltan campos requeridos: customerId, productId, quantity' 
      });
    }
    
    // Verificar stock disponible (consulta a db-mock)
    console.log(`[ERP-SERVICE] 📦 Consultando inventario en db-mock...`);
    const inventoryResponse = await axios.get(`${DB_MOCK_URL}/db/inventory/${productId}`);
    const product = inventoryResponse.data.data;
    
    if (product.stock < quantity) {
      await sendLog('warn', `Stock insuficiente para producto ${productId}`, { productId, requested: quantity, available: product.stock });
      return res.status(400).json({ 
        success: false, 
        error: `Stock insuficiente. Disponible: ${product.stock}, Solicitado: ${quantity}` 
      });
    }
    
    // Crear pedido en db-mock
    console.log(`[ERP-SERVICE] 💾 Guardando pedido en db-mock (Oracle)...`);
    const orderData = {
      customerId,
      productId,
      quantity,
      status: 'pending',
      totalPrice: product.price * quantity
    };
    
    const dbResponse = await axios.post(`${DB_MOCK_URL}/db/orders`, orderData);
    const newOrder = dbResponse.data.data;
    
    // Log de auditoría
    await sendLog('info', `Pedido creado exitosamente`, { 
      orderId: newOrder.id, 
      customerId, 
      productId, 
      quantity,
      totalPrice: orderData.totalPrice
    });
    
    console.log(`[ERP-SERVICE] ✅ Pedido creado: ID ${newOrder.id}`);
    
    res.json({ 
      success: true, 
      data: newOrder,
      module: 'ventas',
      message: 'Pedido creado exitosamente'
    });
  } catch (error: any) {
    console.error('[ERP-SERVICE] ❌ Error creando pedido:', error.message);
    await sendLog('error', `Error creando pedido: ${error.message}`, { error: error.message });
    res.status(500).json({ 
      success: false, 
      error: 'Error interno del servidor ERP' 
    });
  }
});

// GET /internal/erp/orders
// Lista todos los pedidos (módulo de Ventas)
app.get('/internal/erp/orders', async (req, res) => {
  try {
    console.log(`[ERP-SERVICE] 🛒 Módulo VENTAS - Consultando pedidos`);
    
    const dbResponse = await axios.get(`${DB_MOCK_URL}/db/orders`);
    const orders = dbResponse.data.data;
    
    await sendLog('info', `Consulta de pedidos realizada`, { count: orders.length });
    
    res.json({ 
      success: true, 
      data: orders,
      module: 'ventas',
      count: orders.length
    });
  } catch (error: any) {
    console.error('[ERP-SERVICE] ❌ Error consultando pedidos:', error.message);
    res.status(500).json({ success: false, error: 'Error consultando pedidos' });
  }
});

/**
 * ========== MÓDULO DE INVENTARIO ==========
 * Gestiona el inventario de productos
 */

// GET /internal/erp/inventory
// Consulta el inventario (módulo de Logística)
app.get('/internal/erp/inventory', async (req, res) => {
  try {
    console.log(`[ERP-SERVICE] 📦 Módulo LOGÍSTICA - Consultando inventario`);
    
    const dbResponse = await axios.get(`${DB_MOCK_URL}/db/inventory`);
    const inventory = dbResponse.data.data;
    
    await sendLog('info', `Consulta de inventario realizada`, { count: inventory.length });
    
    res.json({ 
      success: true, 
      data: inventory,
      module: 'logistica',
      count: inventory.length
    });
  } catch (error: any) {
    console.error('[ERP-SERVICE] ❌ Error consultando inventario:', error.message);
    res.status(500).json({ success: false, error: 'Error consultando inventario' });
  }
});

/**
 * ========== MÓDULO DE CLIENTES ==========
 * Gestiona información de clientes
 */

// GET /internal/erp/customers
// Lista todos los clientes (módulo de Marketing/Ventas)
app.get('/internal/erp/customers', async (req, res) => {
  try {
    console.log(`[ERP-SERVICE] 👥 Módulo MARKETING/VENTAS - Consultando clientes`);
    
    const dbResponse = await axios.get(`${DB_MOCK_URL}/db/customers`);
    const customers = dbResponse.data.data;
    
    await sendLog('info', `Consulta de clientes realizada`, { count: customers.length });
    
    res.json({ 
      success: true, 
      data: customers,
      module: 'marketing-ventas',
      count: customers.length
    });
  } catch (error: any) {
    console.error('[ERP-SERVICE] ❌ Error consultando clientes:', error.message);
    res.status(500).json({ success: false, error: 'Error consultando clientes' });
  }
});

/**
 * ========== MÓDULO DE REPORTES ==========
 * Genera reportes consolidados (módulo de Contabilidad)
 */

// GET /internal/erp/reports
// Genera un reporte consolidado (módulo de Contabilidad)
app.get('/internal/erp/reports', async (req, res) => {
  try {
    console.log(`[ERP-SERVICE] 📊 Módulo CONTABILIDAD - Generando reporte consolidado`);
    
    // Obtener datos de múltiples fuentes
    const [ordersRes, inventoryRes, customersRes] = await Promise.all([
      axios.get(`${DB_MOCK_URL}/db/orders`),
      axios.get(`${DB_MOCK_URL}/db/inventory`),
      axios.get(`${DB_MOCK_URL}/db/customers`)
    ]);
    
    const orders = ordersRes.data.data;
    const inventory = inventoryRes.data.data;
    const customers = customersRes.data.data;
    
    // Calcular métricas simples
    const totalOrders = orders.length;
    const totalProducts = inventory.length;
    const totalCustomers = customers.length;
    const totalInventoryValue = inventory.reduce((sum: number, item: any) => 
      sum + (item.stock * item.price), 0
    );
    const totalOrdersValue = orders.reduce((sum: number, order: any) => 
      sum + (order.totalPrice || 0), 0
    );
    
    const report = {
      generatedAt: new Date().toISOString(),
      summary: {
        totalOrders,
        totalProducts,
        totalCustomers,
        totalInventoryValue: totalInventoryValue.toFixed(2),
        totalOrdersValue: totalOrdersValue.toFixed(2)
      },
      orders: orders.slice(0, 10), // Últimos 10 pedidos
      lowStockProducts: inventory.filter((item: any) => item.stock < 20)
    };
    
    await sendLog('info', `Reporte generado exitosamente`, { 
      totalOrders, 
      totalProducts, 
      totalCustomers 
    });
    
    res.json({ 
      success: true, 
      data: report,
      module: 'contabilidad'
    });
  } catch (error: any) {
    console.error('[ERP-SERVICE] ❌ Error generando reporte:', error.message);
    res.status(500).json({ success: false, error: 'Error generando reporte' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'erp-service',
    description: 'Servicio ERP con módulos de negocio',
    modules: ['marketing', 'compras', 'logistica', 'produccion', 'ventas', 'rrhh', 'contabilidad'],
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`\n[ERP-SERVICE] 🏢 Servicio ERP iniciado`);
  console.log(`[ERP-SERVICE] 📍 Puerto: ${PORT}`);
  console.log(`[ERP-SERVICE] 🔗 Conectado a db-mock: ${DB_MOCK_URL}`);
  console.log(`[ERP-SERVICE] 🔗 Conectado a monitoring: ${MONITORING_URL}`);
  console.log(`[ERP-SERVICE] 🔗 Health check: http://localhost:${PORT}/health\n`);
});


