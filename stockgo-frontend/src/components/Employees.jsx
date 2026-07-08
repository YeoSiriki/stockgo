import { useEffect, useState } from 'react';
import { api } from '../api.js';
import './OwnerScreens.css';

function Employees({ token }) {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [creating, setCreating] = useState(false);

  const [createdCredentials, setCreatedCredentials] = useState(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setEmployees(await api.getEmployees(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setCreatedCredentials(null);
    setCreating(true);
    try {
      const created = await api.createEmployee(token, { firstName, lastName });
      setCreatedCredentials({
        name: created.name,
        username: created.username,
        password: created.generatedPassword,
      });
      setFirstName('');
      setLastName('');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleDeactivate(id) {
    try {
      await api.deactivateEmployee(token, id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleActivate(id) {
    try {
      await api.activateEmployee(token, id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Employes</h1>

      <div className="panel">
        <h2 className="panel-title">Ajouter un vendeur</h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '-0.5rem', marginBottom: '1rem' }}>
          Le nom d'utilisateur et le mot de passe sont generes automatiquement.
        </p>
        <form onSubmit={handleCreate} className="inline-form">
          <div className="form-field">
            <label>Prenom</label>
            <input
              className="field-input"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label>Nom</label>
            <input
              className="field-input"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={creating} className="btn-primary">
            {creating ? 'Creation...' : 'Creer le compte'}
          </button>
        </form>
        {error && <p className="error-text" style={{ marginTop: '0.8rem' }}>{error}</p>}

        {createdCredentials && (
          <div
            style={{
              marginTop: '1rem',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-success-bg)',
              border: '1px solid var(--color-success)',
            }}
          >
            <p style={{ margin: '0 0 0.6rem', fontWeight: 700, color: 'var(--color-success)' }}>
              Compte cree pour {createdCredentials.name} -- note bien ces identifiants,
              le mot de passe ne sera plus jamais affiche :
            </p>
            <p style={{ margin: 0, fontFamily: 'monospace', fontSize: '0.95rem' }}>
              Identifiant : <strong>{createdCredentials.username}</strong>
            </p>
            <p style={{ margin: 0, fontFamily: 'monospace', fontSize: '0.95rem' }}>
              Mot de passe temporaire : <strong>{createdCredentials.password}</strong>
            </p>
          </div>
        )}
      </div>

      <div className="panel">
        <h2 className="panel-title">Equipe</h2>
        {loading ? (
          <p className="empty-state">Chargement...</p>
        ) : employees.length === 0 ? (
          <p className="empty-state">Aucun employe pour le moment.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nom</th>
                <th>Identifiant</th>
                <th>Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td>{emp.name}</td>
                  <td>{emp.username}</td>
                  <td>
                    <span className={emp.active ? 'badge-active' : 'badge-inactive'}>
                      {emp.active ? 'Actif' : 'Desactive'}
                    </span>
                  </td>
                  <td>
                    {emp.active ? (
                      <button
                        onClick={() => handleDeactivate(emp.id)}
                        className="btn-small"
                      >
                        Desactiver
                      </button>
                    ) : (
                      <button
                        onClick={() => handleActivate(emp.id)}
                        className="btn-small"
                      >
                        Activer
                      </button>
                    )}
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

export default Employees;