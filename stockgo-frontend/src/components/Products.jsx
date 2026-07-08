import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2, Check, X, Camera, Package } from 'lucide-react';
import { api } from '../api.js';
import './OwnerScreens.css';

function Products({ token }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [alertThreshold, setAlertThreshold] = useState('');
  const [maxStock, setMaxStock] = useState('');
  const [unit, setUnit] = useState('');
  const [location, setLocation] = useState('');
  const [reference, setReference] = useState('');
  const [barcode, setBarcode] = useState('');
  const [photoUrl, setPhotoUrl] = useState(null);
  const [creating, setCreating] = useState(false);
  const newPhotoInputRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({});
  const editPhotoInputRef = useRef(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setProducts(await api.getProducts(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function readPhotoAsDataUrl(file, onDone) {
    const reader = new FileReader();
    reader.onload = () => onDone(reader.result);
    reader.readAsDataURL(file);
  }

  function handleNewPhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    readPhotoAsDataUrl(file, setPhotoUrl);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setCreating(true);
    try {
      await api.createProduct(token, {
        name,
        category: category || undefined,
        salePrice: Number(salePrice),
        purchasePrice: purchasePrice ? Number(purchasePrice) : undefined,
        stockQuantity: stockQuantity ? Number(stockQuantity) : undefined,
        alertThreshold: alertThreshold ? Number(alertThreshold) : undefined,
        maxStock: maxStock ? Number(maxStock) : undefined,
        unit: unit || undefined,
        location: location || undefined,
        reference: reference || undefined,
        barcode: barcode || undefined,
        photoUrl: photoUrl || undefined,
      });
      setSuccessMessage(`"${name}" ajoute au catalogue.`);
      setName('');
      setCategory('');
      setSalePrice('');
      setPurchasePrice('');
      setStockQuantity('');
      setAlertThreshold('');
      setMaxStock('');
      setUnit('');
      setLocation('');
      setReference('');
      setBarcode('');
      setPhotoUrl(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  function startEdit(product) {
    setEditingId(product.id);
    setEditValues({
      name: product.name,
      category: product.category || '',
      salePrice: product.salePrice,
      alertThreshold: product.alertThreshold,
      maxStock: product.maxStock ?? '',
      unit: product.unit || '',
      location: product.location || '',
      reference: product.reference || '',
      barcode: product.barcode || '',
      photoUrl: product.photoUrl || null,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditValues({});
  }

  function handleEditPhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    readPhotoAsDataUrl(file, (dataUrl) =>
      setEditValues((v) => ({ ...v, photoUrl: dataUrl })),
    );
  }

  async function saveEdit(id) {
    setError('');
    try {
      await api.updateProduct(token, id, {
        name: editValues.name,
        category: editValues.category || undefined,
        salePrice: Number(editValues.salePrice),
        alertThreshold: Number(editValues.alertThreshold),
        maxStock: editValues.maxStock !== '' ? Number(editValues.maxStock) : undefined,
        unit: editValues.unit || undefined,
        location: editValues.location || undefined,
        reference: editValues.reference || undefined,
        barcode: editValues.barcode || undefined,
        photoUrl: editValues.photoUrl || undefined,
      });
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Retirer "${product.name}" du catalogue ? Il ne sera plus vendable, mais restera visible dans l'historique des ventes passees.`,
    );
    if (!confirmed) return;

    setError('');
    try {
      await api.deleteProduct(token, product.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Produits</h1>

      <div className="panel">
        <h2 className="panel-title">Ajouter un produit</h2>
        <form onSubmit={handleCreate} className="inline-form">
          <div className="form-field">
            <label>Photo</label>
            <button
              type="button"
              onClick={() => newPhotoInputRef.current?.click()}
              className="product-photo-picker"
            >
              {photoUrl ? (
                <img src={photoUrl} alt="" className="product-photo-picker__img" />
              ) : (
                <Camera size={18} />
              )}
            </button>
            <input
              ref={newPhotoInputRef}
              type="file"
              accept="image/*"
              onChange={handleNewPhotoChange}
              style={{ display: 'none' }}
            />
          </div>
          <div className="form-field">
            <label>Nom</label>
            <input
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label>Categorie (optionnel)</label>
            <input
              className="field-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="ex: boissons"
            />
          </div>
          <div className="form-field">
            <label>Prix de vente (FCFA)</label>
            <input
              type="number"
              min="0"
              className="field-input"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              required
              style={{ width: '110px' }}
            />
          </div>
          <div className="form-field">
            <label>Prix d'achat (optionnel)</label>
            <input
              type="number"
              min="0"
              className="field-input"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              style={{ width: '110px' }}
            />
          </div>
          <div className="form-field">
            <label>Stock initial</label>
            <input
              type="number"
              min="0"
              className="field-input"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              placeholder="0"
              style={{ width: '90px' }}
            />
          </div>
          <div className="form-field">
            <label>Seuil d'alerte (min)</label>
            <input
              type="number"
              min="0"
              className="field-input"
              value={alertThreshold}
              onChange={(e) => setAlertThreshold(e.target.value)}
              placeholder="5"
              style={{ width: '90px' }}
            />
          </div>
          <div className="form-field">
            <label>Stock maximum (optionnel)</label>
            <input
              type="number"
              min="0"
              className="field-input"
              value={maxStock}
              onChange={(e) => setMaxStock(e.target.value)}
              placeholder="ex: 200"
              style={{ width: '90px' }}
            />
          </div>
          <div className="form-field">
            <label>Unite (optionnel)</label>
            <input
              className="field-input"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="ex: Sac, Carton"
              style={{ width: '110px' }}
            />
          </div>
          <div className="form-field">
            <label>Emplacement (optionnel)</label>
            <input
              className="field-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="ex: Rayon A3"
              style={{ width: '110px' }}
            />
          </div>
          <div className="form-field">
            <label>Reference (optionnel)</label>
            <input
              className="field-input"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="ex: ART-001"
              style={{ width: '110px' }}
            />
          </div>
          <div className="form-field">
            <label>Code-barres (optionnel)</label>
            <input
              className="field-input"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Scanner ou taper"
              style={{ width: '140px' }}
            />
          </div>
          <button type="submit" disabled={creating} className="btn-primary">
            {creating ? 'Ajout...' : 'Ajouter au catalogue'}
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
        <h2 className="panel-title">Catalogue actuel</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '-0.5rem', marginBottom: '1rem' }}>
          Survole une ligne pour la modifier ou la retirer.
        </p>
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : products.length === 0 ? (
          <p className="empty-state">Aucun produit pour le moment.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th></th>
                <th>Nom</th>
                <th>Categorie</th>
                <th>Prix de vente</th>
                <th>Stock</th>
                <th>Min / Max</th>
                <th>Unite</th>
                <th>Emplacement</th>
                <th>Reference</th>
                <th>Code-barres</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const isEditing = editingId === p.id;
                return (
                  <tr key={p.id} className={isEditing ? '' : 'hoverable-row'}>
                    <td>
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => editPhotoInputRef.current?.click()}
                            className="product-photo-picker product-photo-picker--small"
                          >
                            {editValues.photoUrl ? (
                              <img src={editValues.photoUrl} alt="" className="product-photo-picker__img" />
                            ) : (
                              <Camera size={14} />
                            )}
                          </button>
                          <input
                            ref={editPhotoInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleEditPhotoChange}
                            style={{ display: 'none' }}
                          />
                        </>
                      ) : p.photoUrl ? (
                        <img src={p.photoUrl} alt="" className="product-thumb" />
                      ) : (
                        <div className="product-thumb product-thumb--placeholder">
                          <Package size={16} />
                        </div>
                      )}
                    </td>
                    {isEditing ? (
                      <>
                        <td>
                          <input
                            className="edit-row-input"
                            value={editValues.name}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, name: e.target.value }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="edit-row-input"
                            value={editValues.category}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, category: e.target.value }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            className="edit-row-input"
                            value={editValues.salePrice}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, salePrice: e.target.value }))
                            }
                          />
                        </td>
                        <td>{p.stockQuantity}</td>
                        <td style={{ display: 'flex', gap: '4px' }}>
                          <input
                            type="number"
                            className="edit-row-input"
                            style={{ maxWidth: '55px' }}
                            value={editValues.alertThreshold}
                            onChange={(e) =>
                              setEditValues((v) => ({
                                ...v,
                                alertThreshold: e.target.value,
                              }))
                            }
                            title="Seuil minimum"
                          />
                          <input
                            type="number"
                            className="edit-row-input"
                            style={{ maxWidth: '55px' }}
                            value={editValues.maxStock}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, maxStock: e.target.value }))
                            }
                            title="Stock maximum"
                          />
                        </td>
                        <td>
                          <input
                            className="edit-row-input"
                            style={{ maxWidth: '80px' }}
                            value={editValues.unit}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, unit: e.target.value }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="edit-row-input"
                            style={{ maxWidth: '90px' }}
                            value={editValues.location}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, location: e.target.value }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="edit-row-input"
                            style={{ maxWidth: '90px' }}
                            value={editValues.reference}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, reference: e.target.value }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="edit-row-input"
                            style={{ maxWidth: '110px' }}
                            value={editValues.barcode}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, barcode: e.target.value }))
                            }
                            placeholder="Scanner ou taper"
                          />
                        </td>
                        <td>
                          <div className="row-actions" style={{ opacity: 1 }}>
                            <button
                              className="icon-btn"
                              onClick={() => saveEdit(p.id)}
                              title="Enregistrer"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              className="icon-btn"
                              onClick={cancelEdit}
                              title="Annuler"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{p.name}</td>
                        <td>{p.category || '--'}</td>
                        <td>{p.salePrice} FCFA</td>
                        <td>
                          <span
                            className={
                              p.stockQuantity <= p.alertThreshold
                                ? 'badge-inactive'
                                : 'badge-active'
                            }
                          >
                            {p.stockQuantity}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                          {p.alertThreshold} / {p.maxStock ?? '--'}
                        </td>
                        <td>{p.unit || '--'}</td>
                        <td>{p.location || '--'}</td>
                        <td>{p.reference || '--'}</td>
                        <td>{p.barcode || '--'}</td>
                        <td>
                          <div className="row-actions">
                            <button
                              className="icon-btn"
                              onClick={() => startEdit(p)}
                              title="Modifier"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              className="icon-btn icon-btn--danger"
                              onClick={() => handleDelete(p)}
                              title="Retirer du catalogue"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Products;