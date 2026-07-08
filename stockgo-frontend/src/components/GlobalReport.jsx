import { useEffect, useState } from 'react';
import { FileBarChart, Printer } from 'lucide-react';
import { api } from '../api.js';
import './OwnerScreens.css';
import './Bons.css';

const BON_COLOR = '#3d2645';

const PERIODS = [
  { key: 'today', label: "Aujourd'hui" },
  { key: 'week', label: '7 derniers jours' },
  { key: 'month', label: 'Ce mois' },
  { key: 'year', label: 'Cette annee' },
  { key: 'all', label: 'Tout' },
];

function ChangeBadge({ percent }) {
  if (percent === undefined || percent === null) return null;
  const isUp = percent > 0;
  const isFlat = percent === 0;
  const color = isFlat ? 'var(--color-text-muted)' : isUp ? 'var(--color-success)' : 'var(--color-danger)';
  const arrow = isFlat ? '' : isUp ? '\u2191' : '\u2193';
  return (
    <span style={{ fontSize: '0.75rem', fontWeight: 700, color, marginLeft: '6px' }}>
      {arrow} {Math.abs(percent)}% vs periode precedente
    </span>
  );
}

function GlobalReport({ token, businessName, address, phone, ifu, logoUrl }) {
  const [period, setPeriod] = useState('month');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, [period]);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getGlobalReport(token, { period });
      setReport(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  const periodLabel = PERIODS.find((p) => p.key === period)?.label || period;

  return (
    <div className="screen">
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <div>
          <h1 className="screen-title" style={{ marginBottom: '0.2rem' }}>Rapport global</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Chiffre d'affaires, marge et benefice net -- vue d'ensemble de la rentabilite.
          </p>
        </div>
        <button onClick={handlePrint} disabled={!report} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
          <Printer size={16} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          Imprimer
        </button>
      </div>

      <div className="period-tabs no-print">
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
      ) : report && (
        <div className="bon-print-area">
          <div className="bon-print-wrapper" style={{ '--bon-color': BON_COLOR, maxWidth: '100%' }}>
            <span className="bon-badge">RAPPORT GLOBAL -- {periodLabel.toUpperCase()}</span>

            <div className="bon-card">
              <div className="bon-card__top">
                <div className="bon-card__shop">
                  <div className="bon-card__shop-icon">
                    {logoUrl ? (
                      <img src={logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }} />
                    ) : (
                      <FileBarChart size={20} />
                    )}
                  </div>
                  <div>
                    <p className="bon-card__shop-name">{businessName || 'Ma boutique'}</p>
                    {address && <p className="bon-card__shop-meta">{address}</p>}
                    {phone && <p className="bon-card__shop-meta">Tel : {phone}{ifu ? ` | NCC : ${ifu}` : ''}</p>}
                  </div>
                </div>
                <div className="bon-card__number-box">
                  <p className="bon-number">{periodLabel}</p>
                  <p>Genere le {new Date().toLocaleDateString('fr-FR')}</p>
                </div>
              </div>

              <div className="stat-cards" style={{ gridTemplateColumns: 'repeat(5, 1fr)', marginBottom: '1.5rem' }}>
                <div className="stat-card">
                  <div className="stat-card__label">Chiffre d'affaires</div>
                  <div className="stat-card__value">{report.revenue} FCFA</div>
                  {report.previous && <ChangeBadge percent={report.previous.revenueChangePercent} />}
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Cout des marchandises</div>
                  <div className="stat-card__value">{report.cogs} FCFA</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Marge brute</div>
                  <div className="stat-card__value">{report.grossMargin} FCFA</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Depenses</div>
                  <div className="stat-card__value">{report.expenses} FCFA</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card__label">Benefice net</div>
                  <div
                    className="stat-card__value"
                    style={{ color: report.netProfit < 0 ? 'var(--color-danger)' : 'var(--color-success)' }}
                  >
                    {report.netProfit} FCFA
                  </div>
                  {report.previous && <ChangeBadge percent={report.previous.netProfitChangePercent} />}
                </div>
              </div>

              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontStyle: 'italic', marginTop: '-1rem', marginBottom: '1.5rem' }}>
                Le cout des marchandises est calcule avec le prix d'achat actuel de chaque produit -- une
                estimation si ce prix a change depuis la vente.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div>
                  <h2 className="panel-title">Top 5 produits vendus</h2>
                  {report.topProducts.length === 0 ? (
                    <p className="empty-state">Aucune vente sur cette periode.</p>
                  ) : (
                    <table className="bon-table">
                      <thead>
                        <tr>
                          <th>Produit</th>
                          <th>Qte vendue</th>
                          <th>CA genere</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.topProducts.map((p) => (
                          <tr key={p.productId}>
                            <td>{p.name}</td>
                            <td>{p.totalQuantitySold}</td>
                            <td>{p.totalRevenue} FCFA</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div>
                  <h2 className="panel-title">Top 5 categories de depenses</h2>
                  {report.topExpenseCategories.length === 0 ? (
                    <p className="empty-state">Aucune depense sur cette periode.</p>
                  ) : (
                    <table className="bon-table">
                      <thead>
                        <tr>
                          <th>Categorie</th>
                          <th>Montant</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.topExpenseCategories.map((c) => (
                          <tr key={c.category}>
                            <td>{c.category}</td>
                            <td>{c.amount} FCFA</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="bon-signatures">
                <div className="bon-signature">
                  <p className="bon-signature__label">Visa / Approbation</p>
                  <p className="bon-signature__line">Nom / Signature</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GlobalReport;