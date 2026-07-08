import { useEffect, useMemo, useState } from 'react';
import { Package, ScanBarcode } from 'lucide-react';
import { api } from '../api.js';
import Receipt from './Receipt.jsx';
import './Caisse.css';

function Caisse({ token, role, name, businessName, address, ifu, phone, logoUrl, onLogout, standalone = true }) {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tous');

  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeMessage, setBarcodeMessage] = useState('');

  const [discountPercent, setDiscountPercent] = useState('');
  const [amountPaid, setAmountPaid] = useState('');

  const [receiptData, setReceiptData] = useState(null);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getProducts(token);
      setProducts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['Tous', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        selectedCategory === 'Tous' || p.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, selectedCategory]);

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stockQuantity) return prev;
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unitPrice: Number(product.salePrice),
          quantity: 1,
          stockQuantity: product.stockQuantity,
        },
      ];
    });
  }

  function handleBarcodeSubmit(e) {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;

    const product = products.find((p) => p.barcode === code);
    if (!product) {
      setBarcodeMessage(`Aucun produit avec le code-barres "${code}"`);
      setBarcodeInput('');
      return;
    }
    if (product.stockQuantity === 0) {
      setBarcodeMessage(`"${product.name}" est en rupture de stock`);
      setBarcodeInput('');
      return;
    }

    addToCart(product);
    setBarcodeMessage(`"${product.name}" ajoute`);
    setBarcodeInput('');
  }

  function setExactQuantity(productId, rawValue, stockQuantity) {
    const value = Math.max(0, Math.min(stockQuantity, Number(rawValue) || 0));
    setCart((prev) =>
      value === 0
        ? prev.filter((item) => item.productId !== productId)
        : prev.map((item) =>
            item.productId === productId ? { ...item, quantity: value } : item,
          ),
    );
  }

  function decreaseQuantity(productId) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function increaseQuantity(productId) {
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.quantity < item.stockQuantity
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      ),
    );
  }

  function removeFromCart(productId) {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountValue = Number(discountPercent) || 0;
  const total = Math.round(subtotal * (1 - discountValue / 100));
  const paidValue = amountPaid === '' ? null : Number(amountPaid);
  const changeDue = paidValue !== null && paidValue >= total ? paidValue - total : null;

  async function handleValidateSale() {
    if (cart.length === 0) return;
    setSubmitting(true);
    setError('');
    setSuccessMessage('');

    try {
      const lines = cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      }));
      const sale = await api.createSale(token, {
        lines,
        discountPercent: discountValue > 0 ? discountValue : undefined,
        amountPaid: paidValue !== null ? paidValue : undefined,
      });
      setSuccessMessage(`Vente enregistree : ${sale.totalAmount} FCFA`);
      setReceiptData({ sale, items: cart });
      setCart([]);
      setDiscountPercent('');
      setAmountPaid('');
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="caisse-page">
      {standalone && (
        <header className="caisse-header">
          <div>
            <div className="caisse-header__brand">StockGo</div>
            <div className="caisse-header__user">
              {name}
              <span className={`role-badge ${role === 'seller' ? 'role-badge--seller' : ''}`}>
                {role === 'owner' ? 'Proprietaire' : 'Vendeur'}
              </span>
            </div>
          </div>
          <button onClick={onLogout} className="btn-logout">
            Se deconnecter
          </button>
        </header>
      )}

      <div className="caisse-body">
        <section className="catalog-section">
          <h2 className="section-title">Catalogue</h2>

          <form onSubmit={handleBarcodeSubmit} className="barcode-form">
            <ScanBarcode size={18} className="barcode-form__icon" />
            <input
              type="text"
              placeholder="Scanner ou taper un code-barres..."
              value={barcodeInput}
              onChange={(e) => {
                setBarcodeInput(e.target.value);
                setBarcodeMessage('');
              }}
              className="barcode-form__input"
              autoFocus
            />
          </form>
          {barcodeMessage && <p className="barcode-form__message">{barcodeMessage}</p>}

          <div className="catalog-toolbar">
            <input
              type="text"
              placeholder="Rechercher un produit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
            <div className="category-chips">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`category-chip ${
                    selectedCategory === cat ? 'category-chip--active' : ''
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading && <p className="empty-state">Chargement...</p>}
          {error && <p className="error-text">{error}</p>}

          <div className="product-grid">
            {filteredProducts.map((product) => {
              const isLow = product.stockQuantity <= product.alertThreshold;
              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={product.stockQuantity === 0}
                  className="product-card"
                >
                  {product.photoUrl ? (
                    <img src={product.photoUrl} alt="" className="product-card__photo" />
                  ) : (
                    <div className="product-card__photo product-card__photo--placeholder">
                      <Package size={20} />
                    </div>
                  )}
                  <span className="product-card__name">{product.name}</span>
                  <span className="product-card__price">{product.salePrice} FCFA</span>
                  <span className={`stock-pill ${isLow ? 'stock-pill--low' : ''}`}>
                    Stock : {product.stockQuantity}
                  </span>
                </button>
              );
            })}
          </div>

          {!loading && filteredProducts.length === 0 && (
            <p className="empty-state">Aucun produit ne correspond a la recherche.</p>
          )}
        </section>

        <aside className="receipt">
          <h2 className="receipt__title">Ticket en cours</h2>
          <p className="receipt__subtitle">
            {cart.length === 0
              ? 'Clique sur un produit pour commencer'
              : `${cart.length} article${cart.length > 1 ? 's' : ''}`}
          </p>

          {cart.map((item) => (
            <div key={item.productId} className="receipt-line">
              <div className="receipt-line__row">
                <span className="receipt-line__name">{item.name}</span>
                <span className="receipt-line__amount">
                  {item.unitPrice * item.quantity} FCFA
                </span>
              </div>
              <div className="receipt-line__controls">
                <button
                  onClick={() => decreaseQuantity(item.productId)}
                  className="btn-qty"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max={item.stockQuantity}
                  value={item.quantity}
                  onChange={(e) =>
                    setExactQuantity(item.productId, e.target.value, item.stockQuantity)
                  }
                  className="qty-input"
                />
                <button
                  onClick={() => increaseQuantity(item.productId)}
                  className="btn-qty"
                >
                  +
                </button>
                <button
                  onClick={() => removeFromCart(item.productId)}
                  className="btn-remove"
                >
                  Retirer
                </button>
              </div>
            </div>
          ))}

          {cart.length > 0 && (
            <div className="checkout-extra">
              <div className="checkout-extra__row">
                <label htmlFor="discount-input">Remise (%)</label>
                <input
                  id="discount-input"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="0"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="checkout-extra__input"
                />
              </div>

              <div className="checkout-extra__line">
                <span>Sous-total</span>
                <span>{subtotal} FCFA</span>
              </div>
              {discountValue > 0 && (
                <div className="checkout-extra__line">
                  <span>Remise ({discountValue}%)</span>
                  <span>-{subtotal - total} FCFA</span>
                </div>
              )}
              <div className="receipt-total">
                <span>Total</span>
                <span className="receipt-total__amount">{total} FCFA</span>
              </div>

              <div className="checkout-extra__row">
                <label htmlFor="paid-input">Montant recu (especes)</label>
                <input
                  id="paid-input"
                  type="number"
                  min="0"
                  placeholder={String(total)}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="checkout-extra__input"
                />
              </div>
              {changeDue !== null && (
                <div className="receipt-total">
                  <span>Monnaie a rendre</span>
                  <span className="receipt-total__amount">{changeDue} FCFA</span>
                </div>
              )}
              {paidValue !== null && paidValue < total && (
                <p className="error-text" style={{ fontSize: '0.78rem' }}>
                  Montant insuffisant.
                </p>
              )}
            </div>
          )}

          {cart.length === 0 && (
            <div className="receipt-total">
              <span>Total</span>
              <span className="receipt-total__amount">0 FCFA</span>
            </div>
          )}

          {successMessage && <p className="sale-success">{successMessage}</p>}

          <button
            onClick={handleValidateSale}
            disabled={
              cart.length === 0 ||
              submitting ||
              (paidValue !== null && paidValue < total)
            }
            className="btn-validate"
          >
            {submitting ? 'Enregistrement...' : 'Valider la vente'}
          </button>
        </aside>
      </div>

      {receiptData && (
        <Receipt
          businessName={businessName}
          address={address}
          ifu={ifu}
          phone={phone}
          logoUrl={logoUrl}
          sellerName={name}
          sale={receiptData.sale}
          items={receiptData.items}
          onClose={() => setReceiptData(null)}
        />
      )}
    </div>
  );
}

export default Caisse;