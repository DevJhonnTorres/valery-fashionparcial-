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

import React, { useState } from 'react';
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

function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  // Crear un pedido de prueba
  const handleCreateOrder = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/orders`, {
        customerId: '1',
        productId: '101',
        quantity: 2
      });
      
      showMessage('success', `✅ Pedido creado: ID ${response.data.data.id}`);
      await loadOrders(); // Recargar lista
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
      showMessage('success', `✅ ${response.data.data?.length || 0} pedidos cargados`);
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
      showMessage('success', `✅ ${response.data.data?.length || 0} productos cargados`);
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
      showMessage('success', '✅ Reporte generado exitosamente');
    } catch (error: any) {
      showMessage('error', `❌ Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Iniciar backup completo
  const handleBackup = async () => {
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

  return (
    <div className="app">
      <header className="header">
        <h1>🏢 Valery Fashion</h1>
        <p className="subtitle">Demo de Arquitectura de TI</p>
      </header>

      {message && (
        <div className={`message message-${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="container">
        {/* Diagrama de Arquitectura */}
        <section className="section architecture">
          <h2>📐 Arquitectura del Sistema</h2>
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
        </section>

        {/* Acciones de Demo */}
        <section className="section">
          <h2>🎮 Acciones de Demo</h2>
          <div className="actions-grid">
            <button 
              onClick={handleCreateOrder} 
              disabled={loading}
              className="action-btn primary"
            >
              ➕ Crear Pedido de Prueba
            </button>
            <button 
              onClick={loadOrders} 
              disabled={loading}
              className="action-btn"
            >
              📋 Ver Pedidos
            </button>
            <button 
              onClick={loadInventory} 
              disabled={loading}
              className="action-btn"
            >
              📦 Consultar Inventario
            </button>
            <button 
              onClick={loadReport} 
              disabled={loading}
              className="action-btn"
            >
              📊 Generar Reporte
            </button>
            <button 
              onClick={handleBackup} 
              disabled={loading}
              className="action-btn secondary"
            >
              💾 Iniciar Backup Completo
            </button>
            <button 
              onClick={handleDRReplicate} 
              disabled={loading}
              className="action-btn secondary"
            >
              🌍 Réplica a Región Secundaria
            </button>
          </div>
        </section>

        {/* Resultados */}
        {orders.length > 0 && (
          <section className="section">
            <h2>📋 Pedidos ({orders.length})</h2>
            <div className="data-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Cliente</th>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Estado</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.id}</td>
                      <td>{order.customerId}</td>
                      <td>{order.productId}</td>
                      <td>{order.quantity}</td>
                      <td><span className="badge">{order.status}</span></td>
                      <td>${order.totalPrice?.toFixed(2) || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {inventory.length > 0 && (
          <section className="section">
            <h2>📦 Inventario ({inventory.length})</h2>
            <div className="data-table">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Producto</th>
                    <th>Stock</th>
                    <th>Precio</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.name}</td>
                      <td>{item.stock}</td>
                      <td>${item.price.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {report && (
          <section className="section">
            <h2>📊 Reporte Consolidado</h2>
            <div className="report">
              <div className="report-summary">
                <div className="metric">
                  <span className="metric-label">Total Pedidos:</span>
                  <span className="metric-value">{report.summary?.totalOrders || 0}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Total Productos:</span>
                  <span className="metric-value">{report.summary?.totalProducts || 0}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Total Clientes:</span>
                  <span className="metric-value">{report.summary?.totalCustomers || 0}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Valor Inventario:</span>
                  <span className="metric-value">${report.summary?.totalInventoryValue || '0.00'}</span>
                </div>
                <div className="metric">
                  <span className="metric-label">Valor Pedidos:</span>
                  <span className="metric-value">${report.summary?.totalOrdersValue || '0.00'}</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {loading && (
          <div className="loading">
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

