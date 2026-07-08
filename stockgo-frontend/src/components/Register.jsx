import { useState } from 'react';
import { api } from '../api.js';

function Register({ onLogin, onSwitchToLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await api.register({ username, password, name, businessType });
      onLogin(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Creer votre boutique</h1>
        <p className="auth-subtitle">Quelques infos pour demarrer</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="text"
            placeholder="Nom de la boutique"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field-input"
            required
          />
          <input
            type="text"
            placeholder="Type de commerce (ex: alimentation)"
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
            className="field-input"
            required
          />
          <input
            type="text"
            placeholder="Nom d'utilisateur"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="field-input"
            required
          />
          <input
            type="password"
            placeholder="Mot de passe (6 caracteres minimum)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input"
            required
          />

          {error && <p className="error-text">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Creation...' : 'Creer ma boutique'}
          </button>
        </form>

        <p className="switch-text">
          Deja un compte ?{' '}
          <button type="button" onClick={onSwitchToLogin} className="btn-link">
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
}

export default Register;