import { useEffect, useState } from 'react';
import { api } from '../api.js';
import './OwnerScreens.css';

function Stock({ token }) {
  const [products, setProducts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [supplier, setSupplier] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [productsData, alertsData] = await Promise.all([
        api.getProducts(token),
        api.getStockAlerts(token),
      ]);
      setProducts(productsData);
      setAlerts(alertsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRestock(e) {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      await api.restock(token, {
        productId,
        quantity: Number(quantity),
        supplier: supplier || undefined,
      });
      setSuccessMessage('Stock mis a jour avec succes.');
      setProductId('');
      setQuantity('');
      setSupplier('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Stock</h1>

      <div className="panel">
        <h2 className="panel-title">Reapprovisionner un produit</h2>
        <form onSubmit={handleRestock} className="inline-form">
          <div className="form-field">
            <label>Produit</label>
            <select
              className="field-input"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              required
            >
              <option value="">-- Choisir --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (stock actuel : {p.stockQuantity})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Quantite ajoutee</label>
            <input
              type="number"
              min="1"
              className="field-input"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              style={{ width: '100px' }}
            />
          </div>
          <div className="form-field">
            <label>Fournisseur (optionnel)</label>
            <input
              className="field-input"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Enregistrement...' : 'Reapprovisionner'}
          </button>
        </form>
        {error && <p className="error-text" style={{ marginTop: '0.8rem' }}>{error}</p>}
        {successMessage && (
          <p className="sale-success" style={{ marginTop: '0.8rem' }}>
            {successMessage}
          </p>
        )}
      </div>

      <div className="panel">
        <h2 className="panel-title">Alertes de rupture</h2>
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : alerts.length === 0 ? (
          <p className="empty-state">Aucune alerte -- tous les stocks sont corrects.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Produit</th>
                <th>Stock actuel</th>
                <th>Seuil d'alerte</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>
                    <span className="badge-inactive">{p.stockQuantity}</span>
                  </td>
                  <td>{p.alertThreshold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Stock;