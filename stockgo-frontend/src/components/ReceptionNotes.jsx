import { useEffect, useState } from 'react';
import { PackageCheck, Printer, Trash2, Plus, Pencil } from 'lucide-react';
import { api } from '../api.js';
import './OwnerScreens.css';
import './Bons.css';

const BON_COLOR = '#2563eb';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR');
}

function ReceptionNotes({ token, businessName, address, phone, ifu, logoUrl }) {
  const [view, setView] = useState('list');
  const [notes, setNotes] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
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
      const [notesData, suppliersData, productsData] = await Promise.all([
        api.getReceptionNotes(token),
        api.getSuppliers(token),
        api.getProducts(token),
      ]);
      setNotes(notesData);
      setSuppliers(suppliersData);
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
      const note = await api.getReceptionNote(token, id);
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
    const confirmed = window.confirm(`Supprimer le bon ${note.number} ? Cette action est irreversible.`);
    if (!confirmed) return;
    setError('');
    try {
      await api.deleteReceptionNote(token, note.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const shopInfo = { businessName, address, phone, ifu, logoUrl };

  if (view === 'new') {
    return (
      <NewReceptionForm
        token={token}
        suppliers={suppliers}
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
        badgeLabel="BON DE RECEPTION"
        icon={PackageCheck}
        shopInfo={shopInfo}
        number={selectedNote.number}
        date={formatDate(selectedNote.receptionDate)}
        onBack={() => setView('list')}
        infoRows={[
          { label: 'Fournisseur', value: selectedNote.supplierName },
          { label: 'Adresse', value: selectedNote.supplierAddress },
          { label: 'Telephone', value: selectedNote.supplierPhone },
          { label: 'Ref. Commande', value: selectedNote.orderReference },
        ]}
        columns={['Designation', 'Unite', 'Qte recue', 'Prix Unit. (FCFA)', 'Montant (FCFA)']}
        rows={selectedNote.lines.map((l) => [
          l.productName,
          l.unit || '-',
          l.quantityReceived,
          l.unitPrice,
          l.amount,
        ])}
        total={selectedNote.totalAmount}
        totalInWords={selectedNote.totalAmountInWords}
        signatures={['Receptionne par', 'Fournisseur']}
      />
    );
  }

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
        <h1 className="screen-title" style={{ marginBottom: 0 }}>Bons de reception</h1>
        <button onClick={() => setView('new')} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
          <Plus size={16} style={{ verticalAlign: '-3px', marginRight: '4px' }} />
          Nouvelle reception
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="panel">
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : notes.length === 0 ? (
          <p className="empty-state">Aucun bon de reception pour le moment.</p>
        ) : (
          notes.map((note) => (
            <div key={note.id} className="bon-list-item" style={{ '--bon-color': BON_COLOR }} onClick={() => openNote(note.id)}>
              <span className="bon-list-item__number" style={{ color: BON_COLOR }}>{note.number}</span>
              <span className="bon-list-item__meta">
                {formatDate(note.receptionDate)} — {note.supplierName || 'Fournisseur non precise'}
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

function NewReceptionForm({ token, suppliers, products, existingNote, onCancel, onSaved }) {
  const isEditing = Boolean(existingNote);
  const [receptionDate, setReceptionDate] = useState(existingNote?.receptionDate?.slice(0, 10) || todayISO());
  const [supplierId, setSupplierId] = useState(existingNote?.supplierId || '');
  const [orderReference, setOrderReference] = useState(existingNote?.orderReference || '');
  const [lines, setLines] = useState(
    existingNote?.lines?.length
      ? existingNote.lines.map((l) => ({
          productId: l.productId,
          quantityReceived: String(l.quantityReceived),
          unitPrice: String(l.unitPrice),
        }))
      : [{ productId: '', quantityReceived: '', unitPrice: '' }],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function updateLine(index, field, value) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, [field]: value } : l)));
  }

  function addLine() {
    setLines((prev) => [...prev, { productId: '', quantityReceived: '', unitPrice: '' }]);
  }

  function removeLine(index) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  const total = lines.reduce(
    (sum, l) => sum + (Number(l.quantityReceived) || 0) * (Number(l.unitPrice) || 0),
    0,
  );

  async function handleSubmit() {
    setError('');
    const validLines = lines.filter((l) => l.productId && l.quantityReceived && l.unitPrice);
    if (validLines.length === 0) {
      setError('Ajoute au moins une ligne complete (produit, quantite, prix).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        receptionDate,
        supplierId: supplierId || undefined,
        orderReference: orderReference || undefined,
        lines: validLines.map((l) => ({
          productId: l.productId,
          quantityReceived: Number(l.quantityReceived),
          unitPrice: Number(l.unitPrice),
        })),
      };
      const note = isEditing
        ? await api.updateReceptionNote(token, existingNote.id, payload)
        : await api.createReceptionNote(token, payload);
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
          {isEditing ? `Modifier ${existingNote.number}` : 'Nouvelle reception'}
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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.9rem' }}>
          <div className="form-field">
            <label>Date de reception</label>
            <input type="date" className="field-input" value={receptionDate} max={todayISO()} onChange={(e) => setReceptionDate(e.target.value)} />
          </div>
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
            <label>Reference commande (optionnel)</label>
            <input className="field-input" value={orderReference} onChange={(e) => setOrderReference(e.target.value)} placeholder="ex: CMD001" />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2 className="panel-title">Articles recus</h2>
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
              <label>Qte recue</label>
              <input type="number" min="0" className="field-input" value={line.quantityReceived} onChange={(e) => updateLine(i, 'quantityReceived', e.target.value)} />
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

export function BonPrintLayout({
  color,
  badgeLabel,
  icon: Icon,
  shopInfo,
  number,
  date,
  onBack,
  infoRows,
  infoRowsRight,
  columns,
  rows,
  total,
  totalInWords,
  signatures,
}) {
  function handlePrint() {
    window.print();
  }

  return (
    <div className="screen">
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <button onClick={onBack} className="btn-small">Retour a la liste</button>
        <button onClick={handlePrint} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.2rem' }}>
          <Printer size={16} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          Imprimer
        </button>
      </div>

      <div className="bon-print-area">
        <div className="bon-print-wrapper" style={{ '--bon-color': color }}>
          <span className="bon-badge">{badgeLabel}</span>

          <div className="bon-card">
            <div className="bon-card__top">
              <div className="bon-card__shop">
                <div className="bon-card__shop-icon">
                  {shopInfo.logoUrl ? (
                    <img src={shopInfo.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 'var(--radius-sm)' }} />
                  ) : (
                    <Icon size={20} />
                  )}
                </div>
                <div>
                  <p className="bon-card__shop-name">{shopInfo.businessName || 'Ma boutique'}</p>
                  {shopInfo.address && <p className="bon-card__shop-meta">{shopInfo.address}</p>}
                  {shopInfo.phone && <p className="bon-card__shop-meta">Tel : {shopInfo.phone}</p>}
                  {shopInfo.ifu && <p className="bon-card__shop-meta">NCC : {shopInfo.ifu}</p>}
                </div>
              </div>
              <div className="bon-card__number-box">
                <p className="bon-number">N° : {number}</p>
                <p>Date : {date}</p>
              </div>
            </div>

            <div className="bon-info-grid">
              {infoRows.filter((r) => r.value).map((r) => (
                <div key={r.label} className="bon-info-grid__row">
                  <span className="bon-info-grid__label">{r.label} :</span>
                  <span className="bon-info-grid__value">{r.value}</span>
                </div>
              ))}
              {infoRowsRight && infoRowsRight.filter((r) => r.value).map((r) => (
                <div key={r.label} className="bon-info-grid__row">
                  <span className="bon-info-grid__label">{r.label} :</span>
                  <span className="bon-info-grid__value">{r.value}</span>
                </div>
              ))}
            </div>

            <table className="bon-table">
              <thead>
                <tr>
                  <th>N°</th>
                  {columns.map((c) => <th key={c}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    {row.map((cell, j) => <td key={j}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
              {total !== undefined && (
                <tfoot>
                  <tr>
                    <td colSpan={columns.length}>TOTAL</td>
                    <td>{total} FCFA</td>
                  </tr>
                </tfoot>
              )}
            </table>

            {totalInWords && (
              <p className="bon-amount-words">Arrete le present bon a la somme de : {totalInWords}</p>
            )}

            <div className="bon-signatures">
              {signatures.map((label) => (
                <div key={label} className="bon-signature">
                  <p className="bon-signature__label">{label}</p>
                  <p className="bon-signature__line">Nom / Signature</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReceptionNotes;