import { useEffect, useState } from 'react';
import { ClipboardList, Printer } from 'lucide-react';
import { api } from '../api.js';
import './OwnerScreens.css';
import './Bons.css';

const BON_COLOR = '#1e3a5f';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function firstOfMonthISO() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}

function formatDate(dateLike) {
  return new Date(dateLike).toLocaleDateString('fr-FR');
}

function StockCard({ token, businessName, address, phone, ifu, logoUrl }) {
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState('');
  const [from, setFrom] = useState(firstOfMonthISO());
  const [to, setTo] = useState(todayISO());
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (productId) loadCard();
  }, [productId, from, to]);

  async function loadProducts() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getProducts(token);
      setProducts(data);
      if (data.length > 0) setProductId(data[0].id);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadCard() {
    setError('');
    try {
      const data = await api.getStockCard(token, productId, { from, to });
      setCard(data);
    } catch (err) {
      setError(err.message);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="screen">
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.2rem', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 className="screen-title" style={{ marginBottom: '0.2rem' }}>Fiche de stock</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Historique complet des mouvements d'un article.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="form-field">
            <label>Article</label>
            <select className="field-input" value={productId} onChange={(e) => setProductId(e.target.value)} style={{ minWidth: '200px' }}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Du</label>
            <input type="date" className="field-input" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Au</label>
            <input type="date" className="field-input" value={to} min={from} max={todayISO()} onChange={(e) => setTo(e.target.value)} />
          </div>
          <button onClick={handlePrint} disabled={!card} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
            <Printer size={16} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            Imprimer
          </button>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}
      {loading && <p className="empty-state">Chargement...</p>}

      {card && (
        <div className="bon-print-area">
          <div className="bon-print-wrapper" style={{ '--bon-color': BON_COLOR, maxWidth: '100%' }}>
            <span className="bon-badge">FICHE DE STOCK PAR ARTICLE</span>

            <div className="bon-card">
              <div className="bon-card__top">
                <div className="bon-card__shop">
                  <div className="bon-card__shop-icon">
                    {logoUrl ? (
                      <img src={logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }} />
                    ) : (
                      <ClipboardList size={20} />
                    )}
                  </div>
                  <div>
                    <p className="bon-card__shop-name">{businessName || 'Ma boutique'}</p>
                    {address && <p className="bon-card__shop-meta">{address}</p>}
                    {phone && <p className="bon-card__shop-meta">Tel : {phone}{ifu ? ` | NCC : ${ifu}` : ''}</p>}
                  </div>
                </div>
                <div className="bon-card__number-box">
                  <p className="bon-number">Periode</p>
                  <p>Du {formatDate(from)} au {formatDate(to)}</p>
                </div>
              </div>

              <div className="bon-info-grid">
                <div className="bon-info-grid__row">
                  <span className="bon-info-grid__label">Article :</span>
                  <span className="bon-info-grid__value">{card.product.name}</span>
                </div>
                <div className="bon-info-grid__row">
                  <span className="bon-info-grid__label">Stock minimum :</span>
                  <span className="bon-info-grid__value">{card.product.alertThreshold}</span>
                </div>
                <div className="bon-info-grid__row">
                  <span className="bon-info-grid__label">Reference :</span>
                  <span className="bon-info-grid__value">{card.product.reference || '--'}</span>
                </div>
                <div className="bon-info-grid__row">
                  <span className="bon-info-grid__label">Stock maximum :</span>
                  <span className="bon-info-grid__value">{card.product.maxStock ?? '--'}</span>
                </div>
                <div className="bon-info-grid__row">
                  <span className="bon-info-grid__label">Unite :</span>
                  <span className="bon-info-grid__value">{card.product.unit || '--'}</span>
                </div>
                <div className="bon-info-grid__row">
                  <span className="bon-info-grid__label">Emplacement :</span>
                  <span className="bon-info-grid__value">{card.product.location || '--'}</span>
                </div>
              </div>

              {card.history.length === 0 ? (
                <p className="empty-state">Aucun mouvement sur cette periode.</p>
              ) : (
                <table className="stockcard-table">
                  <thead>
                    <tr>
                      <th rowSpan={2}>Date</th>
                      <th rowSpan={2}>N° Document</th>
                      <th rowSpan={2}>Libelle / Operation</th>
                      <th colSpan={3}>ENTREES</th>
                      <th colSpan={3}>SORTIES</th>
                      <th colSpan={2}>STOCK</th>
                      <th rowSpan={2}>Observation</th>
                    </tr>
                    <tr>
                      <th>Quantite</th>
                      <th>Prix Unit.</th>
                      <th>Montant</th>
                      <th>Quantite</th>
                      <th>Prix Unit.</th>
                      <th>Montant</th>
                      <th>Quantite</th>
                      <th>Valeur</th>
                    </tr>
                  </thead>
                  <tbody>
                    {card.history.map((h, i) => (
                      <tr key={i}>
                        <td>{formatDate(h.date)}</td>
                        <td>{h.documentNumber}</td>
                        <td>{h.label}</td>
                        <td>{h.entryQuantity ?? '-'}</td>
                        <td>{h.entryUnitPrice ?? '-'}</td>
                        <td>{h.entryAmount ?? '-'}</td>
                        <td>{h.exitQuantity ?? '-'}</td>
                        <td>{h.exitUnitPrice ?? '-'}</td>
                        <td>{h.exitAmount ?? '-'}</td>
                        <td>{h.remainingStock}</td>
                        <td>{h.remainingValue}</td>
                        <td>{h.observation || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3}>TOTAUX</td>
                      <td>{card.totals.entryQuantity}</td>
                      <td></td>
                      <td>{card.totals.entryAmount}</td>
                      <td>{card.totals.exitQuantity}</td>
                      <td></td>
                      <td>{card.totals.exitAmount}</td>
                      <td colSpan={2}></td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.2rem' }}>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div className="stockcard-summary-box">
                    <p className="stockcard-summary-box__label">STOCK FINAL</p>
                    <p className="stockcard-summary-box__value">{card.finalStock.quantity}</p>
                  </div>
                  <div className="stockcard-summary-box">
                    <p className="stockcard-summary-box__label">VALEUR TOTALE</p>
                    <p className="stockcard-summary-box__value">{card.finalStock.value} FCFA</p>
                  </div>
                </div>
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

export default StockCard;