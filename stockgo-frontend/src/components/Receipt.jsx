import { Printer, X, ShoppingBasket } from 'lucide-react';
import './Receipt.css';

function formatDateTime(isoString) {
  const d = new Date(isoString);
  return `${d.toLocaleDateString('fr-FR')} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}

function buildReference(saleId) {
  return `RV-${saleId.replace(/-/g, '').slice(-8).toUpperCase()}`;
}

function BarcodeSvg({ value }) {
  const bars = [];
  for (let i = 0; i < value.length; i++) {
    bars.push(1 + (value.charCodeAt(i) % 3));
  }
  const totalWidth = bars.reduce((sum, w) => sum + w + 2, 0);
  let x = 0;
  const rects = bars.map((w, i) => {
    const rect = <rect key={i} x={x} y={0} width={w} height={40} fill="#111" />;
    x += w + 2;
    return rect;
  });

  return (
    <svg viewBox={`0 0 ${totalWidth} 40`} width="100%" height="40" preserveAspectRatio="none">
      {rects}
    </svg>
  );
}

function Receipt({ businessName, address, phone, ifu, logoUrl, sellerName, sale, items, onClose }) {
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const reference = buildReference(sale.id);
  const hasDiscount = Number(sale.discountPercent) > 0;

  function handlePrint() {
    window.print();
  }

  return (
    <div className="receipt-overlay">
      <div className="receipt-card">
        <div className="receipt-actions no-print">
          <button onClick={handlePrint} className="btn-primary">
            <Printer size={16} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            Imprimer
          </button>
          <button onClick={onClose} className="icon-btn" aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <div className="receipt-print-area">
          <div className="receipt-paper">
            <div className="receipt-paper__icon">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="receipt-paper__logo" />
              ) : (
                <ShoppingBasket size={34} strokeWidth={1.5} />
              )}
            </div>
            <p className="receipt-paper__shop-name">{businessName || 'StockGo'}</p>
            {address && <p className="receipt-paper__meta">{address}</p>}
            {phone && <p className="receipt-paper__meta">Tel : {phone}</p>}
            {ifu && <p className="receipt-paper__meta">NCC : {ifu}</p>}

            <div className="receipt-paper__divider" />

            <p className="receipt-paper__section-title">RECU DE VENTE</p>
            <div className="receipt-paper__row">
              <span>N°</span>
              <span>{reference}</span>
            </div>
            <div className="receipt-paper__row">
              <span>Date</span>
              <span>{formatDateTime(sale.createdAt)}</span>
            </div>
            <div className="receipt-paper__row">
              <span>Caissier</span>
              <span>{sellerName}</span>
            </div>

            <div className="receipt-paper__divider" />

            <table className="receipt-paper__table">
              <thead>
                <tr>
                  <th>Designation</th>
                  <th>Qte</th>
                  <th>P.U</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.productId}>
                    <td>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>{item.unitPrice}</td>
                    <td>{item.quantity * item.unitPrice}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="receipt-paper__divider receipt-paper__divider--solid" />

            <div className="receipt-paper__row">
              <span>Sous-total</span>
              <span>{sale.subtotalAmount} FCFA</span>
            </div>
            {hasDiscount && (
              <div className="receipt-paper__row">
                <span>Remise ({sale.discountPercent}%)</span>
                <span>-{sale.subtotalAmount - sale.totalAmount} FCFA</span>
              </div>
            )}
            <div className="receipt-paper__row receipt-paper__total">
              <span>TOTAL</span>
              <span>{sale.totalAmount} FCFA</span>
            </div>

            {sale.amountPaid !== null && sale.amountPaid !== undefined && (
              <>
                <div className="receipt-paper__row">
                  <span>Montant paye</span>
                  <span>{sale.amountPaid} FCFA</span>
                </div>
                <div className="receipt-paper__row">
                  <span>Monnaie</span>
                  <span>{sale.changeAmount} FCFA</span>
                </div>
              </>
            )}

            <p className="receipt-paper__item-count">{itemCount} article{itemCount > 1 ? 's' : ''}</p>

            <div className="receipt-paper__divider" />

            <p className="receipt-paper__thanks">Merci pour votre achat !</p>
            <p className="receipt-paper__thanks-sub">A bientot.</p>

            <div className="receipt-paper__barcode">
              <BarcodeSvg value={reference} />
            </div>
            <p className="receipt-paper__reference">{reference}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Receipt;