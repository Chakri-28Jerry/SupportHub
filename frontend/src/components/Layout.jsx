import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const userLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: '🏠' },
  { to: '/tickets/new', label: 'Create Ticket', icon: '➕' },
  { to: '/tickets', label: 'My Tickets', icon: '🎫', end: true },
  { to: '/profile', label: 'Profile', icon: '👤' },
];
const adminLinks = [
  { to: '/admin', label: 'Admin Dashboard', icon: '📊', end: true },
  { to: '/admin/tickets', label: 'Manage Tickets', icon: '🎫' },
  { to: '/admin/users', label: 'Manage Users', icon: '👥' },
  { to: '/profile', label: 'Profile', icon: '👤' },
];

export function Navbar({ onMenu }) {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };
  return (
    <header className="navbar">
      <button type="button" className="menu-btn" onClick={onMenu} aria-label="Toggle menu">
        ☰
      </button>
      <div className="brand">
        <span className="brand-logo">S</span> SupportHub
      </div>
      <div className="nav-right">
        <span className="nav-user">
          {user.username} <span className={`role-tag role-${user.role}`}>{isAdmin ? 'Admin' : 'User'}</span>
        </span>
        <button type="button" className="btn btn-sm btn-outline" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}

export function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth();
  const links = isAdmin ? adminLinks : userLinks;
  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <nav>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={onClose}
              className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}
            >
              <span className="side-icon">{l.icon}</span>
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && <div className="backdrop" onClick={onClose} />}
    </>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="app-shell">
      <Navbar onMenu={() => setOpen((o) => !o)} />
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
