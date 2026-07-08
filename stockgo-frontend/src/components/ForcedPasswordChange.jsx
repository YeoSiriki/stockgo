import { useState } from 'react';
import { api } from '../api.js';

function ForcedPasswordChange({ token, onSuccess }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.changePassword(token, { currentPassword, newPassword, confirmPassword });
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">Bienvenue !</h1>
        <p className="auth-subtitle">
          C'est ta premiere connexion. Choisis ton propre mot de passe
          pour continuer.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="password"
            placeholder="Mot de passe temporaire recu"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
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
            {loading ? 'Validation...' : 'Definir mon mot de passe'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ForcedPasswordChange;