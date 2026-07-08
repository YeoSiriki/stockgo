import { useState } from 'react';
import { api } from '../api.js';

function Login({ onLogin, onSwitchToRegister, onForgotPassword }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await api.login(username, password);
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
        <h1 className="auth-title">StockGo</h1>
        <p className="auth-subtitle">Connexion a votre boutique</p>

        <form onSubmit={handleSubmit} className="auth-form">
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
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input"
            required
          />

          {error && <p className="error-text">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <p className="switch-text">
          <button type="button" onClick={onForgotPassword} className="btn-link">
            Mot de passe oublie ?
          </button>
        </p>

        <p className="switch-text">
          Nouvelle boutique ?{' '}
          <button type="button" onClick={onSwitchToRegister} className="btn-link">
            Creer un compte
          </button>
        </p>
      </div>
    </div>
  );
}

export default Login;