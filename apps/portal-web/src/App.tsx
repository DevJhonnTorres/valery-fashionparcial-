/**
 * PORTAL-WEB
 * 
 * Este es el frontend accesible desde internet.
 * Representa el portal web que los usuarios finales utilizan.
 * 
 * Arquitectura:
 * - Este componente representa la "Capa de Presentación" del diagrama
 * - Se encuentra en la "DMZ" (Zona Desmilitarizada)
 * - Accesible desde internet
 * - Se comunica con api-gateway para todas las operaciones
 */

import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// Usar variable de entorno en producción, localhost en desarrollo
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

interface Order {
  id: string;
  customerId: string;
  productId: string;
  quantity: number;
  status: string;
  totalPrice?: number;
  createdAt?: string;
}

interface Product {
  id: string;
  name: string;
  stock: number;
  price: number;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  tier?: string;
}

function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Estados para modales y formularios
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'inventory' | 'reports'>('dashboard');
  
  // Estado del formulario de pedido
  const [orderForm, setOrderForm] = useState({
    customerId: '',
    productId: '',
    quantity: 1
  });

  // Cargar datos iniciales
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    await Promise.all([
      loadInventory(),
      loadCustomers()
    ]);
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  // Cargar clientes
  const loadCustomers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/customers`);
      setCustomers(response.data.data || []);
    } catch (error) {
      console.error('Error loading customers:', error);
      // Fallback a datos mock si falla
      setCustomers([
        { id: '1', name: 'María González', email: 'maria@example.com', tier: 'premium' },
        { id: '2', name: 'Juan Pérez', email: 'juan@example.com', tier: 'standard' },
        { id: '3', name: 'Ana Martínez', email: 'ana@example.com', tier: 'premium' }
      ]);
    }
  };

  // Crear pedido desde formulario
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!orderForm.customerId || !orderForm.productId || orderForm.quantity < 1) {
      showMessage('error', 'Por favor completa todos los campos');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/orders`, orderForm);
      
      showMessage('success', `✅ Pedido creado exitosamente: ID ${response.data.data.id}`);
      setShowOrderForm(false);
      setOrderForm({ customerId: '', productId: '', quantity: 1 });
      await loadOrders();
      await loadInventory(); // Recargar para actualizar stock
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Cargar lista de pedidos
  const loadOrders = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/orders`);
      setOrders(response.data.data || []);
      setActiveTab('orders');
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Consultar inventario
  const loadInventory = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/inventory`);
      setInventory(response.data.data || []);
      if (!showInventoryModal) setActiveTab('inventory');
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Generar reporte
  const loadReport = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/reports`);
      setReport(response.data.data);
      setActiveTab('reports');
      showMessage('success', '✅ Reporte generado exitosamente');
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Iniciar backup completo
  const handleBackup = async () => {
    if (!confirm('¿Estás seguro de iniciar un backup completo?')) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/backup/full`);
      showMessage('success', `✅ Backup iniciado: ${response.data.message}`);
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Iniciar réplica DR
  const handleDRReplicate = async () => {
    if (!confirm('¿Iniciar réplica a la región secundaria?')) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/dr/replicate`);
      showMessage('success', `✅ Réplica DR iniciada: ${response.data.message}`);
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Obtener nombre del cliente
  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    return customer?.name || customerId;
  };

  // Obtener nombre del producto
  const getProductName = (productId: string) => {
    const product = inventory.find(p => p.id === productId);
    return product?.name || productId;
  };

  // Obtener producto seleccionado
  const selectedProduct = inventory.find(p => p.id === orderForm.productId);

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1>🏢 Valery Fashion</h1>
          <p className="subtitle">Sistema de Gestión ERP - Demo Arquitectura TI</p>
        </div>
      </header>

      {message && (
        <div className={`message message-${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="container">
        {/* Tabs de Navegación */}
        <div className="tabs">
          <button 
            className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            📊 Dashboard
          </button>
          <button 
            className={`tab ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => { setActiveTab('orders'); loadOrders(); }}
          >
            📋 Pedidos
          </button>
          <button 
            className={`tab ${activeTab === 'inventory' ? 'active' : ''}`}
            onClick={() => { setActiveTab('inventory'); loadInventory(); }}
          >
            📦 Inventario
          </button>
          <button 
            className={`tab ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => { setActiveTab('reports'); loadReport(); }}
          >
            📈 Reportes
          </button>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <section className="section">
            <div className="dashboard-header">
              <h2>Panel de Control</h2>
              <button 
                className="btn btn-primary"
                onClick={() => setShowOrderForm(true)}
                disabled={loading}
              >
                ➕ Nuevo Pedido
              </button>
            </div>

            {/* Arquitectura */}
            <div className="architecture-card">
              <h3>📐 Arquitectura del Sistema</h3>
              <div className="architecture-diagram">
                <div className="arch-layer">
                  <div className="arch-box internet">🌐 Internet</div>
                  <div className="arch-arrow">↓</div>
                  <div className="arch-box dmz">🚪 Portal Web (DMZ)</div>
                  <div className="arch-arrow">↓</div>
                  <div className="arch-box gateway">🔀 API Gateway</div>
                  <div className="arch-arrow">↓</div>
                  <div className="arch-box erp">🏢 ERP Service</div>
                  <div className="arch-arrow">↓</div>
                  <div className="arch-box db">🗄️ DB Mock (Oracle)</div>
                </div>
                <div className="arch-side">
                  <div className="arch-box monitoring">📊 Monitoring</div>
                  <div className="arch-box backup">💾 Backup Service</div>
                  <div className="arch-box dr">🌍 DR Region</div>
                </div>
              </div>
            </div>

            {/* Acciones Rápidas */}
            <div className="quick-actions">
              <h3>Acciones Rápidas</h3>
              <div className="actions-grid">
                <button 
                  onClick={() => setShowOrderForm(true)} 
                  disabled={loading}
                  className="action-card primary"
                >
                  <div className="action-icon">➕</div>
                  <div className="action-title">Crear Pedido</div>
                  <div className="action-desc">Nuevo pedido de cliente</div>
                </button>
                <button 
                  onClick={loadInventory} 
                  disabled={loading}
                  className="action-card"
                >
                  <div className="action-icon">📦</div>
                  <div className="action-title">Ver Inventario</div>
                  <div className="action-desc">Consultar productos</div>
                </button>
                <button 
                  onClick={loadReport} 
                  disabled={loading}
                  className="action-card"
                >
                  <div className="action-icon">📊</div>
                  <div className="action-title">Generar Reporte</div>
                  <div className="action-desc">Reporte consolidado</div>
                </button>
                <button 
                  onClick={handleBackup} 
                  disabled={loading}
                  className="action-card warning"
                >
                  <div className="action-icon">💾</div>
                  <div className="action-title">Backup</div>
                  <div className="action-desc">Backup completo</div>
                </button>
                <button 
                  onClick={handleDRReplicate} 
                  disabled={loading}
                  className="action-card warning"
                >
                  <div className="action-icon">🌍</div>
                  <div className="action-title">DR Replicate</div>
                  <div className="action-desc">Réplica secundaria</div>
                </button>
              </div>
            </div>

            {/* Estadísticas Rápidas */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Total Pedidos</div>
                <div className="stat-value">{orders.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Productos</div>
                <div className="stat-value">{inventory.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Clientes</div>
                <div className="stat-value">{customers.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Stock Total</div>
                <div className="stat-value">{inventory.reduce((sum, p) => sum + p.stock, 0)}</div>
              </div>
            </div>
          </section>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <section className="section">
            <div className="section-header">
              <h2>📋 Gestión de Pedidos</h2>
              <button 
                className="btn btn-primary"
                onClick={() => setShowOrderForm(true)}
                disabled={loading}
              >
                ➕ Nuevo Pedido
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <p>No hay pedidos registrados</p>
                <button 
                  className="btn btn-primary"
                  onClick={() => setShowOrderForm(true)}
                >
                  Crear Primer Pedido
                </button>
              </div>
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Cliente</th>
                      <th>Producto</th>
                      <th>Cantidad</th>
                      <th>Precio Unit.</th>
                      <th>Total</th>
                      <th>Estado</th>
                      <th>Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const product = inventory.find(p => p.id === order.productId);
                      return (
                        <tr key={order.id}>
                          <td><strong>#{order.id}</strong></td>
                          <td>{getCustomerName(order.customerId)}</td>
                          <td>{getProductName(order.productId)}</td>
                          <td>{order.quantity}</td>
                          <td>${product?.price.toFixed(2) || 'N/A'}</td>
                          <td><strong>${order.totalPrice?.toFixed(2) || 'N/A'}</strong></td>
                          <td><span className={`badge badge-${order.status}`}>{order.status}</span></td>
                          <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Inventory Tab */}
        {activeTab === 'inventory' && (
          <section className="section">
            <div className="section-header">
              <h2>📦 Inventario de Productos</h2>
              <button 
                className="btn btn-secondary"
                onClick={loadInventory}
                disabled={loading}
              >
                🔄 Actualizar
              </button>
            </div>

            {inventory.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📦</div>
                <p>No hay productos en inventario</p>
                <button className="btn btn-secondary" onClick={loadInventory}>
                  Cargar Inventario
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {inventory.map((product) => (
                  <div key={product.id} className="product-card">
                    <div className="product-header">
                      <h3>{product.name}</h3>
                      <span className="product-id">ID: {product.id}</span>
                    </div>
                    <div className="product-info">
                      <div className="product-stat">
                        <span className="stat-label">Stock:</span>
                        <span className={`stat-value ${product.stock < 20 ? 'low-stock' : ''}`}>
                          {product.stock} unidades
                        </span>
                      </div>
                      <div className="product-stat">
                        <span className="stat-label">Precio:</span>
                        <span className="stat-value price">${product.price.toFixed(2)}</span>
                      </div>
                    </div>
                    {product.stock < 20 && (
                      <div className="product-alert">⚠️ Stock bajo</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <section className="section">
            <div className="section-header">
              <h2>📈 Reportes Consolidados</h2>
              <button 
                className="btn btn-primary"
                onClick={loadReport}
                disabled={loading}
              >
                🔄 Generar Reporte
              </button>
            </div>

            {report ? (
              <div className="report-container">
                <div className="report-summary">
                  <div className="report-metric">
                    <div className="metric-icon">📋</div>
                    <div className="metric-content">
                      <div className="metric-label">Total Pedidos</div>
                      <div className="metric-value">{report.summary?.totalOrders || 0}</div>
                    </div>
                  </div>
                  <div className="report-metric">
                    <div className="metric-icon">📦</div>
                    <div className="metric-content">
                      <div className="metric-label">Productos</div>
                      <div className="metric-value">{report.summary?.totalProducts || 0}</div>
                    </div>
                  </div>
                  <div className="report-metric">
                    <div className="metric-icon">👥</div>
                    <div className="metric-content">
                      <div className="metric-label">Clientes</div>
                      <div className="metric-value">{report.summary?.totalCustomers || 0}</div>
                    </div>
                  </div>
                  <div className="report-metric">
                    <div className="metric-icon">💰</div>
                    <div className="metric-content">
                      <div className="metric-label">Valor Inventario</div>
                      <div className="metric-value">${report.summary?.totalInventoryValue || '0.00'}</div>
                    </div>
                  </div>
                  <div className="report-metric">
                    <div className="metric-icon">💵</div>
                    <div className="metric-content">
                      <div className="metric-label">Valor Pedidos</div>
                      <div className="metric-value">${report.summary?.totalOrdersValue || '0.00'}</div>
                    </div>
                  </div>
                </div>

                {report.lowStockProducts && report.lowStockProducts.length > 0 && (
                  <div className="report-section">
                    <h3>⚠️ Productos con Stock Bajo</h3>
                    <div className="low-stock-list">
                      {report.lowStockProducts.map((product: any) => (
                        <div key={product.id} className="low-stock-item">
                          <strong>{product.name}</strong> - Stock: {product.stock} unidades
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📈</div>
                <p>No hay reporte generado</p>
                <button className="btn btn-primary" onClick={loadReport}>
                  Generar Reporte
                </button>
              </div>
            )}
          </section>
        )}

        {/* Modal de Formulario de Pedido */}
        {showOrderForm && (
          <div className="modal-overlay" onClick={() => !loading && setShowOrderForm(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>➕ Nuevo Pedido</h2>
                <button 
                  className="modal-close"
                  onClick={() => !loading && setShowOrderForm(false)}
                  disabled={loading}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmitOrder} className="order-form">
                <div className="form-group">
                  <label htmlFor="customerId">Cliente *</label>
                  <select
                    id="customerId"
                    value={orderForm.customerId}
                    onChange={(e) => setOrderForm({ ...orderForm, customerId: e.target.value })}
                    required
                    disabled={loading}
                    className="form-input"
                  >
                    <option value="">Selecciona un cliente</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} {customer.tier && `(${customer.tier})`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="productId">Producto *</label>
                  <select
                    id="productId"
                    value={orderForm.productId}
                    onChange={(e) => setOrderForm({ ...orderForm, productId: e.target.value })}
                    required
                    disabled={loading}
                    className="form-input"
                  >
                    <option value="">Selecciona un producto</option>
                    {inventory.map((product) => (
                      <option key={product.id} value={product.id} disabled={product.stock === 0}>
                        {product.name} - ${product.price.toFixed(2)} {product.stock === 0 ? '(Sin stock)' : `(${product.stock} disponibles)`}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedProduct && (
                  <div className="product-preview">
                    <div className="preview-item">
                      <span>Precio unitario:</span>
                      <strong>${selectedProduct.price.toFixed(2)}</strong>
                    </div>
                    <div className="preview-item">
                      <span>Stock disponible:</span>
                      <strong>{selectedProduct.stock} unidades</strong>
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="quantity">Cantidad *</label>
                  <input
                    type="number"
                    id="quantity"
                    min="1"
                    max={selectedProduct?.stock || 999}
                    value={orderForm.quantity}
                    onChange={(e) => setOrderForm({ ...orderForm, quantity: parseInt(e.target.value) || 1 })}
                    required
                    disabled={loading}
                    className="form-input"
                  />
                  {selectedProduct && (
                    <div className="form-hint">
                      Total: <strong>${(selectedProduct.price * orderForm.quantity).toFixed(2)}</strong>
                    </div>
                  )}
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowOrderForm(false)}
                    disabled={loading}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading || !orderForm.customerId || !orderForm.productId}
                  >
                    {loading ? 'Creando...' : 'Crear Pedido'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {loading && !showOrderForm && (
          <div className="loading-overlay">
            <div className="spinner"></div>
            <p>Procesando...</p>
          </div>
        )}
      </div>

      <footer className="footer">
        <p>💡 <strong>Nota:</strong> Esta es una demo mockeada. Revisa la consola del servidor para ver el flujo completo de la arquitectura.</p>
      </footer>
    </div>
  );
}

export default App;
