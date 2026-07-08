import { useEffect, useRef, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Bell } from 'lucide-react';
import { api } from '../api.js';
import { useClickOutside } from '../hooks/useClickOutside.js';
import './OwnerScreens.css';

const CATEGORY_COLORS = ['#e8a33d', '#3d2645', '#5a8f7b', '#b85c38', '#8a8378', '#c98a28'];

const KPI_PERIODS = [
  { key: 'today', label: "Aujourd'hui", compareLabel: 'vs hier' },
  { key: 'week', label: 'Cette semaine', compareLabel: 'vs semaine precedente' },
  { key: 'month', label: 'Ce mois', compareLabel: 'vs mois precedent' },
  { key: 'year', label: 'Cette annee', compareLabel: 'vs annee precedente' },
  { key: 'all', label: 'Tout', compareLabel: null },
  { key: 'custom', label: 'Periode personnalisee', compareLabel: 'vs periode precedente' },
];

function toISODate(date) {
  return date.toISOString().slice(0, 10);
}

function formatShortDate(isoDate) {
  const d = new Date(isoDate);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

function formatDateTime(isoString) {
  const d = new Date(isoString);
  return `${d.toLocaleDateString('fr-FR')} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}

function periodToRange(period, customFrom, customTo, today) {
  const toStr = toISODate(today);
  if (period === 'custom') {
    return { from: customFrom, to: customTo };
  }
  if (period === 'today') {
    return { from: toStr, to: toStr };
  }
  if (period === 'week') {
    const from = new Date(today);
    from.setDate(today.getDate() - 7);
    return { from: toISODate(from), to: toStr };
  }
  if (period === 'month') {
    const from = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: toISODate(from), to: toStr };
  }
  if (period === 'year') {
    const from = new Date(today.getFullYear(), 0, 1);
    return { from: toISODate(from), to: toStr };
  }
  return null;
}

function ChangeBadge({ percent, label }) {
  if (percent === undefined || percent === null || !label) return null;
  const isUp = percent > 0;
  const isFlat = percent === 0;
  const color = isFlat
    ? 'var(--color-text-muted)'
    : isUp
      ? 'var(--color-success)'
      : 'var(--color-danger)';
  const arrow = isFlat ? '' : isUp ? '\u2191' : '\u2193';
  return (
    <span style={{ fontSize: '0.72rem', fontWeight: 700, color, display: 'block', marginTop: '4px' }}>
      {arrow} {Math.abs(percent)}% {label}
    </span>
  );
}

function OwnerDashboard({ token }) {
  const today = new Date();
  const defaultRevenueFrom = new Date();
  defaultRevenueFrom.setDate(today.getDate() - 13);
  const defaultSalesFrom = new Date();
  defaultSalesFrom.setDate(today.getDate() - 6);
  const defaultCustomFrom = new Date();
  defaultCustomFrom.setDate(today.getDate() - 6);

  const [kpiPeriod, setKpiPeriod] = useState('today');
  const [kpiFrom, setKpiFrom] = useState(toISODate(defaultCustomFrom));
  const [kpiTo, setKpiTo] = useState(toISODate(today));
  const [revenue, setRevenue] = useState(null);
  const [categories, setCategories] = useState([]);

  const [products, setProducts] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [topSellers, setTopSellers] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  useClickOutside(notifRef, () => setNotifOpen(false));

  const [revenueFrom, setRevenueFrom] = useState(toISODate(defaultRevenueFrom));
  const [revenueTo, setRevenueTo] = useState(toISODate(today));
  const [timeline, setTimeline] = useState([]);

  const [salesFrom, setSalesFrom] = useState(toISODate(defaultSalesFrom));
  const [salesTo, setSalesTo] = useState(toISODate(today));
  const [salesByDay, setSalesByDay] = useState([]);

  useEffect(() => {
    loadStatic();
  }, []);

  useEffect(() => {
    loadPeriodData();

    const range = periodToRange(kpiPeriod, kpiFrom, kpiTo, today);
    if (range) {
      setRevenueFrom(range.from);
      setRevenueTo(range.to);
      setSalesFrom(range.from);
      setSalesTo(range.to);
    }
  }, [kpiPeriod, kpiFrom, kpiTo]);

  useEffect(() => {
    loadRevenueTimeline();
  }, [revenueFrom, revenueTo]);

  useEffect(() => {
    loadSalesTimeline();
  }, [salesFrom, salesTo]);

  async function loadStatic() {
    setLoading(true);
    setError('');
    try {
      const [allProducts, topProductsData, topSellersData, salesData] = await Promise.all([
        api.getProducts(token),
        api.getTopProducts(token, 5),
        api.getTopSellers(token, 5),
        api.getSales(token),
      ]);
      setProducts(allProducts);
      setTopProducts(topProductsData);
      setTopSellers(topSellersData);
      setRecentSales(salesData.slice(0, 5));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadPeriodData() {
    try {
      const params =
        kpiPeriod === 'custom' ? { from: kpiFrom, to: kpiTo } : { period: kpiPeriod };
      const [revenueData, categoryData] = await Promise.all([
        api.getRevenue(token, params),
        api.getCategoryBreakdown(token, params),
      ]);
      setRevenue(revenueData);
      setCategories(categoryData);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadRevenueTimeline() {
    try {
      const data = await api.getRevenueTimeline(token, { from: revenueFrom, to: revenueTo });
      setTimeline(data.map((d) => ({ ...d, label: formatShortDate(d.date) })));
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadSalesTimeline() {
    try {
      const data = await api.getSalesCountTimeline(token, { from: salesFrom, to: salesTo });
      setSalesByDay(data.map((d) => ({ ...d, label: formatShortDate(d.date) })));
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="screen">
        <h1 className="screen-title">Tableau de bord</h1>
        <p className="empty-state">Chargement...</p>
      </div>
    );
  }

  const alerts = products.filter((p) => p.stockQuantity <= p.alertThreshold);
  const averageBasket =
    revenue && revenue.salesCount > 0 ? Math.round(revenue.totalRevenue / revenue.salesCount) : 0;
  const previousAverageBasket =
    revenue?.previousSalesCount > 0
      ? Math.round(revenue.previousRevenue / revenue.previousSalesCount)
      : 0;
  const basketChangePercent =
    revenue?.previousSalesCount === undefined
      ? undefined
      : previousAverageBasket === 0
        ? averageBasket > 0
          ? 100
          : 0
        : Math.round(((averageBasket - previousAverageBasket) / previousAverageBasket) * 100);

  const maxProductQty = Math.max(...topProducts.map((p) => p.totalQuantitySold), 1);
  const currentPeriodInfo = KPI_PERIODS.find((p) => p.key === kpiPeriod);

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <h1 className="screen-title">Tableau de bord</h1>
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

      {error && <p className="error-text">{error}</p>}

      <div className="period-tabs">
        {KPI_PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setKpiPeriod(p.key)}
            className={`period-tab ${kpiPeriod === p.key ? 'period-tab--active' : ''}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {kpiPeriod === 'custom' && (
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '1.2rem' }}>
          <input
            type="date"
            value={kpiFrom}
            max={kpiTo}
            onChange={(e) => setKpiFrom(e.target.value)}
            className="field-input"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
          />
          <span style={{ color: 'var(--color-text-muted)' }}>-</span>
          <input
            type="date"
            value={kpiTo}
            min={kpiFrom}
            max={toISODate(today)}
            onChange={(e) => setKpiTo(e.target.value)}
            className="field-input"
            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
          />
        </div>
      )}

      <div className="stat-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-card__label">Chiffre d'affaires</div>
          <div className="stat-card__value">{revenue?.totalRevenue ?? 0} FCFA</div>
          <ChangeBadge percent={revenue?.revenueChangePercent} label={currentPeriodInfo?.compareLabel} />
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Ventes</div>
          <div className="stat-card__value">{revenue?.salesCount ?? 0}</div>
          <ChangeBadge percent={revenue?.salesCountChangePercent} label={currentPeriodInfo?.compareLabel} />
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Panier moyen</div>
          <div className="stat-card__value">{averageBasket} FCFA</div>
          <ChangeBadge percent={basketChangePercent} label={currentPeriodInfo?.compareLabel} />
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Produits en alerte</div>
          <div
            className="stat-card__value"
            style={{ color: alerts.length > 0 ? 'var(--color-danger)' : undefined }}
          >
            {alerts.length}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        <div className="panel" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="panel-title" style={{ marginBottom: 0 }}>Evolution des ventes</h2>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input
                type="date"
                value={revenueFrom}
                max={revenueTo}
                onChange={(e) => setRevenueFrom(e.target.value)}
                className="field-input"
                style={{ padding: '0.3rem 0.5rem', fontSize: '0.78rem' }}
              />
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem' }}>-</span>
              <input
                type="date"
                value={revenueTo}
                min={revenueFrom}
                max={toISODate(today)}
                onChange={(e) => setRevenueTo(e.target.value)}
                className="field-input"
                style={{ padding: '0.3rem 0.5rem', fontSize: '0.78rem' }}
              />
            </div>
          </div>
          <div style={{ width: '100%', height: 200 }}>
            <ResponsiveContainer>
              <AreaChart data={timeline} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e8a33d" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#e8a33d" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8e0dc" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                  width={38}
                />
                <Tooltip formatter={(v) => [`${v} FCFA`, "Chiffre d'affaires"]} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#e8a33d"
                  strokeWidth={2}
                  fill="url(#revenueFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 0 }}>
          <h2 className="panel-title">Vente par categorie</h2>
          {categories.length === 0 ? (
            <p className="empty-state">Aucune donnee sur cette periode.</p>
          ) : (
            <>
              <div style={{ width: '100%', height: 140 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={categories}
                      dataKey="revenue"
                      nameKey="category"
                      innerRadius={35}
                      outerRadius={60}
                      strokeWidth={2}
                    >
                      {categories.map((_, i) => (
                        <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `${v} FCFA`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend-list">
                {categories.map((c, i) => (
                  <div key={c.category} className="legend-item">
                    <span
                      className="legend-dot"
                      style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                    />
                    <span className="legend-item__name">{c.category}</span>
                    <span className="legend-item__pct">{c.percentage}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="panel" style={{ marginBottom: 0 }}>
          <h2 className="panel-title">Meilleurs produits</h2>
          {topProducts.length === 0 ? (
            <p className="empty-state">Aucune vente pour l'instant.</p>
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
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        <div className="panel" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="panel-title" style={{ marginBottom: 0 }}>Ventes par jour</h2>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input
                type="date"
                value={salesFrom}
                max={salesTo}
                onChange={(e) => setSalesFrom(e.target.value)}
                className="field-input"
                style={{ padding: '0.3rem 0.5rem', fontSize: '0.78rem' }}
              />
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.78rem' }}>-</span>
              <input
                type="date"
                value={salesTo}
                min={salesFrom}
                max={toISODate(today)}
                onChange={(e) => setSalesTo(e.target.value)}
                className="field-input"
                style={{ padding: '0.3rem 0.5rem', fontSize: '0.78rem' }}
              />
            </div>
          </div>
          <div style={{ width: '100%', height: 200 }}>
            <ResponsiveContainer>
              <BarChart data={salesByDay} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8e0dc" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={28} allowDecimals={false} />
                <Tooltip formatter={(v) => [v, 'Ventes']} />
                <Bar dataKey="count" fill="#3d2645" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 0 }}>
          <h2 className="panel-title">Meilleurs vendeurs</h2>
          {topSellers.length === 0 ? (
            <p className="empty-state">Aucune vente pour l'instant.</p>
          ) : (
            topSellers.map((s, i) => (
              <div key={s.sellerId} className="ranked-list-item">
                <span className="ranked-list-item__number">{i + 1}</span>
                <div className="ranked-list-item__info">
                  <p className="ranked-list-item__name">{s.sellerName}</p>
                  <p className="ranked-list-item__sub">{s.salesCount} ventes</p>
                </div>
                <span className="ranked-list-item__amount">{s.totalRevenue} FCFA</span>
              </div>
            ))
          )}
        </div>

        <div className="panel" style={{ marginBottom: 0 }}>
          <h2 className="panel-title">Stock critique</h2>
          {alerts.length === 0 ? (
            <p className="empty-state">Tous les stocks sont corrects.</p>
          ) : (
            alerts.map((p) => {
              const isCritical = p.stockQuantity === 0 || p.stockQuantity <= Math.floor(p.alertThreshold / 2);
              return (
                <div key={p.id} className="critical-stock-item">
                  <span>{p.name}</span>
                  <div className="critical-stock-item__right">
                    <span style={{ color: 'var(--color-text-muted)' }}>Stock: {p.stockQuantity}</span>
                    <span className={isCritical ? 'badge-critical' : 'badge-low'}>
                      {isCritical ? 'Critique' : 'Faible'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="panel">
        <h2 className="panel-title">Dernieres ventes</h2>
        {recentSales.length === 0 ? (
          <p className="empty-state">Aucune vente enregistree pour l'instant.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Vendeur</th>
                <th>Articles</th>
                <th>Montant</th>
              </tr>
            </thead>
            <tbody>
              {recentSales.map((sale) => {
                const itemCount = sale.lines.reduce((sum, l) => sum + l.quantity, 0);
                return (
                  <tr key={sale.id}>
                    <td>{formatDateTime(sale.createdAt)}</td>
                    <td>{sale.sellerName}</td>
                    <td>{itemCount}</td>
                    <td style={{ fontWeight: 700 }}>{sale.totalAmount} FCFA</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default OwnerDashboard;