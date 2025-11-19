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
  phone?: string;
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
  const [showProductForm, setShowProductForm] = useState(false);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showOrderDetail, setShowOrderDetail] = useState<string | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'inventory' | 'customers' | 'reports'>('dashboard');
  
  // Estados para búsqueda y filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [customerFilter, setCustomerFilter] = useState<string>('all');
  
  // Estado del formulario de pedido
  const [orderForm, setOrderForm] = useState({
    customerId: '',
    productId: '',
    quantity: 1
  });

  // Estado del formulario de producto
  const [productForm, setProductForm] = useState({
    name: '',
    stock: 0,
    price: 0
  });

  // Estado del formulario de cliente
  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    tier: 'standard',
    phone: ''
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

  // Funciones de búsqueda y filtrado
  const filteredOrders = orders.filter(order => {
    const matchesSearch = searchTerm === '' || 
      getCustomerName(order.customerId).toLowerCase().includes(searchTerm.toLowerCase()) ||
      getProductName(order.productId).toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id.includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    const matchesCustomer = customerFilter === 'all' || order.customerId === customerFilter;
    return matchesSearch && matchesStatus && matchesCustomer;
  });

  const filteredProducts = inventory.filter(product =>
    searchTerm === '' || product.name.toLowerCase().includes(searchTerm.toLowerCase()) || product.id.includes(searchTerm)
  );

  const filteredCustomers = customers.filter(customer =>
    searchTerm === '' || customer.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    customer.email.toLowerCase().includes(searchTerm.toLowerCase()) || customer.id.includes(searchTerm)
  );

  // Actualizar estado de pedido
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setLoading(true);
    try {
      await axios.put(`${API_BASE_URL}/orders/${orderId}`, { status: newStatus });
      showMessage('success', `✅ Estado del pedido actualizado a: ${newStatus}`);
      await loadOrders();
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Eliminar pedido
  const deleteOrder = async (orderId: string) => {
    if (!confirm('¿Estás seguro de eliminar este pedido?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_BASE_URL}/orders/${orderId}`);
      showMessage('success', '✅ Pedido eliminado exitosamente');
      await loadOrders();
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Crear/Editar producto
  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingProduct) {
        await axios.put(`${API_BASE_URL}/inventory/${editingProduct.id}`, productForm);
        showMessage('success', '✅ Producto actualizado exitosamente');
      } else {
        await axios.post(`${API_BASE_URL}/inventory`, productForm);
        showMessage('success', '✅ Producto creado exitosamente');
      }
      setShowProductForm(false);
      setEditingProduct(null);
      setProductForm({ name: '', stock: 0, price: 0 });
      await loadInventory();
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Eliminar producto
  const deleteProduct = async (productId: string) => {
    if (!confirm('¿Estás seguro de eliminar este producto?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_BASE_URL}/inventory/${productId}`);
      showMessage('success', '✅ Producto eliminado exitosamente');
      await loadInventory();
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Crear/Editar cliente
  const handleSubmitCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingCustomer) {
        await axios.put(`${API_BASE_URL}/customers/${editingCustomer.id}`, customerForm);
        showMessage('success', '✅ Cliente actualizado exitosamente');
      } else {
        await axios.post(`${API_BASE_URL}/customers`, customerForm);
        showMessage('success', '✅ Cliente creado exitosamente');
      }
      setShowCustomerForm(false);
      setEditingCustomer(null);
      setCustomerForm({ name: '', email: '', tier: 'standard', phone: '' });
      await loadCustomers();
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Eliminar cliente
  const deleteCustomer = async (customerId: string) => {
    if (!confirm('¿Estás seguro de eliminar este cliente?')) return;
    setLoading(true);
    try {
      await axios.delete(`${API_BASE_URL}/customers/${customerId}`);
      showMessage('success', '✅ Cliente eliminado exitosamente');
      await loadCustomers();
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Exportar datos
  const exportData = (type: 'orders' | 'inventory' | 'customers') => {
    let data: any;
    let filename: string;
    
    if (type === 'orders') {
      data = orders;
      filename = `pedidos-${new Date().toISOString().split('T')[0]}.json`;
    } else if (type === 'inventory') {
      data = inventory;
      filename = `inventario-${new Date().toISOString().split('T')[0]}.json`;
    } else {
      data = customers;
      filename = `clientes-${new Date().toISOString().split('T')[0]}.json`;
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showMessage('success', `✅ Datos exportados: ${filename}`);
  };

  // Ver detalles de pedido
  const viewOrderDetails = async (orderId: string) => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/orders/${orderId}`);
      setEditingOrder(response.data.data);
      setShowOrderDetail(orderId);
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <p className="company-top">DISTRIBUCIONES</p>
          <h1>VALERY FASHION</h1>
          <p className="company-bottom">CALI SAS</p>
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
            className={`tab ${activeTab === 'customers' ? 'active' : ''}`}
            onClick={() => { setActiveTab('customers'); loadCustomers(); }}
          >
            👥 Clientes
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
                <div className="stat-change">+{orders.filter(o => {
                  const date = new Date(o.createdAt || '');
                  const today = new Date();
                  return date.toDateString() === today.toDateString();
                }).length} hoy</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Productos</div>
                <div className="stat-value">{inventory.length}</div>
                <div className="stat-change">{inventory.filter(p => p.stock < 20).length} con stock bajo</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Clientes</div>
                <div className="stat-value">{customers.length}</div>
                <div className="stat-change">{customers.filter(c => c.tier === 'premium').length} premium</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Valor Total Inventario</div>
                <div className="stat-value">${inventory.reduce((sum, p) => sum + (p.stock * p.price), 0).toFixed(0)}</div>
                <div className="stat-change">{inventory.reduce((sum, p) => sum + p.stock, 0)} unidades</div>
              </div>
            </div>

            {/* Gráfico Simple de Pedidos por Estado */}
            {orders.length > 0 && (
              <div className="chart-section">
                <h3>📊 Distribución de Pedidos por Estado</h3>
                <div className="chart-container">
                  {['pending', 'completed', 'cancelled'].map(status => {
                    const count = orders.filter(o => o.status === status).length;
                    const percentage = orders.length > 0 ? (count / orders.length) * 100 : 0;
                    return (
                      <div key={status} className="chart-item">
                        <div className="chart-label">{status}</div>
                        <div className="chart-bar">
                          <div 
                            className="chart-fill" 
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                        <div className="chart-value">{count} ({percentage.toFixed(0)}%)</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <section className="section">
            <div className="section-header">
              <h2>📋 Gestión de Pedidos</h2>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="btn btn-secondary"
                  onClick={() => exportData('orders')}
                  disabled={loading}
                >
                  📥 Exportar
                </button>
                <button 
                  className="btn btn-primary"
                  onClick={() => setShowOrderForm(true)}
                  disabled={loading}
                >
                  ➕ Nuevo Pedido
                </button>
              </div>
            </div>

            {/* Búsqueda y Filtros */}
            <div className="filters-section">
              <input
                type="text"
                placeholder="🔍 Buscar pedidos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="filter-select"
              >
                <option value="all">Todos los estados</option>
                <option value="pending">Pendiente</option>
                <option value="completed">Completado</option>
                <option value="cancelled">Cancelado</option>
              </select>
              <select
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                className="filter-select"
              >
                <option value="all">Todos los clientes</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {filteredOrders.length === 0 ? (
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
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const product = inventory.find(p => p.id === order.productId);
                      return (
                        <tr key={order.id}>
                          <td><strong>#{order.id}</strong></td>
                          <td>{getCustomerName(order.customerId)}</td>
                          <td>{getProductName(order.productId)}</td>
                          <td>{order.quantity}</td>
                          <td>${product?.price.toFixed(2) || 'N/A'}</td>
                          <td><strong>${order.totalPrice?.toFixed(2) || 'N/A'}</strong></td>
                          <td>
                            <select
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                              className="status-select"
                              disabled={loading}
                            >
                              <option value="pending">Pendiente</option>
                              <option value="completed">Completado</option>
                              <option value="cancelled">Cancelado</option>
                            </select>
                          </td>
                          <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}</td>
                          <td>
                            <div className="action-buttons">
                              <button
                                className="btn-icon"
                                onClick={() => viewOrderDetails(order.id)}
                                title="Ver detalles"
                              >
                                👁️
                              </button>
                              <button
                                className="btn-icon danger"
                                onClick={() => deleteOrder(order.id)}
                                title="Eliminar"
                                disabled={loading}
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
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
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="btn btn-secondary"
                  onClick={() => exportData('inventory')}
                  disabled={loading}
                >
                  📥 Exportar
                </button>
                <button 
                  className="btn btn-secondary"
                  onClick={loadInventory}
                  disabled={loading}
                >
                  🔄 Actualizar
                </button>
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductForm({ name: '', stock: 0, price: 0 });
                    setShowProductForm(true);
                  }}
                  disabled={loading}
                >
                  ➕ Nuevo Producto
                </button>
              </div>
            </div>

            {/* Búsqueda */}
            <div className="filters-section">
              <input
                type="text"
                placeholder="🔍 Buscar productos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>

            {filteredProducts.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📦</div>
                <p>No hay productos en inventario</p>
                <button className="btn btn-secondary" onClick={loadInventory}>
                  Cargar Inventario
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {filteredProducts.map((product) => (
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
                    <div className="product-actions">
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          setEditingProduct(product);
                          setProductForm({ name: product.name, stock: product.stock, price: product.price });
                          setShowProductForm(true);
                        }}
                        disabled={loading}
                      >
                        ✏️ Editar
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => deleteProduct(product.id)}
                        disabled={loading}
                      >
                        🗑️ Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Customers Tab */}
        {activeTab === 'customers' && (
          <section className="section">
            <div className="section-header">
              <h2>👥 Gestión de Clientes</h2>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="btn btn-secondary"
                  onClick={() => exportData('customers')}
                  disabled={loading}
                >
                  📥 Exportar
                </button>
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingCustomer(null);
                    setCustomerForm({ name: '', email: '', tier: 'standard', phone: '' });
                    setShowCustomerForm(true);
                  }}
                  disabled={loading}
                >
                  ➕ Nuevo Cliente
                </button>
              </div>
            </div>

            {/* Búsqueda */}
            <div className="filters-section">
              <input
                type="text"
                placeholder="🔍 Buscar clientes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>

            {filteredCustomers.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👥</div>
                <p>No hay clientes registrados</p>
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingCustomer(null);
                    setCustomerForm({ name: '', email: '', tier: 'standard', phone: '' });
                    setShowCustomerForm(true);
                  }}
                >
                  Crear Primer Cliente
                </button>
              </div>
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Nombre</th>
                      <th>Email</th>
                      <th>Tier</th>
                      <th>Teléfono</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((customer) => (
                      <tr key={customer.id}>
                        <td><strong>#{customer.id}</strong></td>
                        <td><strong>{customer.name}</strong></td>
                        <td>{customer.email}</td>
                        <td><span className={`badge tier-${customer.tier}`}>{customer.tier || 'standard'}</span></td>
                        <td>{customer.phone || 'N/A'}</td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className="btn-icon"
                              onClick={() => {
                                setEditingCustomer(customer);
                                setCustomerForm({ 
                                  name: customer.name, 
                                  email: customer.email, 
                                  tier: customer.tier || 'standard',
                                  phone: customer.phone || ''
                                });
                                setShowCustomerForm(true);
                              }}
                              title="Editar"
                            >
                              ✏️
                            </button>
                            <button
                              className="btn-icon danger"
                              onClick={() => deleteCustomer(customer.id)}
                              title="Eliminar"
                              disabled={loading}
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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

        {/* Modal de Formulario de Producto */}
        {showProductForm && (
          <div className="modal-overlay" onClick={() => !loading && setShowProductForm(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editingProduct ? '✏️ Editar Producto' : '➕ Nuevo Producto'}</h2>
                <button 
                  className="modal-close"
                  onClick={() => !loading && setShowProductForm(false)}
                  disabled={loading}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmitProduct} className="order-form">
                <div className="form-group">
                  <label htmlFor="productName">Nombre del Producto *</label>
                  <input
                    type="text"
                    id="productName"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    required
                    disabled={loading}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="productStock">Stock *</label>
                  <input
                    type="number"
                    id="productStock"
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: parseInt(e.target.value) || 0 })}
                    required
                    disabled={loading}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="productPrice">Precio *</label>
                  <input
                    type="number"
                    id="productPrice"
                    min="0"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: parseFloat(e.target.value) || 0 })}
                    required
                    disabled={loading}
                    className="form-input"
                  />
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowProductForm(false)}
                    disabled={loading}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Guardando...' : editingProduct ? 'Actualizar' : 'Crear Producto'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Formulario de Cliente */}
        {showCustomerForm && (
          <div className="modal-overlay" onClick={() => !loading && setShowCustomerForm(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editingCustomer ? '✏️ Editar Cliente' : '➕ Nuevo Cliente'}</h2>
                <button 
                  className="modal-close"
                  onClick={() => !loading && setShowCustomerForm(false)}
                  disabled={loading}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSubmitCustomer} className="order-form">
                <div className="form-group">
                  <label htmlFor="customerName">Nombre *</label>
                  <input
                    type="text"
                    id="customerName"
                    value={customerForm.name}
                    onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                    required
                    disabled={loading}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="customerEmail">Email *</label>
                  <input
                    type="email"
                    id="customerEmail"
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                    required
                    disabled={loading}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="customerTier">Tier</label>
                  <select
                    id="customerTier"
                    value={customerForm.tier}
                    onChange={(e) => setCustomerForm({ ...customerForm, tier: e.target.value })}
                    disabled={loading}
                    className="form-input"
                  >
                    <option value="standard">Standard</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="customerPhone">Teléfono</label>
                  <input
                    type="text"
                    id="customerPhone"
                    value={customerForm.phone}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                    disabled={loading}
                    className="form-input"
                  />
                </div>

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowCustomerForm(false)}
                    disabled={loading}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                  >
                    {loading ? 'Guardando...' : editingCustomer ? 'Actualizar' : 'Crear Cliente'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal de Detalles de Pedido */}
        {showOrderDetail && editingOrder && (
          <div className="modal-overlay" onClick={() => setShowOrderDetail(null)}>
            <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>📋 Detalles del Pedido #{editingOrder.id}</h2>
                <button 
                  className="modal-close"
                  onClick={() => setShowOrderDetail(null)}
                >
                  ×
                </button>
              </div>

              <div className="order-details">
                <div className="detail-section">
                  <h3>Información del Cliente</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="detail-label">Cliente:</span>
                      <span className="detail-value">{getCustomerName(editingOrder.customerId)}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Email:</span>
                      <span className="detail-value">{customers.find(c => c.id === editingOrder.customerId)?.email || 'N/A'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Tier:</span>
                      <span className="detail-value">{customers.find(c => c.id === editingOrder.customerId)?.tier || 'standard'}</span>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Información del Producto</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="detail-label">Producto:</span>
                      <span className="detail-value">{getProductName(editingOrder.productId)}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Cantidad:</span>
                      <span className="detail-value">{editingOrder.quantity}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Precio Unitario:</span>
                      <span className="detail-value">${selectedProduct?.price.toFixed(2) || 'N/A'}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Total:</span>
                      <span className="detail-value highlight">${editingOrder.totalPrice?.toFixed(2) || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Estado y Fechas</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="detail-label">Estado:</span>
                      <select
                        value={editingOrder.status}
                        onChange={(e) => {
                          setEditingOrder({ ...editingOrder, status: e.target.value });
                          updateOrderStatus(editingOrder.id, e.target.value);
                        }}
                        className="status-select"
                        disabled={loading}
                      >
                        <option value="pending">Pendiente</option>
                        <option value="completed">Completado</option>
                        <option value="cancelled">Cancelado</option>
                      </select>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Fecha de Creación:</span>
                      <span className="detail-value">
                        {editingOrder.createdAt ? new Date(editingOrder.createdAt).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {loading && !showOrderForm && !showProductForm && !showCustomerForm && (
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
