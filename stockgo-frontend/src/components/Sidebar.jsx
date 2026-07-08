import { useState } from 'react';
import {
  BarChart,
  ShoppingCart,
  Package,
  Archive,
  Receipt,
  Users,
  Wallet,
  Truck,
  Settings,
  User,
  LogOut,
  Menu,
  ChevronDown,
  PackageCheck,
  PackagePlus,
  PackageMinus,
  ClipboardList,
  FileBarChart,
} from 'lucide-react';
import './Sidebar.css';

const OWNER_ITEMS = [
  { key: 'dashboard', label: 'Tableau de bord', icon: BarChart },
  { key: 'caisse', label: 'Caisse', icon: ShoppingCart },
  { key: 'products', label: 'Produits', icon: Package },
  { key: 'stock', label: 'Stock', icon: Archive },
  { key: 'sales', label: 'Historique', icon: Receipt },
  { key: 'expenses', label: 'Depenses', icon: Wallet },
  { key: 'global-report', label: 'Rapport global', icon: FileBarChart },
  { key: 'suppliers', label: 'Fournisseurs', icon: Truck },
  { key: 'employees', label: 'Employes', icon: Users },
];

const BONS_ITEMS = [
  { key: 'reception-notes', label: 'Bon de reception', icon: PackageCheck },
  { key: 'stock-entries', label: "Bon d'entree", icon: PackagePlus },
  { key: 'stock-exits', label: 'Bon de sortie', icon: PackageMinus },
  { key: 'delivery-notes', label: 'Bon de livraison', icon: Truck },
  { key: 'stock-card', label: 'Fiche de stock', icon: ClipboardList },
];

const SELLER_ITEMS = [
  { key: 'dashboard', label: 'Mon tableau de bord', icon: BarChart },
  { key: 'caisse', label: 'Caisse', icon: ShoppingCart },
];

function Sidebar({ role, name, photoUrl, current, onNavigate, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(current === 'profile');
  const [bonsOpen, setBonsOpen] = useState(BONS_ITEMS.some((b) => b.key === current));

  const items = role === 'owner' ? OWNER_ITEMS : SELLER_ITEMS;
  const initials = (name || '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      <div className="sidebar__top">
        {!collapsed && <span className="sidebar__brand">StockGo</span>}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="sidebar__toggle"
          aria-label="Replier le menu"
        >
          <Menu size={20} />
        </button>
      </div>

      <div className="sidebar__user">
        {photoUrl ? (
          <img src={photoUrl} alt="" className="sidebar__avatar-img" />
        ) : (
          <div className="sidebar__avatar">{initials}</div>
        )}
        {!collapsed && (
          <div className="sidebar__user-info">
            <p className="sidebar__user-name">{name}</p>
            <p className="sidebar__user-role">
              {role === 'owner' ? 'Proprietaire' : 'Vendeur'}
            </p>
          </div>
        )}
      </div>

      <nav className="sidebar__nav">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={`sidebar__link ${current === item.key ? 'sidebar__link--active' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={18} />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}

        {role === 'owner' && (
          <>
            <button
              onClick={() => setBonsOpen((o) => !o)}
              className="sidebar__link"
              title={collapsed ? 'Bons' : undefined}
            >
              <ClipboardList size={18} />
              {!collapsed && (
                <>
                  <span>Bons</span>
                  <ChevronDown
                    size={14}
                    style={{
                      marginLeft: 'auto',
                      transform: bonsOpen ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.15s ease',
                    }}
                  />
                </>
              )}
            </button>
            {bonsOpen && !collapsed && (
              <>
                {BONS_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      onClick={() => onNavigate(item.key)}
                      className={`sidebar__sublink ${current === item.key ? 'sidebar__link--active' : ''}`}
                    >
                      <Icon size={15} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </>
            )}
          </>
        )}

        <button
          onClick={() => setSettingsOpen((o) => !o)}
          className="sidebar__link"
          title={collapsed ? 'Parametres' : undefined}
        >
          <Settings size={18} />
          {!collapsed && (
            <>
              <span>Parametres</span>
              <ChevronDown
                size={14}
                style={{
                  marginLeft: 'auto',
                  transform: settingsOpen ? 'rotate(180deg)' : 'none',
                  transition: 'transform 0.15s ease',
                }}
              />
            </>
          )}
        </button>
        {settingsOpen && !collapsed && (
          <button
            onClick={() => onNavigate('profile')}
            className={`sidebar__sublink ${current === 'profile' ? 'sidebar__link--active' : ''}`}
          >
            <User size={15} />
            <span>Infos persos</span>
          </button>
        )}
      </nav>

      <button onClick={onLogout} className="sidebar__logout">
        <LogOut size={16} />
        {!collapsed && <span>Se deconnecter</span>}
      </button>
    </aside>
  );
}

export default Sidebar;