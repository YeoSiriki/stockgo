function Nav({ current, onChange }) {
const tabs = [
    { key: 'stats', label: 'Statistiques' },
    { key: 'caisse', label: 'Caisse' },
    { key: 'products', label: 'Produits' },
    { key: 'stock', label: 'Stock' },
    { key: 'sales', label: 'Historique' },
    { key: 'employees', label: 'Employes' },
  ];

  return (
    <nav className="app-nav">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`app-nav__tab ${current === tab.key ? 'app-nav__tab--active' : ''}`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}

export default Nav;