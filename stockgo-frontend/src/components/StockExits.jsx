import { useEffect, useState } from 'react';
import { PackageMinus, Trash2, Plus, Pencil } from 'lucide-react';
import { api } from '../api.js';
import { BonPrintLayout } from './ReceptionNotes.jsx';
import './OwnerScreens.css';
import './Bons.css';

const BON_COLOR = '#ea580c';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR');
}

function StockExits({ token, businessName, address, phone, ifu, logoUrl }) {
  const [view, setView] = useState('list');
  const [exits, setExits] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedExit, setSelectedExit] = useState(null);
  const [editingExit, setEditingExit] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [exitsData, productsData] = await Promise.all([
        api.getStockExits(token),
        api.getProducts(token),
      ]);
      setExits(exitsData);
      setProducts(productsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function openExit(id) {
    setError('');
    try {
      const exit = await api.getStockExit(token, id);
      setSelectedExit(exit);
      setView('print');
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditExit(e, exit) {
    e.stopPropagation();
    setEditingExit(exit);
    setView('new');
  }

  async function handleDeleteExit(e, exit) {
    e.stopPropagation();
    const confirmed = window.confirm(`Supprimer le bon ${exit.number} ? Le stock retire par ce bon sera restitue.`);
    if (!confirmed) return;
    setError('');
    try {
      await api.deleteStockExit(token, exit.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const shopInfo = { businessName, address, phone, ifu, logoUrl };

  if (view === 'new') {
    return (
      <NewStockExitForm
        token={token}
        products={products}
        existingExit={editingExit}
        onCancel={() => {
          setEditingExit(null);
          setView('list');
        }}
        onSaved={async (exit) => {
          setEditingExit(null);
          setSelectedExit(exit);
          setView('print');
          await load();
        }}
      />
    );
  }

  if (view === 'print' && selectedExit) {
    return (
      <BonPrintLayout
        color={BON_COLOR}
        badgeLabel="BON DE SORTIE"
        icon={PackageMinus}
        shopInfo={shopInfo}
        number={selectedExit.number}
        date={formatDate(selectedExit.exitDate)}
        onBack={() => setView('list')}
        infoRows={[
          { label: 'Destination', value: selectedExit.destination },
          { label: 'Demandeur', value: selectedExit.requesterName },
        ]}
        infoRowsRight={[
          { label: 'Motif', value: selectedExit.motif },
          { label: 'Entrepot / Magasin', value: selectedExit.warehouseName },
        ]}
        columns={['Designation', 'Unite', 'Qte sortie', 'Observation']}
        rows={selectedExit.lines.map((l) => [
          l.productName,
          l.unit || '-',
          l.quantity,
          l.observation || '-',
        ])}
        signatures={['Prepare par', 'Approuve par']}
      />
    );
  }

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <h1 className="screen-title" style={{ marginBottom: 0 }}>Bons de sortie</h1>
        <button onClick={() => setView('new')} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
          <Plus size={16} style={{ verticalAlign: '-3px', marginRight: '4px' }} />
          Nouvelle sortie
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="panel">
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : exits.length === 0 ? (
          <p className="empty-state">Aucun bon de sortie pour le moment.</p>
        ) : (
          exits.map((exit) => (
            <div key={exit.id} className="bon-list-item" style={{ '--bon-color': BON_COLOR }} onClick={() => openExit(exit.id)}>
              <span className="bon-list-item__number" style={{ color: BON_COLOR }}>{exit.number}</span>
              <span className="bon-list-item__meta">
                {formatDate(exit.exitDate)} — {exit.motif}
              </span>
              <span className="bon-list-item__amount">
                {exit.lines.reduce((s, l) => s + l.quantity, 0)} article(s)
              </span>
              <div className="row-actions" style={{ marginLeft: '1rem' }}>
                <button className="icon-btn" onClick={(e) => startEditExit(e, exit)} title="Modifier">
                  <Pencil size={15} />
                </button>
                <button className="icon-btn icon-btn--danger" onClick={(e) => handleDeleteExit(e, exit)} title="Supprimer">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function NewStockExitForm({ token, products, existingExit, onCancel, onSaved }) {
  const isEditing = Boolean(existingExit);
  const [exitDate, setExitDate] = useState(existingExit?.exitDate?.slice(0, 10) || todayISO());
  const [motif, setMotif] = useState(existingExit?.motif || '');
  const [destination, setDestination] = useState(existingExit?.destination || '');
  const [requesterName, setRequesterName] = useState(existingExit?.requesterName || '');
  const [warehouseName, setWarehouseName] = useState(existingExit?.warehouseName || '');
  const [lines, setLines] = useState(
    existingExit?.lines?.length
      ? existingExit.lines.map((l) => ({
          productId: l.productId,
          quantity: String(l.quantity),
          observation: l.observation || '',
        }))
      : [{ productId: '', quantity: '', observation: '' }],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function updateLine(index, field, value) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, [field]: value } : l)));
  }

  function addLine() {
    setLines((prev) => [...prev, { productId: '', quantity: '', observation: '' }]);
  }

  function removeLine(index) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    setError('');
    if (!motif.trim()) {
      setError('Le motif est obligatoire.');
      return;
    }
    const validLines = lines.filter((l) => l.productId && l.quantity);
    if (validLines.length === 0) {
      setError('Ajoute au moins une ligne complete (produit, quantite).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        exitDate,
        motif,
        destination: destination || undefined,
        requesterName: requesterName || undefined,
        warehouseName: warehouseName || undefined,
        lines: validLines.map((l) => ({
          productId: l.productId,
          quantity: Number(l.quantity),
          observation: l.observation || undefined,
        })),
      };
      const exit = isEditing
        ? await api.updateStockExit(token, existingExit.id, payload)
        : await api.createStockExit(token, payload);
      onSaved(exit);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <h1 className="screen-title" style={{ marginBottom: 0 }}>
          {isEditing ? `Modifier ${existingExit.number}` : 'Nouvelle sortie de stock'}
        </h1>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button onClick={onCancel} className="btn-small">Annuler</button>
          <button onClick={handleSubmit} disabled={saving} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>

      {error && <p className="error-text" style={{ marginBottom: '1rem' }}>{error}</p>}

      <div className="panel">
        <h2 className="panel-title">Informations generales</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem', marginBottom: '0.9rem' }}>
          <div className="form-field">
            <label>Date de sortie</label>
            <input type="date" className="field-input" value={exitDate} max={todayISO()} onChange={(e) => setExitDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Motif (obligatoire, texte libre)</label>
            <input className="field-input" value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="ex: Marchandise abimee, donnee en echantillon..." required />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.9rem' }}>
          <div className="form-field">
            <label>Destination (optionnel)</label>
            <input className="field-input" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="ex: Vente au comptoir" />
          </div>
          <div className="form-field">
            <label>Demandeur (optionnel)</label>
            <input className="field-input" value={requesterName} onChange={(e) => setRequesterName(e.target.value)} placeholder="ex: Marie Konan" />
          </div>
          <div className="form-field">
            <label>Entrepot / Magasin (optionnel)</label>
            <input className="field-input" value={warehouseName} onChange={(e) => setWarehouseName(e.target.value)} placeholder="ex: Magasin Principal" />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2 className="panel-title">Articles sortis</h2>
        {lines.map((line, i) => (
          <div key={i} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end', marginBottom: '0.8rem' }}>
            <div className="form-field" style={{ flex: 2 }}>
              <label>Produit</label>
              <select className="field-input" value={line.productId} onChange={(e) => updateLine(i, 'productId', e.target.value)}>
                <option value="">-- Choisir --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} (stock: {p.stockQuantity})</option>
                ))}
              </select>
            </div>
            <div className="form-field" style={{ flex: 1 }}>
              <label>Quantite</label>
              <input type="number" min="1" className="field-input" value={line.quantity} onChange={(e) => updateLine(i, 'quantity', e.target.value)} />
            </div>
            <div className="form-field" style={{ flex: 2 }}>
              <label>Observation (optionnel)</label>
              <input className="field-input" value={line.observation} onChange={(e) => updateLine(i, 'observation', e.target.value)} />
            </div>
            <button onClick={() => removeLine(i)} className="icon-btn icon-btn--danger" style={{ marginBottom: '0.4rem' }}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button onClick={addLine} className="btn-small">
          <Plus size={14} style={{ verticalAlign: '-2px' }} /> Ajouter une ligne
        </button>
      </div>
    </div>
  );
}

export default StockExits;