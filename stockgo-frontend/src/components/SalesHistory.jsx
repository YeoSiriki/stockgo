import { Fragment, useEffect, useState } from 'react';
import { api } from '../api.js';
import './OwnerScreens.css';

function formatDateTime(isoString) {
  const date = new Date(isoString);
  const datePart = date.toLocaleDateString('fr-FR');
  const timePart = date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} a ${timePart}`;
}

function SalesHistory({ token }) {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setSales(await api.getSales(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Historique des ventes</h1>

      {error && <p className="error-text">{error}</p>}

      <div className="panel">
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : sales.length === 0 ? (
          <p className="empty-state">Aucune vente enregistree pour le moment.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Date et heure</th>
                <th>Articles</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sales.map((sale) => {
                const isExpanded = expandedId === sale.id;
                const itemCount = sale.lines.reduce((sum, l) => sum + l.quantity, 0);
                return (
                  <Fragment key={sale.id}>
                    <tr>
                      <td>{formatDateTime(sale.createdAt)}</td>
                      <td>{itemCount} article{itemCount > 1 ? 's' : ''}</td>
                      <td style={{ fontWeight: 700 }}>{sale.totalAmount} FCFA</td>
                      <td>
                        <button
                          className="btn-small"
                          onClick={() => setExpandedId(isExpanded ? null : sale.id)}
                        >
                          {isExpanded ? 'Masquer' : 'Detail'}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={4} style={{ backgroundColor: 'var(--color-bg)' }}>
                          {sale.lines.map((line) => (
                            <div
                              key={line.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '0.3rem 0',
                                fontSize: '0.85rem',
                              }}
                            >
                              <span>
                                {line.product?.name || 'Produit supprime'} x {line.quantity}
                              </span>
                              <span>
                                {Number(line.unitSalePrice) * line.quantity} FCFA
                              </span>
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default SalesHistory;