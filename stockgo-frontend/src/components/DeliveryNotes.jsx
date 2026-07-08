import { useEffect, useState } from 'react';
import { Truck, Trash2, Plus, Pencil } from 'lucide-react';
import { api } from '../api.js';
import { BonPrintLayout } from './ReceptionNotes.jsx';
import './OwnerScreens.css';
import './Bons.css';

const BON_COLOR = '#9333ea';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR');
}

function DeliveryNotes({ token, businessName, address, phone, ifu, logoUrl }) {
  const [view, setView] = useState('list');
  const [notes, setNotes] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedNote, setSelectedNote] = useState(null);
  const [editingNote, setEditingNote] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [notesData, productsData] = await Promise.all([
        api.getDeliveryNotes(token),
        api.getProducts(token),
      ]);
      setNotes(notesData);
      setProducts(productsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function openNote(id) {
    setError('');
    try {
      const note = await api.getDeliveryNote(token, id);
      setSelectedNote(note);
      setView('print');
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditNote(e, note) {
    e.stopPropagation();
    setEditingNote(note);
    setView('new');
  }

  async function handleDeleteNote(e, note) {
    e.stopPropagation();
    const confirmed = window.confirm(`Supprimer le bon ${note.number} ? Le stock livre par ce bon sera restitue.`);
    if (!confirmed) return;
    setError('');
    try {
      await api.deleteDeliveryNote(token, note.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const shopInfo = { businessName, address, phone, ifu, logoUrl };

  if (view === 'new') {
    return (
      <NewDeliveryNoteForm
        token={token}
        products={products}
        existingNote={editingNote}
        onCancel={() => {
          setEditingNote(null);
          setView('list');
        }}
        onSaved={async (note) => {
          setEditingNote(null);
          setSelectedNote(note);
          setView('print');
          await load();
        }}
      />
    );
  }

  if (view === 'print' && selectedNote) {
    return (
      <BonPrintLayout
        color={BON_COLOR}
        badgeLabel="BON DE LIVRAISON"
        icon={Truck}
        shopInfo={shopInfo}
        number={selectedNote.number}
        date={formatDate(selectedNote.deliveryDate)}
        onBack={() => setView('list')}
        infoRows={[
          { label: 'Client', value: selectedNote.buyerName },
          { label: 'Adresse', value: selectedNote.buyerAddress },
        ]}
        infoRowsRight={[
          { label: 'Telephone', value: selectedNote.buyerPhone },
          { label: 'Ref. Commande', value: selectedNote.orderReference },
        ]}
        columns={['Designation', 'Unite', 'Qte livree', 'Prix Unit. (FCFA)', 'Montant (FCFA)']}
        rows={selectedNote.lines.map((l) => [
          l.productName,
          l.unit || '-',
          l.quantityDelivered,
          l.unitPrice,
          l.amount,
        ])}
        total={selectedNote.totalAmount}
        totalInWords={selectedNote.totalAmountInWords}
        signatures={['Livre par', 'Recu par le client']}
      />
    );
  }

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <h1 className="screen-title" style={{ marginBottom: 0 }}>Bons de livraison</h1>
        <button onClick={() => setView('new')} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
          <Plus size={16} style={{ verticalAlign: '-3px', marginRight: '4px' }} />
          Nouvelle livraison
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="panel">
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : notes.length === 0 ? (
          <p className="empty-state">Aucun bon de livraison pour le moment.</p>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="bon-list-item" style={{ '--bon-color': BON_COLOR }} onClick={() => openNote(note.id)}>
              <span className="bon-list-item__number" style={{ color: BON_COLOR }}>{note.number}</span>
              <span className="bon-list-item__meta">
                {formatDate(note.deliveryDate)} — {note.buyerName}
              </span>
              <span className="bon-list-item__amount">{note.totalAmount} FCFA</span>
              <div className="row-actions" style={{ marginLeft: '1rem' }}>
                <button className="icon-btn" onClick={(e) => startEditNote(e, note)} title="Modifier">
                  <Pencil size={15} />
                </button>
                <button className="icon-btn icon-btn--danger" onClick={(e) => handleDeleteNote(e, note)} title="Supprimer">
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

function NewDeliveryNoteForm({ token, products, existingNote, onCancel, onSaved }) {
  const isEditing = Boolean(existingNote);
  const [deliveryDate, setDeliveryDate] = useState(existingNote?.deliveryDate?.slice(0, 10) || todayISO());
  const [buyerName, setBuyerName] = useState(existingNote?.buyerName || '');
  const [buyerAddress, setBuyerAddress] = useState(existingNote?.buyerAddress || '');
  const [buyerPhone, setBuyerPhone] = useState(existingNote?.buyerPhone || '');
  const [orderReference, setOrderReference] = useState(existingNote?.orderReference || '');
  const [lines, setLines] = useState(
    existingNote?.lines?.length
      ? existingNote.lines.map((l) => ({
          productId: l.productId,
          quantityDelivered: String(l.quantityDelivered),
          unitPrice: String(l.unitPrice),
        }))
      : [{ productId: '', quantityDelivered: '', unitPrice: '' }],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function updateLine(index, field, value) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, [field]: value } : l)));
  }

  function addLine() {
    setLines((prev) => [...prev, { productId: '', quantityDelivered: '', unitPrice: '' }]);
  }

  function removeLine(index) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  const total = lines.reduce(
    (sum, l) => sum + (Number(l.quantityDelivered) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  async function handleSubmit() {
    setError('');
    if (!buyerName.trim()) {
      setError('Le nom du client est obligatoire.');
      return;
    }
    const validLines = lines.filter((l) => l.productId && l.quantityDelivered && l.unitPrice);
    if (validLines.length === 0) {
      setError('Ajoute au moins une ligne complete (produit, quantite, prix).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        deliveryDate,
        buyerName,
        buyerAddress: buyerAddress || undefined,
        buyerPhone: buyerPhone || undefined,
        orderReference: orderReference || undefined,
        lines: validLines.map((l) => ({
          productId: l.productId,
          quantityDelivered: Number(l.quantityDelivered),
          unitPrice: Number(l.unitPrice),
        })),
      };
      const note = isEditing
        ? await api.updateDeliveryNote(token, existingNote.id, payload)
        : await api.createDeliveryNote(token, payload);
      onSaved(note);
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
          {isEditing ? `Modifier ${existingNote.number}` : 'Nouvelle livraison'}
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
        <h2 className="panel-title">Informations client</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem', marginBottom: '0.9rem' }}>
          <div className="form-field">
            <label>Date de livraison</label>
            <input type="date" className="field-input" value={deliveryDate} max={todayISO()} onChange={(e) => setDeliveryDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Nom du client</label>
            <input className="field-input" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="ex: Supermarche Bien-Etre" required />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.9rem' }}>
          <div className="form-field">
            <label>Adresse (optionnel)</label>
            <input className="field-input" value={buyerAddress} onChange={(e) => setBuyerAddress(e.target.value)} placeholder="ex: Marcory, Abidjan" />
          </div>
          <div className="form-field">
            <label>Telephone (optionnel)</label>
            <input className="field-input" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} />
          </div>
          <div className="form-field">
            <label>Reference commande (optionnel)</label>
            <input className="field-input" value={orderReference} onChange={(e) => setOrderReference(e.target.value)} placeholder="ex: CMD002" />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2 className="panel-title">Articles livres</h2>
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
              <label>Qte livree</label>
              <input type="number" min="1" className="field-input" value={line.quantityDelivered} onChange={(e) => updateLine(i, 'quantityDelivered', e.target.value)} />
            </div>
            <div className="form-field" style={{ flex: 1 }}>
              <label>Prix unitaire</label>
              <input type="number" min="0" className="field-input" value={line.unitPrice} onChange={(e) => updateLine(i, 'unitPrice', e.target.value)} />
            </div>
            <button onClick={() => removeLine(i)} className="icon-btn icon-btn--danger" style={{ marginBottom: '0.4rem' }}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button onClick={addLine} className="btn-small">
          <Plus size={14} style={{ verticalAlign: '-2px' }} /> Ajouter une ligne
        </button>

        <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'flex-end', gap: '1rem', fontWeight: 700 }}>
          <span>Total</span>
          <span>{total} FCFA</span>
        </div>
      </div>
    </div>
  );
}

export default DeliveryNotes;