import { useEffect, useState } from 'react';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import { api } from '../api.js';
import './OwnerScreens.css';

function Suppliers({ token }) {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({});

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setSuppliers(await api.getSuppliers(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setCreating(true);
    try {
      await api.createSupplier(token, {
        name,
        phone: phone || undefined,
        address: address || undefined,
      });
      setSuccessMessage(`"${name}" ajoute aux fournisseurs.`);
      setName('');
      setPhone('');
      setAddress('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  function startEdit(supplier) {
    setEditingId(supplier.id);
    setEditValues({
      name: supplier.name,
      phone: supplier.phone || '',
      address: supplier.address || '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditValues({});
  }

  async function saveEdit(id) {
    setError('');
    try {
      await api.updateSupplier(token, id, {
        name: editValues.name,
        phone: editValues.phone || undefined,
        address: editValues.address || undefined,
      });
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(supplier) {
    const confirmed = window.confirm(
      `Retirer "${supplier.name}" de la liste des fournisseurs ?`,
    );
    if (!confirmed) return;
    try {
      await api.deleteSupplier(token, supplier.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Fournisseurs</h1>

      <div className="panel">
        <h2 className="panel-title">Ajouter un fournisseur</h2>
        <form onSubmit={handleCreate} className="inline-form">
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
            <label>Telephone (optionnel)</label>
            <input
              className="field-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07 XX XX XX XX"
            />
          </div>
          <div className="form-field">
            <label>Adresse (optionnel)</label>
            <input
              className="field-input"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              style={{ width: '200px' }}
            />
          </div>
          <button type="submit" disabled={creating} className="btn-primary">
            {creating ? 'Ajout...' : 'Ajouter'}
          </button>
        </form>
        {error && <p className="error-text" style={{ marginTop: '0.8rem' }}>{error}</p>}
        {successMessage && (
          <p className="sale-success" style={{ marginTop: '0.8rem' }}>{successMessage}</p>
        )}
      </div>

      <div className="panel">
        <h2 className="panel-title">Liste des fournisseurs</h2>
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : suppliers.length === 0 ? (
          <p className="empty-state">Aucun fournisseur pour le moment.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Telephone</th>
                <th>Adresse</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => {
                const isEditing = editingId === s.id;
                return (
                  <tr key={s.id} className={isEditing ? '' : 'hoverable-row'}>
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
                            value={editValues.phone}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, phone: e.target.value }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="edit-row-input"
                            value={editValues.address}
                            onChange={(e) =>
                              setEditValues((v) => ({ ...v, address: e.target.value }))
                            }
                          />
                        </td>
                        <td>
                          <div className="row-actions" style={{ opacity: 1 }}>
                            <button className="icon-btn" onClick={() => saveEdit(s.id)} title="Enregistrer">
                              <Check size={16} />
                            </button>
                            <button className="icon-btn" onClick={cancelEdit} title="Annuler">
                              <X size={16} />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{s.name}</td>
                        <td>{s.phone || '--'}</td>
                        <td>{s.address || '--'}</td>
                        <td>
                          <div className="row-actions">
                            <button className="icon-btn" onClick={() => startEdit(s)} title="Modifier">
                              <Pencil size={15} />
                            </button>
                            <button
                              className="icon-btn icon-btn--danger"
                              onClick={() => handleDelete(s)}
                              title="Retirer"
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
        )}
      </div>
    </div>
  );
}

export default Suppliers;