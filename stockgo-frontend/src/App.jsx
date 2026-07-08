import { useEffect, useState } from 'react';
import { api } from './api.js';
import Login from './components/Login.jsx';
import Register from './components/Register.jsx';
import ForgotPassword from './components/ForgotPassword.jsx';
import ForcedPasswordChange from './components/ForcedPasswordChange.jsx';
import Caisse from './components/Caisse.jsx';
import Sidebar from './components/Sidebar.jsx';
import Employees from './components/Employees.jsx';
import Stock from './components/Stock.jsx';
import Products from './components/Products.jsx';
import SalesHistory from './components/SalesHistory.jsx';
import ProfilePage from './components/ProfilePage.jsx';
import OwnerDashboard from './components/OwnerDashboard.jsx';
import SellerDashboard from './components/SellerDashboard.jsx';
import Expenses from './components/Expenses.jsx';
import Suppliers from './components/Suppliers.jsx';
import ReceptionNotes from './components/ReceptionNotes.jsx';
import StockEntries from './components/StockEntries.jsx';
import StockExits from './components/StockExits.jsx';
import DeliveryNotes from './components/DeliveryNotes.jsx';
import StockCard from './components/StockCard.jsx';
import GlobalReport from './components/GlobalReport.jsx';

function App() {
  const [auth, setAuth] = useState(null);
  const [view, setView] = useState('login');
  const [screen, setScreen] = useState('dashboard');

  useEffect(() => {
    const saved = localStorage.getItem('stockgo_auth');
    if (saved) {
      const parsedAuth = JSON.parse(saved);
      setAuth(parsedAuth);
      refreshProfile(parsedAuth);
    }
  }, []);

  async function refreshProfile(currentAuth) {
    if (!currentAuth?.token || currentAuth.mustChangePassword) return;
    try {
      const profile = await api.getProfile(currentAuth.token);
      const updated = {
        ...currentAuth,
        photoUrl: profile.photoUrl,
        businessName: profile.businessName,
        address: profile.address,
        ifu: profile.ifu,
        logoUrl: profile.logoUrl,
        shopPhone: profile.phone,
      };
      setAuth(updated);
      localStorage.setItem('stockgo_auth', JSON.stringify(updated));
    } catch (err) {
      // Si le token a expire ou le reseau est indisponible, on garde
      // les donnees en cache plutot que de bloquer l'utilisateur
    }
  }

  async function handleLogin(authData) {
    let fullAuth = authData;
    try {
      const profile = await api.getProfile(authData.token);
      fullAuth = {
        ...authData,
        photoUrl: profile.photoUrl,
        businessName: profile.businessName,
        address: profile.address,
        ifu: profile.ifu,
        logoUrl: profile.logoUrl,
        shopPhone: profile.phone,
      };
    } catch (err) {
      // Si la recuperation du profil echoue, on continue quand meme avec
      // les infos de base plutot que de bloquer la connexion
    }
    setAuth(fullAuth);
    localStorage.setItem('stockgo_auth', JSON.stringify(fullAuth));
  }

  function handleLogout() {
    setAuth(null);
    setScreen('dashboard');
    localStorage.removeItem('stockgo_auth');
  }

  function handlePasswordChanged() {
    const updated = { ...auth, mustChangePassword: false };
    setAuth(updated);
    localStorage.setItem('stockgo_auth', JSON.stringify(updated));
  }

  function handleProfileUpdated(profile) {
    const updated = {
      ...auth,
      photoUrl: profile.photoUrl,
      name: profile.name || auth.name,
      address: profile.address,
      ifu: profile.ifu,
      logoUrl: profile.logoUrl,
      shopPhone: profile.phone,
    };
    setAuth(updated);
    localStorage.setItem('stockgo_auth', JSON.stringify(updated));
  }

  if (!auth) {
    if (view === 'register') {
      return <Register onLogin={handleLogin} onSwitchToLogin={() => setView('login')} />;
    }
    if (view === 'forgot') {
      return <ForgotPassword onBackToLogin={() => setView('login')} />;
    }
    return (
      <Login
        onLogin={handleLogin}
        onSwitchToRegister={() => setView('register')}
        onForgotPassword={() => setView('forgot')}
      />
    );
  }

  if (auth.mustChangePassword) {
    return <ForcedPasswordChange token={auth.token} onSuccess={handlePasswordChanged} />;
  }

  function renderScreen() {
    if (screen === 'dashboard') {
      return auth.role === 'owner' ? (
        <OwnerDashboard token={auth.token} />
      ) : (
        <SellerDashboard token={auth.token} />
      );
    }
    if (screen === 'profile') {
      return (
        <ProfilePage token={auth.token} role={auth.role} onProfileUpdated={handleProfileUpdated} />
      );
    }
    if (screen === 'caisse') {
      return (
        <Caisse
          token={auth.token}
          role={auth.role}
          name={auth.name}
          businessName={auth.businessName}
          address={auth.address}
          ifu={auth.ifu}
          phone={auth.shopPhone}
          logoUrl={auth.logoUrl}
          standalone={false}
        />
      );
    }
    if (screen === 'products') return <Products token={auth.token} />;
    if (screen === 'stock') return <Stock token={auth.token} />;
    if (screen === 'sales') return <SalesHistory token={auth.token} />;
    if (screen === 'employees') return <Employees token={auth.token} />;
    if (screen === 'expenses') return <Expenses token={auth.token} />;
    if (screen === 'suppliers') return <Suppliers token={auth.token} />;
    if (screen === 'reception-notes') {
      return (
        <ReceptionNotes
          token={auth.token}
          businessName={auth.businessName}
          address={auth.address}
          phone={auth.shopPhone}
          ifu={auth.ifu}
          logoUrl={auth.logoUrl}
        />
      );
    }
    if (screen === 'stock-entries') {
      return (
        <StockEntries
          token={auth.token}
          businessName={auth.businessName}
          address={auth.address}
          phone={auth.shopPhone}
          ifu={auth.ifu}
          logoUrl={auth.logoUrl}
        />
      );
    }
    if (screen === 'stock-exits') {
      return (
        <StockExits
          token={auth.token}
          businessName={auth.businessName}
          address={auth.address}
          phone={auth.shopPhone}
          ifu={auth.ifu}
          logoUrl={auth.logoUrl}
        />
      );
    }
    if (screen === 'delivery-notes') {
      return (
        <DeliveryNotes
          token={auth.token}
          businessName={auth.businessName}
          address={auth.address}
          phone={auth.shopPhone}
          ifu={auth.ifu}
          logoUrl={auth.logoUrl}
        />
      );
    }
    if (screen === 'stock-card') {
      return (
        <StockCard
          token={auth.token}
          businessName={auth.businessName}
          address={auth.address}
          phone={auth.shopPhone}
          ifu={auth.ifu}
          logoUrl={auth.logoUrl}
        />
      );
    }
    if (screen === 'global-report') {
      return (
        <GlobalReport
          token={auth.token}
          businessName={auth.businessName}
          address={auth.address}
          phone={auth.shopPhone}
          ifu={auth.ifu}
          logoUrl={auth.logoUrl}
        />
      );
    }
    return null;
  }

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar
        role={auth.role}
        name={auth.name}
        photoUrl={auth.photoUrl}
        current={screen}
        onNavigate={setScreen}
        onLogout={handleLogout}
      />
      <div style={{ flex: 1, minWidth: 0 }}>{renderScreen()}</div>
    </div>
  );
}

export default App;