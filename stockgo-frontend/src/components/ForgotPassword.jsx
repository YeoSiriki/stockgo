import { useState } from 'react';
import { api } from '../api.js';

function ForgotPassword({ onBackToLogin }) {
  const [username, setUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.resetPassword({ username, newPassword, confirmPassword });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Reinitialiser le mot de passe</h1>

        {done ? (
          <>
            <p className="sale-success">Mot de passe mis a jour avec succes !</p>
            <button
              onClick={onBackToLogin}
              className="btn-primary"
              style={{ marginTop: '1rem', width: '100%' }}
            >
              Se connecter
            </button>
          </>
        ) : (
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
              placeholder="Nouveau mot de passe"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="field-input"
              required
            />
            <input
              type="password"
              placeholder="Confirme le nouveau mot de passe"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="field-input"
              required
            />
            {error && <p className="error-text">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Validation...' : 'Reinitialiser le mot de passe'}
            </button>
          </form>
        )}

        {!done && (
          <p className="switch-text">
            <button type="button" onClick={onBackToLogin} className="btn-link">
              Retour a la connexion
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

export default ForgotPassword;