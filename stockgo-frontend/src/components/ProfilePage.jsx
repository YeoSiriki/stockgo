import { useEffect, useRef, useState } from 'react';
import { Camera, Store } from 'lucide-react';
import { api } from '../api.js';
import { COUNTRIES } from '../data/countries.js';
import { pdfFileToImageDataUrl, isPdfFile } from '../pdfToImage.js';
import './OwnerScreens.css';
import './ProfilePage.css';

function ProfilePage({ token, role, onProfileUpdated }) {
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);
  const logoInputRef = useRef(null);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getProfile(token);
      setProfile(data);
      setForm(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function startEdit() {
    setForm(profile);
    setEditing(true);
    setSuccess('');
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const updated = await api.updateProfile(token, {
        name: form.name,
        birthDate: form.birthDate,
        birthCountry: form.birthCountry,
        cniNumber: form.cniNumber,
        phone: form.phone,
        email: form.email,
        hireDate: form.hireDate,
        address: form.address,
        ifu: form.ifu,
      });
      setProfile(updated);
      setEditing(false);
      setSuccess('Profil mis a jour.');
      onProfileUpdated?.(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const updated = await api.updateProfile(token, { photoUrl: reader.result });
        setProfile(updated);
        onProfileUpdated?.(updated);
      } catch (err) {
        setError(err.message);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleLogoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');

    if (isPdfFile(file)) {
      try {
        const dataUrl = await pdfFileToImageDataUrl(file);
        const updated = await api.updateProfile(token, { logoUrl: dataUrl });
        setProfile(updated);
        onProfileUpdated?.(updated);
      } catch (err) {
        setError("Impossible de lire ce PDF pour en faire un logo. Verifie que le fichier n'est pas corrompu.");
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const updated = await api.updateProfile(token, { logoUrl: reader.result });
        setProfile(updated);
        onProfileUpdated?.(updated);
      } catch (err) {
        setError(err.message);
      }
    };
    reader.readAsDataURL(file);
  }

  if (loading) {
    return (
      <div className="screen">
        <h1 className="screen-title">Infos persos</h1>
        <p className="empty-state">Chargement...</p>
      </div>
    );
  }

  const initials = (profile?.name || '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="screen">
      <h1 className="screen-title">Infos persos</h1>

      <div className="profile-tabs">
        <button
          onClick={() => setTab('profile')}
          className={`profile-tab ${tab === 'profile' ? 'profile-tab--active' : ''}`}
        >
          Mon profil
        </button>
        <button
          onClick={() => setTab('password')}
          className={`profile-tab ${tab === 'password' ? 'profile-tab--active' : ''}`}
        >
          Mot de passe
        </button>
      </div>

      {tab === 'profile' && (
        <>
          <div className="panel profile-header">
            <div className="profile-header__left">
              <div className="profile-avatar-wrap">
                {profile.photoUrl ? (
                  <img src={profile.photoUrl} alt="" className="profile-avatar-img" />
                ) : (
                  <div className="profile-avatar">{initials}</div>
                )}
                <button
                  className="profile-avatar-edit"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Changer la photo"
                  type="button"
                >
                  <Camera size={13} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
              </div>
              <div>
                {editing ? (
                  <input
                    className="field-input"
                    value={form.name || ''}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Nom complet"
                  />
                ) : (
                  <p className="profile-name">{profile.name || 'Nom non renseigne'}</p>
                )}
                <div className="profile-badges">
                  <span className="badge-active">
                    {role === 'owner' ? 'Proprietaire' : 'Vendeur'}
                  </span>
                </div>
              </div>
            </div>
            {!editing && (
              <button onClick={startEdit} className="btn-small">
                Modifier
              </button>
            )}
          </div>

          {success && <p className="sale-success" style={{ marginBottom: '1rem' }}>{success}</p>}
          {error && <p className="error-text" style={{ marginBottom: '1rem' }}>{error}</p>}

          <form onSubmit={handleSave}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="panel">
                <h2 className="panel-title">Identite personnelle</h2>
                <ProfileField
                  label="Date de naissance"
                  editing={editing}
                  type="date"
                  value={form.birthDate}
                  displayValue={profile.birthDate}
                  onChange={(v) => setForm((f) => ({ ...f, birthDate: v }))}
                />
                <ProfileField
                  label="Pays de naissance"
                  editing={editing}
                  type="select"
                  options={COUNTRIES}
                  value={form.birthCountry}
                  displayValue={profile.birthCountry}
                  onChange={(v) => setForm((f) => ({ ...f, birthCountry: v }))}
                />
                <ProfileField
                  label="Numero CNI"
                  editing={editing}
                  value={form.cniNumber}
                  displayValue={profile.cniNumber}
                  onChange={(v) => setForm((f) => ({ ...f, cniNumber: v }))}
                />
              </div>

              <div className="panel">
                <h2 className="panel-title">Informations professionnelles</h2>
                {role === 'seller' && (
                  <ProfileField
                    label="Date d'embauche"
                    editing={editing}
                    type="date"
                    value={form.hireDate}
                    displayValue={profile.hireDate}
                    onChange={(v) => setForm((f) => ({ ...f, hireDate: v }))}
                  />
                )}
                <ProfileField
                  label="Telephone"
                  editing={editing}
                  value={form.phone}
                  displayValue={profile.phone}
                  onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
                />
                <ProfileField
                  label="Email"
                  editing={editing}
                  value={form.email}
                  displayValue={profile.email}
                  onChange={(v) => setForm((f) => ({ ...f, email: v }))}
                />
                {role === 'owner' && (
                  <>
                    <ProfileField
                      label="Adresse de la boutique"
                      editing={editing}
                      value={form.address}
                      displayValue={profile.address}
                      onChange={(v) => setForm((f) => ({ ...f, address: v }))}
                    />
                    <ProfileField
                      label="Numero de Compte Contribuable"
                      editing={editing}
                      value={form.ifu}
                      displayValue={profile.ifu}
                      onChange={(v) => setForm((f) => ({ ...f, ifu: v }))}
                    />
                  </>
                )}
                <div className="profile-field">
                  <span className="profile-field__label">Boutique</span>
                  <span className="profile-field__value">{profile.businessName || '--'}</span>
                </div>
              </div>

              {role === 'owner' && (
                <div className="panel" style={{ gridColumn: '1 / -1' }}>
                  <h2 className="panel-title">Logo de la boutique</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '-0.5rem', marginBottom: '1rem' }}>
                    Affiche sur le recu de vente a la place de l'icone par defaut. Image ou PDF acceptes.
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div className="profile-avatar-wrap" style={{ position: 'static' }}>
                      {profile.logoUrl ? (
                        <img src={profile.logoUrl} alt="" className="profile-avatar-img" />
                      ) : (
                        <div className="profile-avatar">
                          <Store size={22} />
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="btn-small"
                    >
                      {profile.logoUrl ? 'Changer le logo' : 'Ajouter un logo'}
                    </button>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleLogoChange}
                      style={{ display: 'none' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {editing && (
              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem' }}>
                <button type="submit" disabled={saving} className="btn-primary" style={{ width: 'auto', padding: '0.6rem 1.5rem' }}>
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="btn-small"
                >
                  Annuler
                </button>
              </div>
            )}
          </form>
        </>
      )}

      {tab === 'password' && <PasswordTab token={token} />}
    </div>
  );
}

function ProfileField({ label, editing, type = 'text', options, value, displayValue, onChange }) {
  if (!editing) {
    return (
      <div className="profile-field">
        <span className="profile-field__label">{label}</span>
        <span className="profile-field__value">{displayValue || '--'}</span>
      </div>
    );
  }

  if (type === 'select') {
    return (
      <div className="profile-field profile-field--editing">
        <label className="profile-field__label">{label}</label>
        <select
          className="field-input"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">-- Choisir --</option>
          {options.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="profile-field profile-field--editing">
      <label className="profile-field__label">{label}</label>
      <input
        type={type}
        className="field-input"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function PasswordTab({ token }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await api.changePassword(token, { currentPassword, newPassword, confirmPassword });
      setSuccess('Mot de passe mis a jour.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
      <div className="panel">
        <h2 className="panel-title">Changer mon mot de passe</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <div className="form-field">
            <label>Mot de passe actuel</label>
            <input
              type="password"
              className="field-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label>Nouveau mot de passe</label>
            <input
              type="password"
              className="field-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label>Confirmation</label>
            <input
              type="password"
              className="field-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="error-text">{error}</p>}
          {success && <p className="sale-success">{success}</p>}
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Mise a jour...' : 'Mettre a jour'}
          </button>
        </form>
      </div>

      <div className="panel">
        <h2 className="panel-title">Conseils de securite</h2>
        <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85rem', color: 'var(--color-text-secondary)', lineHeight: 1.8 }}>
          <li>Minimum 6 caracteres</li>
          <li>Melange lettres et chiffres</li>
          <li>Evite les mots trop simples</li>
          <li>Ne partage jamais ton mot de passe</li>
        </ul>
      </div>
    </div>
  );
}

export default ProfilePage;