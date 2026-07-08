import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { api } from '../api.js';
import { useClickOutside } from '../hooks/useClickOutside.js';
import './OwnerScreens.css';

const PERIODS = [
  { key: 'today', label: "Aujourd'hui" },
  { key: 'week', label: '7 derniers jours' },
  { key: 'month', label: 'Ce mois' },
  { key: 'all', label: 'Tout' },
];

function SellerDashboard({ token }) {
  const [period, setPeriod] = useState('today');
  const [revenue, setRevenue] = useState(null);
  const [topProducts, setTopProducts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  useClickOutside(notifRef, () => setNotifOpen(false));

  useEffect(() => {
    load();
  }, [period]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [revenueData, topProductsData, alertsData] = await Promise.all([
        api.getMyRevenue(token, period === 'all' ? undefined : period),
        api.getMyTopProducts(token, 5),
        api.getStockAlerts(token),
      ]);
      setRevenue(revenueData);
      setTopProducts(topProductsData);
      setAlerts(alertsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <h1 className="screen-title">Mon tableau de bord</h1>
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            onClick={() => setNotifOpen((o) => !o)}
            className="notif-bell"
            aria-label="Notifications"
          >
            <Bell size={19} />
            {alerts.length > 0 && (
              <span className="notif-bell__badge">{alerts.length}</span>
            )}
          </button>
          {notifOpen && (
            <div className="notif-dropdown">
              <p className="notif-dropdown__title">Alertes de stock</p>
              {alerts.length === 0 ? (
                <p className="empty-state" style={{ padding: '0.5rem 0' }}>
                  Aucune alerte pour l'instant.
                </p>
              ) : (
                alerts.map((p) => (
                  <div key={p.id} className="notif-dropdown__item">
                    <span>{p.name}</span>
                    <span className="badge-inactive">Stock: {p.stockQuantity}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="period-tabs">
        {PERIODS.map((p) => (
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
              <div className="stat-card__label">Mon chiffre d'affaires</div>
              <div className="stat-card__value">{revenue?.totalRevenue ?? 0} FCFA</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Mes ventes</div>
              <div className="stat-card__value">{revenue?.salesCount ?? 0}</div>
            </div>
          </div>

          <div className="panel">
            <h2 className="panel-title">Mes produits les plus vendus</h2>
            {topProducts.length === 0 ? (
              <p className="empty-state">Tu n'as pas encore enregistre de vente.</p>
            ) : (
              topProducts.map((p, i) => (
                <div key={p.productId} className="ranked-list-item">
                  <span className="ranked-list-item__number">{i + 1}</span>
                  <div className="ranked-list-item__info">
                    <p className="ranked-list-item__name">{p.name}</p>
                    <p className="ranked-list-item__sub">{p.totalQuantitySold} ventes</p>
                  </div>
                  <span className="ranked-list-item__amount">{p.totalRevenue} FCFA</span>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default SellerDashboard;