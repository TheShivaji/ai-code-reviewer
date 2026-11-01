import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Code2, History, LogOut, Zap, ChevronRight } from 'lucide-react';
import { useAuth } from '../features/auth/hook/useAuth.ts';
import { motion } from 'framer-motion';

interface NavItem {
  to: string;
  icon: React.ComponentType<{ size?: number; className?: string; color?: string; strokeWidth?: number; style?: React.CSSProperties }>;
  label: string;
}

const navItems: NavItem[] = [
  { to: '/dashboard', icon: Code2, label: 'Analyze' },
  { to: '/history',   icon: History, label: 'History' },
];

export const Sidebar: React.FC = () => {
  const { user, handleLogout } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    await handleLogout();
    navigate('/login');
  };

  return (
    <aside className="app-sidebar">
      {/* Logo */}
      <div style={{
        padding: '1.25rem 1rem',
        borderBottom: '1px solid var(--border-default)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.625rem',
      }}>
        <div style={{
          width: '2rem',
          height: '2rem',
          borderRadius: '8px',
          background: 'linear-gradient(135deg, var(--accent-600), var(--indigo-600))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Zap size={14} color="#fff" strokeWidth={2.5} />
        </div>
        <div>
          <p style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
            CodeReview
          </p>
          <p style={{ fontSize: '0.675rem', color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            AI · Powered
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '0.75rem 0.625rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            {({ isActive }) => (
              <>
                <Icon size={16} className="nav-icon" />
                <span style={{ flex: 1 }}>{label}</span>
                {isActive && <ChevronRight size={12} style={{ opacity: 0.6 }} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      {user && (
        <div style={{
          padding: '0.75rem',
          borderTop: '1px solid var(--border-default)',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.625rem',
            padding: '0.5rem',
            borderRadius: 'var(--radius-md)',
          }}>
            {/* Avatar */}
            <div style={{
              width: '1.875rem',
              height: '1.875rem',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent-600), var(--indigo-500))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#fff',
              flexShrink: 0,
            }}>
              {user.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.name}
              </p>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.email}
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={onLogout}
              className="btn-icon btn-ghost"
              title="Logout"
              style={{ color: 'var(--text-muted)', flexShrink: 0 }}
            >
              <LogOut size={14} />
            </motion.button>
          </div>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
