import { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Paperclip, Trash2, UploadCloud, FileText, Pencil, PauseCircle, PlayCircle } from 'lucide-react';
import { api } from '../api.js';
import './OwnerScreens.css';

const CATEGORY_COLORS = ['#e8a33d', '#3d2645', '#5a8f7b', '#b85c38', '#8a8378', '#c98a28'];
const PAYMENT_METHODS = ['Especes', 'Mobile Money', 'Virement bancaire', 'Carte bancaire'];

const PERIODS = [
  { key: 'today', label: "Aujourd'hui" },
  { key: 'week', label: '7 derniers jours' },
  { key: 'month', label: 'Ce mois' },
  { key: 'year', label: 'Cette annee' },
  { key: 'all', label: 'Tout' },
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatShortDate(isoDate) {
  const d = new Date(isoDate);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

function formatLongDate(isoDate) {
  if (!isoDate) return '--';
  const d = new Date(isoDate);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function ChangeBadge({ percent, label, invert = false }) {
  if (percent === undefined || percent === null) return null;
  const isUp = percent > 0;
  const isFlat = percent === 0;
  const goodDirection = invert ? !isUp : isUp;
  const color = isFlat
    ? 'var(--color-text-muted)'
    : goodDirection
      ? 'var(--color-success)'
      : 'var(--color-danger)';
  const arrow = isFlat ? '' : isUp ? '\u2191' : '\u2193';
  return (
    <span style={{ fontSize: '0.72rem', fontWeight: 700, color, display: 'block', marginTop: '4px' }}>
      {arrow} {Math.abs(percent)}% {label}
    </span>
  );
}

function Expenses({ token }) {
  const [view, setView] = useState('list'); // 'list' | 'new' | 'recurring'

  const [todaySummary, setTodaySummary] = useState(null);
  const [monthSummary, setMonthSummary] = useState(null);
  const [budget, setBudget] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [period, setPeriod] = useState('month');
  const [timeline, setTimeline] = useState([]);
  const [periodSummary, setPeriodSummary] = useState(null);

  const [filterCategory, setFilterCategory] = useState('');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState('');
  const [list, setList] = useState({ items: [], total: 0, page: 1, pageSize: 8 });
  const [listPage, setListPage] = useState(1);

  const [showBudgetEdit, setShowBudgetEdit] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    loadPeriodData();
  }, [period]);

  useEffect(() => {
    loadList();
  }, [period, filterCategory, filterPaymentMethod, listPage]);

  async function loadInitial() {
    setLoading(true);
    setError('');
    try {
      const [today, month, budgetData, supplierList, allSummary] = await Promise.all([
        api.getExpensesSummary(token, { period: 'today' }),
        api.getExpensesSummary(token, { period: 'month' }),
        api.getExpensesBudget(token),
        api.getSuppliers(token),
        api.getExpensesSummary(token, { period: 'all' }),
      ]);
      setTodaySummary(today);
      setMonthSummary(month);
      setBudget(budgetData);
      setSuppliers(supplierList);
      setAllCategories(allSummary.byCategory.map((c) => c.category));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadPeriodData() {
    try {
      const [timelineData, summaryData] = await Promise.all([
        api.getExpensesTimeline(token, { days: period === 'month' ? 30 : period === 'week' ? 7 : period === 'year' ? 365 : 30 }),
        api.getExpensesSummary(token, { period }),
      ]);
      setTimeline(timelineData.map((d) => ({ ...d, label: formatShortDate(d.date) })));
      setPeriodSummary(summaryData);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadList() {
    try {
      const data = await api.getExpenses(token, {
        period,
        category: filterCategory || undefined,
        paymentMethod: filterPaymentMethod || undefined,
        page: listPage,
        pageSize: 8,
      });
      setList(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function refreshAll() {
    await Promise.all([loadInitial(), loadPeriodData(), loadList()]);
  }

  async function handleSaveBudget() {
    try {
      await api.setExpensesBudget(token, Number(budgetInput));
      setShowBudgetEdit(false);
      const budgetData = await api.getExpensesBudget(token);
      setBudget(budgetData);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm('Supprimer cette depense ?');
    if (!confirmed) return;
    try {
      await api.deleteExpense(token, id);
      await refreshAll();
    } catch (err) {
      setError(err.message);
    }
  }

  if (view === 'new') {
    return (
      <NewExpensePage
        token={token}
        suppliers={suppliers}
        allCategories={allCategories}
        onCancel={() => setView('list')}
        onCreated={async () => {
          setView('list');
          await refreshAll();
        }}
      />
    );
  }

  if (view === 'recurring') {
    return (
      <RecurringAndBudgetsPage
        token={token}
        suppliers={suppliers}
        allCategories={allCategories}
        onBack={async () => {
          setView('list');
          await refreshAll();
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="screen">
        <h1 className="screen-title">Depenses</h1>
        <p className="empty-state">Chargement...</p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(list.total / list.pageSize));

  return (
    <div className="screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 className="screen-title" style={{ marginBottom: '0.2rem' }}>Depenses</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Suivez et gerez toutes les depenses de votre boutique.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button onClick={() => setView('recurring')} className="btn-small">
            Recurrentes &amp; budgets par categorie
          </button>
          <button onClick={() => setView('new')} className="btn-primary">
            + Nouvelle depense
          </button>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="stat-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-card__label">Depenses aujourd'hui</div>
          <div className="stat-card__value">{todaySummary?.totalAmount ?? 0} FCFA</div>
          <ChangeBadge percent={todaySummary?.amountChangePercent} label="vs hier" invert />
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Depenses ce mois</div>
          <div className="stat-card__value">{monthSummary?.totalAmount ?? 0} FCFA</div>
          <ChangeBadge percent={monthSummary?.amountChangePercent} label="vs mois dernier" invert />
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Nombre de depenses</div>
          <div className="stat-card__value">{monthSummary?.expenseCount ?? 0}</div>
          <ChangeBadge percent={monthSummary?.countChangePercent} label="vs mois dernier" invert />
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Budget restant</div>
          {budget?.monthlyBudget === null ? (
            <button
              onClick={() => setShowBudgetEdit(true)}
              style={{ fontSize: '0.85rem', color: 'var(--color-accent-dark)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              Definir un budget
            </button>
          ) : (
            <>
              <div
                className="stat-card__value"
                style={{ color: budget.remaining < 0 ? 'var(--color-danger)' : undefined }}
              >
                {budget.remaining} FCFA
              </div>
              <ChangeBadge percent={budget.remainingChangePercent} label="vs mois dernier" />
            </>
          )}
        </div>
      </div>

      <div className="period-tabs">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => {
              setPeriod(p.key);
              setListPage(1);
            }}
            className={`period-tab ${period === p.key ? 'period-tab--active' : ''}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
        <div className="panel" style={{ marginBottom: 0 }}>
          <h2 className="panel-title">Evolution des depenses</h2>
          <div style={{ width: '100%', height: 200 }}>
            <ResponsiveContainer>
              <AreaChart data={timeline} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3d2645" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3d2645" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8e0dc" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                  width={38}
                />
                <Tooltip formatter={(v) => [`${v} FCFA`, 'Depenses']} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#3d2645"
                  strokeWidth={2}
                  fill="url(#expenseFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 0 }}>
          <h2 className="panel-title">Par categorie</h2>
          {!periodSummary || periodSummary.byCategory.length === 0 ? (
            <p className="empty-state">Aucune donnee.</p>
          ) : (
            <>
              <div style={{ width: '100%', height: 120 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={periodSummary.byCategory}
                      dataKey="amount"
                      nameKey="category"
                      innerRadius={30}
                      outerRadius={52}
                      strokeWidth={2}
                    >
                      {periodSummary.byCategory.map((_, i) => (
                        <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `${v} FCFA`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend-list">
                {periodSummary.byCategory.map((c, i) => (
                  <div key={c.category} className="legend-item">
                    <span className="legend-dot" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                    <span className="legend-item__name">{c.category}</span>
                    <span className="legend-item__pct">{c.amount} FCFA</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="panel" style={{ marginBottom: 0 }}>
          <h2 className="panel-title">Par mode de paiement</h2>
          {!periodSummary || periodSummary.byPaymentMethod.length === 0 ? (
            <p className="empty-state">Aucune donnee.</p>
          ) : (
            <>
              <div style={{ width: '100%', height: 120 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={periodSummary.byPaymentMethod}
                      dataKey="amount"
                      nameKey="method"
                      innerRadius={30}
                      outerRadius={52}
                      strokeWidth={2}
                    >
                      {periodSummary.byPaymentMethod.map((_, i) => (
                        <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `${v} FCFA`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend-list">
                {periodSummary.byPaymentMethod.map((m, i) => (
                  <div key={m.method} className="legend-item">
                    <span className="legend-dot" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                    <span className="legend-item__name">{m.method}</span>
                    <span className="legend-item__pct">{m.amount} FCFA</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
        <div className="panel" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 className="panel-title" style={{ marginBottom: 0 }}>Liste des depenses</h2>
            <div style={{ display: 'flex', gap: '6px' }}>
              <select
                value={filterCategory}
                onChange={(e) => { setFilterCategory(e.target.value); setListPage(1); }}
                className="field-input"
                style={{ fontSize: '0.8rem', padding: '0.3rem 0.5rem' }}
              >
                <option value="">Toutes categories</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={filterPaymentMethod}
                onChange={(e) => { setFilterPaymentMethod(e.target.value); setListPage(1); }}
                className="field-input"
                style={{ fontSize: '0.8rem', padding: '0.3rem 0.5rem' }}
              >
                <option value="">Tous modes</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          {list.items.length === 0 ? (
            <p className="empty-state">Aucune depense sur cette periode.</p>
          ) : (
            <>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Categorie</th>
                    <th>Fournisseur</th>
                    <th>Montant</th>
                    <th>Paiement</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {list.items.map((exp) => (
                    <tr key={exp.id} className="hoverable-row">
                      <td>{new Date(exp.expenseDate).toLocaleDateString('fr-FR')}</td>
                      <td>
                        {exp.category}
                        {exp.description && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            {exp.description}
                          </div>
                        )}
                        {exp.recurringExpenseId && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--color-accent-dark)', fontStyle: 'italic' }}>
                            Generee automatiquement
                          </div>
                        )}
                      </td>
                      <td>{exp.supplierName || '--'}</td>
                      <td style={{ fontWeight: 700 }}>{exp.amount} FCFA</td>
                      <td>
                        <span className="badge-active">{exp.paymentMethod}</span>
                      </td>
                      <td>
                        <div className="row-actions">
                          {exp.attachmentUrl && (
                            <button
                              onClick={() => window.open(exp.attachmentUrl, '_blank')}
                              className="icon-btn"
                              title="Voir le justificatif"
                            >
                              <Paperclip size={14} />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(exp.id)}
                            className="icon-btn icon-btn--danger"
                            title="Supprimer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                <span>Affichage {(list.page - 1) * list.pageSize + 1} a {Math.min(list.page * list.pageSize, list.total)} sur {list.total}</span>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    onClick={() => setListPage((p) => Math.max(1, p - 1))}
                    disabled={list.page <= 1}
                    className="btn-small"
                  >
                    Precedent
                  </button>
                  <button
                    onClick={() => setListPage((p) => Math.min(totalPages, p + 1))}
                    disabled={list.page >= totalPages}
                    className="btn-small"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div>
          <div className="panel">
            <h2 className="panel-title">Budget mensuel</h2>
            {showBudgetEdit ? (
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="number"
                  min="0"
                  className="field-input"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  placeholder="Montant en FCFA"
                />
                <button onClick={handleSaveBudget} className="btn-small">OK</button>
              </div>
            ) : budget?.monthlyBudget === null ? (
              <button onClick={() => setShowBudgetEdit(true)} className="btn-small">
                Definir un budget
              </button>
            ) : (
              <>
                <p style={{ fontSize: '1.2rem', fontWeight: 700, margin: '0 0 0.4rem' }}>
                  {budget.monthlyBudget} FCFA
                </p>
                <div style={{ height: '8px', background: 'var(--color-bg)', borderRadius: '999px', overflow: 'hidden', marginBottom: '0.5rem' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.min(100, budget.percentUsed)}%`,
                      background: budget.percentUsed > 100 ? 'var(--color-danger)' : 'var(--color-accent)',
                    }}
                  />
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
                  {budget.spent} FCFA depenses ({budget.percentUsed}%)
                </p>
                <button
                  onClick={() => { setBudgetInput(String(budget.monthlyBudget)); setShowBudgetEdit(true); }}
                  className="btn-small"
                  style={{ marginTop: '0.6rem' }}
                >
                  Modifier
                </button>
              </>
            )}
          </div>

          {budget?.monthlyBudget !== null && (budget?.remaining < 0 || Math.abs(monthSummary?.amountChangePercent ?? 0) >= 10) && (
            <div className="panel">
              <h2 className="panel-title">Alertes</h2>
              {budget.remaining < 0 && (
                <div className="critical-stock-item">
                  <span>Budget mensuel depasse</span>
                  <span className="badge-critical">{Math.abs(budget.remaining)} FCFA</span>
                </div>
              )}
              {monthSummary && monthSummary.amountChangePercent >= 10 && (
                <div className="critical-stock-item">
                  <span>Depenses en hausse</span>
                  <span className="badge-low">+{monthSummary.amountChangePercent}%</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NewExpensePage({ token, suppliers, allCategories, onCancel, onCreated }) {
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState('Especes');
  const [supplierId, setSupplierId] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({ url: reader.result, name: file.name, size: file.size });
    };
    reader.readAsDataURL(file);
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} o`;
    return `${Math.round(bytes / 1024)} KB`;
  }

  async function handleSubmit() {
    setError('');
    if (!category || !amount || !expenseDate) {
      setError('Merci de remplir au minimum la categorie, le montant et la date.');
      return;
    }
    setSaving(true);
    try {
      await api.createExpense(token, {
        category,
        amount: Number(amount),
        description: description || undefined,
        expenseDate,
        paymentMethod,
        supplierId: supplierId || undefined,
        attachmentUrl: attachment?.url || undefined,
      });
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const supplierName = suppliers.find((s) => s.id === supplierId)?.name;

  return (
    <div className="screen">
      <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.6rem' }}>
        <button onClick={onCancel} style={{ background: 'none', border: 'none', color: 'var(--color-accent-dark)', cursor: 'pointer', padding: 0, fontSize: '0.8rem' }}>
          Depenses
        </button>
        {' > '}Nouvelle depense
      </p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <h1 className="screen-title" style={{ marginBottom: '0.2rem' }}>Nouvelle depense</h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', margin: 0 }}>
            Enregistrez une nouvelle depense dans votre systeme.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button onClick={onCancel} className="btn-small">Annuler</button>
          <button onClick={handleSubmit} disabled={saving} className="btn-primary">
            {saving ? 'Enregistrement...' : 'Enregistrer la depense'}
          </button>
        </div>
      </div>

      {error && <p className="error-text" style={{ marginBottom: '1rem' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
        <div className="panel">
          <h2 className="panel-title">Informations generales</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
            <div className="form-field">
              <label>Date de la depense *</label>
              <input
                type="date"
                className="field-input"
                value={expenseDate}
                max={todayISO()}
                onChange={(e) => setExpenseDate(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Categorie *</label>
              <input
                className="field-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="ex: Achats de marchandises"
                list="expense-categories"
              />
              <datalist id="expense-categories">
                {allCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label>Fournisseur (optionnel)</label>
              <select
                className="field-input"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
              >
                <option value="">Aucun</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label>Libelle / Description *</label>
              <input
                className="field-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="ex: Achat de riz 25kg"
              />
            </div>
            <div className="form-field">
              <label>Montant *</label>
              <input
                type="number"
                min="0"
                className="field-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="form-field">
              <label>Mode de paiement *</label>
              <select
                className="field-input"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <div className="panel">
            <h2 className="panel-title">Resume de la depense</h2>
            <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ padding: '5px 0', color: 'var(--color-text-muted)' }}>Montant</td>
                  <td style={{ padding: '5px 0', textAlign: 'right', fontWeight: 700 }}>{amount || 0} FCFA</td>
                </tr>
                <tr>
                  <td style={{ padding: '5px 0', color: 'var(--color-text-muted)' }}>Categorie</td>
                  <td style={{ padding: '5px 0', textAlign: 'right' }}>{category || '--'}</td>
                </tr>
                <tr>
                  <td style={{ padding: '5px 0', color: 'var(--color-text-muted)' }}>Fournisseur</td>
                  <td style={{ padding: '5px 0', textAlign: 'right' }}>{supplierName || '--'}</td>
                </tr>
                <tr>
                  <td style={{ padding: '5px 0', color: 'var(--color-text-muted)' }}>Mode de paiement</td>
                  <td style={{ padding: '5px 0', textAlign: 'right' }}>{paymentMethod}</td>
                </tr>
                <tr>
                  <td style={{ padding: '5px 0', color: 'var(--color-text-muted)' }}>Date</td>
                  <td style={{ padding: '5px 0', textAlign: 'right' }}>{formatLongDate(expenseDate)}</td>
                </tr>
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.8rem', paddingTop: '0.8rem', borderTop: '2px solid var(--color-border)' }}>
              <span style={{ fontWeight: 700 }}>Total</span>
              <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--color-accent-dark)' }}>
                {amount || 0} FCFA
              </span>
            </div>
          </div>

          <div className="panel">
            <h2 className="panel-title">Piece jointe</h2>
            {!attachment ? (
              <label
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem',
                  border: '2px dashed var(--color-border)', borderRadius: 'var(--radius-md)',
                  padding: '1.5rem 1rem', cursor: 'pointer', textAlign: 'center',
                }}
              >
                <UploadCloud size={26} style={{ color: 'var(--color-accent)' }} />
                <span style={{ fontSize: '0.85rem', color: 'var(--color-primary)' }}>Choisir un fichier</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>PDF, JPG, PNG (max 5MB)</span>
                <input type="file" accept="image/*,application/pdf" onChange={handleFileChange} style={{ display: 'none' }} />
              </label>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.6rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}>
                <FileText size={22} style={{ color: 'var(--color-accent-dark)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {attachment.name}
                  </p>
                  <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                    {formatFileSize(attachment.size)}
                  </p>
                </div>
                <button
                  onClick={() => setAttachment(null)}
                  className="icon-btn icon-btn--danger"
                  aria-label="Retirer le fichier"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function RecurringAndBudgetsPage({ token, suppliers, allCategories, onBack }) {
  const [recurring, setRecurring] = useState([]);
  const [categoryBudgets, setCategoryBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showRecurringForm, setShowRecurringForm] = useState(false);
  const [editingRecurring, setEditingRecurring] = useState(null);

  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [r, b] = await Promise.all([
        api.getRecurringExpenses(token),
        api.getCategoryBudgets(token),
      ]);
      setRecurring(r);
      setCategoryBudgets(b);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleRecurring(id) {
    setError('');
    try {
      await api.toggleRecurringExpense(token, id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteRecurring(id) {
    const confirmed = window.confirm(
      'Arreter cette depense recurrente ? Les depenses deja generees restent dans ton historique.',
    );
    if (!confirmed) return;
    setError('');
    try {
      await api.deleteRecurringExpense(token, id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteBudget(id) {
    const confirmed = window.confirm('Retirer ce budget de categorie ?');
    if (!confirmed) return;
    setError('');
    try {
      await api.deleteCategoryBudget(token, id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="screen">
      <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.6rem' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'var(--color-accent-dark)', cursor: 'pointer', padding: 0, fontSize: '0.8rem' }}>
          Depenses
        </button>
        {' > '}Recurrentes &amp; budgets par categorie
      </p>

      <h1 className="screen-title">Depenses recurrentes &amp; budgets par categorie</h1>

      {error && <p className="error-text" style={{ marginBottom: '1rem' }}>{error}</p>}

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h2 className="panel-title" style={{ marginBottom: '0.2rem' }}>Depenses recurrentes</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
              Se generent automatiquement chaque mois, au jour indique.
            </p>
          </div>
          <button
            onClick={() => { setEditingRecurring(null); setShowRecurringForm(true); }}
            className="btn-small"
          >
            + Ajouter
          </button>
        </div>

        {showRecurringForm && (
          <RecurringExpenseForm
            token={token}
            suppliers={suppliers}
            allCategories={allCategories}
            existing={editingRecurring}
            onCancel={() => setShowRecurringForm(false)}
            onSaved={async () => {
              setShowRecurringForm(false);
              await load();
            }}
          />
        )}

        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : recurring.length === 0 ? (
          <p className="empty-state">Aucune depense recurrente configuree.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Categorie</th>
                <th>Montant</th>
                <th>Jour du mois</th>
                <th>Fournisseur</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {recurring.map((r) => (
                <tr key={r.id} className="hoverable-row">
                  <td>
                    {r.category}
                    {r.description && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{r.description}</div>
                    )}
                  </td>
                  <td style={{ fontWeight: 700 }}>{r.amount} FCFA</td>
                  <td>Le {r.dayOfMonth}</td>
                  <td>{r.supplierName || '--'}</td>
                  <td>
                    <span className={r.active ? 'badge-active' : 'badge-inactive'}>
                      {r.active ? 'Active' : 'En pause'}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        onClick={() => { setEditingRecurring(r); setShowRecurringForm(true); }}
                        className="icon-btn"
                        title="Modifier"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleToggleRecurring(r.id)}
                        className="icon-btn"
                        title={r.active ? 'Mettre en pause' : 'Reactiver'}
                      >
                        {r.active ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
                      </button>
                      <button
                        onClick={() => handleDeleteRecurring(r.id)}
                        className="icon-btn icon-btn--danger"
                        title="Arreter definitivement"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h2 className="panel-title" style={{ marginBottom: '0.2rem' }}>Budgets par categorie</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: 0 }}>
              En plus du budget global, fixe une limite mensuelle par categorie si tu veux.
            </p>
          </div>
          <button
            onClick={() => { setEditingBudget(null); setShowBudgetForm(true); }}
            className="btn-small"
          >
            + Ajouter
          </button>
        </div>

        {showBudgetForm && (
          <CategoryBudgetForm
            allCategories={allCategories}
            existing={editingBudget}
            onCancel={() => setShowBudgetForm(false)}
            onSaved={async (dto) => {
              setError('');
              try {
                await api.setCategoryBudget(token, dto);
                setShowBudgetForm(false);
                await load();
              } catch (err) {
                setError(err.message);
              }
            }}
          />
        )}

        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : categoryBudgets.length === 0 ? (
          <p className="empty-state">Aucun budget par categorie configure.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Categorie</th>
                <th>Budget mensuel</th>
                <th>Depense ce mois</th>
                <th>Restant</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categoryBudgets.map((b) => (
                <tr key={b.id} className="hoverable-row">
                  <td>{b.category}</td>
                  <td>{b.monthlyBudget} FCFA</td>
                  <td>{b.spent} FCFA ({b.percentUsed}%)</td>
                  <td style={{ fontWeight: 700, color: b.remaining < 0 ? 'var(--color-danger)' : undefined }}>
                    {b.remaining} FCFA
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        onClick={() => { setEditingBudget(b); setShowBudgetForm(true); }}
                        className="icon-btn"
                        title="Modifier"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteBudget(b.id)}
                        className="icon-btn icon-btn--danger"
                        title="Retirer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function RecurringExpenseForm({ token, suppliers, allCategories, existing, onCancel, onSaved }) {
  const isEditing = Boolean(existing);
  const [category, setCategory] = useState(existing?.category || '');
  const [amount, setAmount] = useState(existing?.amount ? String(existing.amount) : '');
  const [description, setDescription] = useState(existing?.description || '');
  const [paymentMethod, setPaymentMethod] = useState(existing?.paymentMethod || 'Especes');
  const [supplierId, setSupplierId] = useState(existing?.supplierId || '');
  const [dayOfMonth, setDayOfMonth] = useState(existing?.dayOfMonth ? String(existing.dayOfMonth) : '1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    setError('');
    if (!category || !amount || !dayOfMonth) {
      setError('Categorie, montant et jour du mois sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        category,
        amount: Number(amount),
        description: description || undefined,
        paymentMethod,
        supplierId: supplierId || undefined,
        dayOfMonth: Number(dayOfMonth),
      };
      if (isEditing) {
        await api.updateRecurringExpense(token, existing.id, payload);
      } else {
        await api.createRecurringExpense(token, payload);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '1rem', background: 'var(--color-bg)' }}>
      {error && <p className="error-text" style={{ marginBottom: '0.6rem' }}>{error}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.7rem', marginBottom: '0.7rem' }}>
        <div className="form-field">
          <label>Categorie</label>
          <input
            className="field-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="ex: Loyer"
            list="expense-categories"
          />
          <datalist id="expense-categories">
            {allCategories.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div className="form-field">
          <label>Montant</label>
          <input type="number" min="0" className="field-input" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="form-field">
          <label>Jour du mois (1-28)</label>
          <input type="number" min="1" max="28" className="field-input" value={dayOfMonth} onChange={(e) => setDayOfMonth(e.target.value)} />
        </div>
        <div className="form-field">
          <label>Mode de paiement</label>
          <select className="field-input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label>Fournisseur (optionnel)</label>
          <select className="field-input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">Aucun</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label>Description (optionnel)</label>
          <input className="field-input" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <button onClick={handleSubmit} disabled={saving} className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem' }}>
          {saving ? 'Enregistrement...' : isEditing ? 'Enregistrer' : 'Ajouter'}
        </button>
        <button onClick={onCancel} className="btn-small">Annuler</button>
      </div>
    </div>
  );
}

function CategoryBudgetForm({ allCategories, existing, onCancel, onSaved }) {
  const [category, setCategory] = useState(existing?.category || '');
  const [monthlyBudget, setMonthlyBudget] = useState(existing?.monthlyBudget ? String(existing.monthlyBudget) : '');
  const [error, setError] = useState('');

  function handleSubmit() {
    setError('');
    if (!category || !monthlyBudget) {
      setError('Categorie et montant sont obligatoires.');
      return;
    }
    onSaved({ category, monthlyBudget: Number(monthlyBudget) });
  }

  return (
    <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '1rem', background: 'var(--color-bg)' }}>
      {error && <p className="error-text" style={{ marginBottom: '0.6rem' }}>{error}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem', marginBottom: '0.7rem' }}>
        <div className="form-field">
          <label>Categorie</label>
          <input
            className="field-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="ex: Transport"
            list="expense-categories-budget"
            disabled={Boolean(existing)}
          />
          <datalist id="expense-categories-budget">
            {allCategories.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div className="form-field">
          <label>Budget mensuel (FCFA)</label>
          <input type="number" min="0" className="field-input" value={monthlyBudget} onChange={(e) => setMonthlyBudget(e.target.value)} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <button onClick={handleSubmit} className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem' }}>
          {existing ? 'Enregistrer' : 'Ajouter'}
        </button>
        <button onClick={onCancel} className="btn-small">Annuler</button>
      </div>
    </div>
  );
}

export default Expenses;