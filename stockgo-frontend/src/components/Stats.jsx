import { useEffect, useState } from 'react';
import { api } from '../api.js';
import './OwnerScreens.css';

function Stats({ token }) {
  const [period, setPeriod] = useState('all');
  const [revenue, setRevenue] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, [period]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [revenueData, topProductsData] = await Promise.all([
        api.getRevenue(token, period === 'all' ? undefined : period),
        api.getTopProducts(token, 5),
      ]);
      setRevenue(revenueData);
      setTopProducts(topProductsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const maxQuantity = Math.max(...topProducts.map((p) => p.totalQuantitySold), 1);

  return (
    <div className="screen">
      <h1 className="screen-title">Statistiques</h1>

      <div className="period-tabs">
        {[
          { key: 'today', label: "Aujourd'hui" },
          { key: 'week', label: '7 derniers jours' },
          { key: 'month', label: 'Ce mois' },
          { key: 'all', label: 'Tout' },
        ].map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`period-tab ${period === p.key ? 'period-tab--active' : ''}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {error && <p className="error-text">{error}</p>}

      {loading ? (
        <p className="empty-state">Chargement...</p>
      ) : (
        <>
          <div className="stat-cards">
            <div className="stat-card">
              <div className="stat-card__label">Chiffre d'affaires</div>
              <div className="stat-card__value">{revenue?.totalRevenue ?? 0} FCFA</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Nombre de ventes</div>
              <div className="stat-card__value">{revenue?.salesCount ?? 0}</div>
            </div>
          </div>

          <div className="panel">
            <h2 className="panel-title">Produits les plus vendus</h2>
            {topProducts.length === 0 ? (
              <p className="empty-state">Aucune vente enregistree pour l'instant.</p>
            ) : (
              topProducts.map((p) => (
                <div key={p.productId} className="rank-row">
                  <span className="rank-row__label">{p.name}</span>
                  <div className="rank-row__bar-track">
                    <div
                      className="rank-row__bar-fill"
                      style={{
                        width: `${(p.totalQuantitySold / maxQuantity) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="rank-row__value">{p.totalQuantitySold}</span>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Stats;