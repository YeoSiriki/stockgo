import { useEffect, useState } from 'react';
import { PackagePlus, Trash2, Plus, Pencil } from 'lucide-react';
import { api } from '../api.js';
import { BonPrintLayout } from './ReceptionNotes.jsx';
import './OwnerScreens.css';
import './Bons.css';

const BON_COLOR = '#16a34a';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR');
}

function StockEntries({ token, businessName, address, phone, ifu, logoUrl }) {
  const [view, setView] = useState('list');
  const [entries, setEntries] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [receptionNotes, setReceptionNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [entriesData, suppliersData, productsData, receptionsData] = await Promise.all([
        api.getStockEntries(token),
        api.getSuppliers(token),
        api.getProducts(token),
        api.getReceptionNotes(token),
      ]);
      setEntries(entriesData);
      setSuppliers(suppliersData);
      setProducts(productsData);
      setReceptionNotes(receptionsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function openEntry(id) {
    setError('');
    try {
      const entry = await api.getStockEntry(token, id);
      setSelectedEntry(entry);
      setView('print');
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditEntry(e, entry) {
    e.stopPropagation();
    setEditingEntry(entry);
    setView('new');
  }

  async function handleDeleteEntry(e, entry) {
    e.stopPropagation();
    const confirmed = window.confirm(`Supprimer le bon ${entry.number} ? Le stock ajoute par ce bon sera retire.`);
    if (!confirmed) return;
    setError('');
    try {
      await api.deleteStockEntry(token, entry.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const shopInfo = { businessName, address, phone, ifu, logoUrl };

  if (view === 'new') {
    return (
      <NewStockEntryForm
        token={token}
        suppliers={suppliers}
        products={products}
        receptionNotes={receptionNotes}
        existingEntry={editingEntry}
        onCancel={() => {
          setEditingEntry(null);
          setView('list');
        }}
        onSaved={async (entry) => {
          setEditingEntry(null);
          setSelectedEntry(entry);
          setView('print');
          await load();
        }}
      />
    );
  }

  if (view === 'print' && selectedEntry) {
    return (
      <BonPrintLayout
        color={BON_COLOR}
        badgeLabel="BON D'ENTREE EN STOCK"
        icon={PackagePlus}
        shopInfo={shopInfo}
        number={selectedEntry.number}
        date={formatDate(selectedEntry.entryDate)}
        onBack={() => setView('list')}
        infoRows={[
          {
            label: 'Origine',
            value: selectedEntry.receptionNoteNumber
              ? `Bon de Reception N° ${selectedEntry.receptionNoteNumber}`
              : null,
          },
          { label: 'Fournisseur', value: selectedEntry.supplierName },
        ]}
        infoRowsRight={[
          { label: 'Entrepot / Magasin', value: selectedEntry.warehouseName },
          { label: 'Responsable', value: selectedEntry.responsibleName },
        ]}
        columns={['Designation', 'Unite', 'Qte entree', 'Observation']}
        rows={selectedEntry.lines.map((l) => [
          l.productName,
          l.unit || '-',
          l.quantity,
          l.observation || '-',
        ])}
        signatures={['Enregistre par', 'Responsable stock']}
      />
    );
  }

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <h1 className="screen-title" style={{ marginBottom: 0 }}>Bons d'entree en stock</h1>
        <button onClick={() => setView('new')} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
          <Plus size={16} style={{ verticalAlign: '-3px', marginRight: '4px' }} />
          Nouvelle entree
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="panel">
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : entries.length === 0 ? (
          <p className="empty-state">Aucun bon d'entree pour le moment.</p>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="bon-list-item" style={{ '--bon-color': BON_COLOR }} onClick={() => openEntry(entry.id)}>
              <span className="bon-list-item__number" style={{ color: BON_COLOR }}>{entry.number}</span>
              <span className="bon-list-item__meta">
                {formatDate(entry.entryDate)} — {entry.supplierName || entry.warehouseName || 'Sans precision'}
              </span>
              <span className="bon-list-item__amount">
                {entry.lines.reduce((s, l) => s + l.quantity, 0)} article(s)
              </span>
              <div className="row-actions" style={{ marginLeft: '1rem' }}>
                <button className="icon-btn" onClick={(e) => startEditEntry(e, entry)} title="Modifier">
                  <Pencil size={15} />
                </button>
                <button className="icon-btn icon-btn--danger" onClick={(e) => handleDeleteEntry(e, entry)} title="Supprimer">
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

function NewStockEntryForm({ token, suppliers, products, receptionNotes, existingEntry, onCancel, onSaved }) {
  const isEditing = Boolean(existingEntry);
  const [entryDate, setEntryDate] = useState(existingEntry?.entryDate?.slice(0, 10) || todayISO());
  const [receptionNoteId, setReceptionNoteId] = useState(existingEntry?.receptionNoteId || '');
  const [supplierId, setSupplierId] = useState(existingEntry?.supplierId || '');
  const [warehouseName, setWarehouseName] = useState(existingEntry?.warehouseName || '');
  const [responsibleName, setResponsibleName] = useState(existingEntry?.responsibleName || '');
  const [lines, setLines] = useState(
    existingEntry?.lines?.length
      ? existingEntry.lines.map((l) => ({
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
    const validLines = lines.filter((l) => l.productId && l.quantity);
    if (validLines.length === 0) {
      setError('Ajoute au moins une ligne complete (produit, quantite).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        entryDate,
        receptionNoteId: receptionNoteId || undefined,
        supplierId: supplierId || undefined,
        warehouseName: warehouseName || undefined,
        responsibleName: responsibleName || undefined,
        lines: validLines.map((l) => ({
          productId: l.productId,
          quantity: Number(l.quantity),
          observation: l.observation || undefined,
        })),
      };
      const entry = isEditing
        ? await api.updateStockEntry(token, existingEntry.id, payload)
        : await api.createStockEntry(token, payload);
      onSaved(entry);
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
          {isEditing ? `Modifier ${existingEntry.number}` : 'Nouvelle entree en stock'}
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
            <label>Date d'entree</label>
            <input type="date" className="field-input" value={entryDate} max={todayISO()} onChange={(e) => setEntryDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Bon de reception d'origine (optionnel)</label>
            <select className="field-input" value={receptionNoteId} onChange={(e) => setReceptionNoteId(e.target.value)}>
              <option value="">Aucun</option>
              {receptionNotes.map((r) => (
                <option key={r.id} value={r.id}>{r.number} — {r.supplierName || 'Sans fournisseur'}</option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.9rem' }}>
          <div className="form-field">
            <label>Fournisseur (optionnel)</label>
            <select className="field-input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Aucun</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Entrepot / Magasin (optionnel)</label>
            <input className="field-input" value={warehouseName} onChange={(e) => setWarehouseName(e.target.value)} placeholder="ex: Entrepot Principal" />
          </div>
          <div className="form-field">
            <label>Responsable (optionnel)</label>
            <input className="field-input" value={responsibleName} onChange={(e) => setResponsibleName(e.target.value)} placeholder="ex: Jean Dupont" />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2 className="panel-title">Articles entres</h2>
        {lines.map((line, i) => (
          <div key={i} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end', marginBottom: '0.8rem' }}>
            <div className="form-field" style={{ flex: 2 }}>
              <label>Produit</label>
              <select className="field-input" value={line.productId} onChange={(e) => updateLine(i, 'productId', e.target.value)}>
                <option value="">-- Choisir --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="form-field" style={{ flex: 1 }}>
              <label>Quantite</label>
              <input type="number" min="1" className="field-input" value={line.quantity} onChange={(e) => updateLine(i, 'quantity', e.target.value)} />
            </div>
            <div className="form-field" style={{ flex: 2 }}>
              <label>Observation (optionnel)</label>
              <input className="field-input" value={line.observation} onChange={(e) => updateLine(i, 'observation', e.target.value)} placeholder="ex: Entree conforme" />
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

export default StockEntries;